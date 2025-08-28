from fastapi import (
    FastAPI,
    Depends,
    HTTPException,
    status,
    Request,
    Query,
    WebSocket,
    WebSocketDisconnect,
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, StreamingResponse
from sqlalchemy.orm import Session
from typing import List, Dict, Set
import uuid
from datetime import timedelta, datetime
import csv
import io

from database import get_db, engine
from models import Base, User, Game, Hand, Result
from schemas import (
    UserCreate,
    User as UserSchema,
    Token,
    UserLogin,
    GameCreate,
    Game as GameSchema,
    GameWithHands,
    HandCreate,
    Hand as HandSchema,
    HandWithResults,
    ResultCreate,
    Result as ResultSchema,
    GameAnalytics,
    PairScore,
    GameWithHandsAndResults,
)
from auth import (
    get_password_hash,
    verify_password,
    create_access_token,
    get_current_user,
)
from scoring import BridgeScorer
from jose import jwt
from config import settings

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="BridgeHub API",
    description="API for Bridge card game scoring and analytics",
    version="1.0.0",
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# WebSocket connection manager per game
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, Set[WebSocket]] = {}

    async def connect(self, game_id: str, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.setdefault(game_id, set()).add(websocket)

    def disconnect(self, game_id: str, websocket: WebSocket):
        conns = self.active_connections.get(game_id)
        if conns and websocket in conns:
            conns.remove(websocket)
            if not conns:
                self.active_connections.pop(game_id, None)

    async def broadcast(self, game_id: str, message: dict):
        for ws in list(self.active_connections.get(game_id, set())):
            try:
                await ws.send_json(message)
            except Exception:
                self.disconnect(game_id, ws)


manager = ConnectionManager()


@app.websocket("/ws/games/{game_id}")
async def websocket_endpoint(websocket: WebSocket, game_id: str):
    await manager.connect(game_id, websocket)
    try:
        while True:
            # Keep alive / ignore incoming
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(game_id, websocket)


# Exception handlers
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """Handle Pydantic validation errors"""
    return JSONResponse(
        status_code=422,
        content={
            "detail": "Validation error",
            "errors": [
                {"field": error["loc"][-1], "message": error["msg"]}
                for error in exc.errors()
            ],
        },
    )


@app.get("/me", response_model=UserSchema)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


# --- Share Links ---


def create_share_token(game_id: str, expires_minutes: int = 7 * 24 * 60) -> str:
    payload = {
        "sub": game_id,
        "scope": "public_read",
        "exp": datetime.utcnow() + timedelta(minutes=expires_minutes),
    }
    return jwt.encode(payload, settings.secret_key, algorithm=settings.algorithm)


@app.post("/games/{game_id}/share")
def create_share_link(
    game_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    game = (
        db.query(Game)
        .filter(Game.id == game_id, Game.created_by == current_user.id)
        .first()
    )
    if not game:
        raise HTTPException(404, detail="Game not found")
    token = create_share_token(game_id)
    url = f"/public/games/{game_id}?t={token}"
    return {"token": token, "url": url}


@app.get("/public/games/{game_id}", response_model=GameWithHandsAndResults)
def get_public_game(
    game_id: str,
    t: str = Query(..., description="Share token"),
    db: Session = Depends(get_db),
):
    # Verify token
    try:
        payload = jwt.decode(t, settings.secret_key, algorithms=[settings.algorithm])
        if payload.get("scope") != "public_read" or payload.get("sub") != game_id:
            raise HTTPException(403, detail="Invalid token")
    except Exception:
        raise HTTPException(403, detail="Invalid token")

    game = db.query(Game).filter(Game.id == game_id).first()
    if not game:
        raise HTTPException(404, detail="Game not found")

    hands = db.query(Hand).filter(Hand.game_id == game_id).all()
    for h in hands:
        _ = h.results
    game.hands = hands  # type: ignore[attr-defined]
    return game


@app.post("/signup", response_model=UserSchema)
def signup(user: UserCreate, db: Session = Depends(get_db)):
    """Register a new user"""
    # Check if user already exists
    db_user = db.query(User).filter(User.email == user.email).first()
    if db_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered"
        )

    # Create new user
    hashed_password = get_password_hash(user.password)
    db_user = User(name=user.name, email=user.email, password_hash=hashed_password)

    db.add(db_user)
    db.commit()
    db.refresh(db_user)

    return db_user


@app.post("/login", response_model=Token)
def login(user_credentials: UserLogin, db: Session = Depends(get_db)):
    """Authenticate user and return JWT token"""
    user = db.query(User).filter(User.email == user_credentials.email).first()
    if not user or not verify_password(user_credentials.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )

    # Create access token
    access_token_expires = timedelta(minutes=30)
    access_token = create_access_token(
        data={"sub": user.email}, expires_delta=access_token_expires
    )

    return {"access_token": access_token, "token_type": "bearer"}


@app.post("/games", response_model=GameSchema)
def create_game(
    game: GameCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a new game"""
    db_game = Game(name=game.name, created_by=current_user.id)

    db.add(db_game)
    db.commit()
    db.refresh(db_game)

    return db_game


@app.get("/games", response_model=List[GameSchema])
def list_games(
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    """List all games"""
    games = db.query(Game).filter(Game.created_by == current_user.id).all()
    return games


@app.get("/games/{game_id}", response_model=GameWithHandsAndResults)
def get_game(
    game_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get game details with hands and their results"""
    game = (
        db.query(Game)
        .filter(Game.id == game_id, Game.created_by == current_user.id)
        .first()
    )

    if not game:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Game not found"
        )

    # Load hands and their results
    hands = db.query(Hand).filter(Hand.game_id == game_id).all()
    for h in hands:
        _ = h.results
    game.hands = hands  # type: ignore[attr-defined]

    return game


@app.post("/games/{game_id}/hands", response_model=List[HandSchema])
def create_hands(
    game_id: str,
    hands: List[HandCreate],
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create multiple hands for a game"""
    # Verify game exists and user owns it
    game = (
        db.query(Game)
        .filter(Game.id == game_id, Game.created_by == current_user.id)
        .first()
    )

    if not game:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Game not found"
        )

    # Create hands
    db_hands = []
    for hand in hands:
        db_hand = Hand(
            game_id=game_id,
            board_number=hand.board_number,
            dealer=hand.dealer,
            vulnerability=hand.vulnerability,
        )
        db_hands.append(db_hand)

    db.add_all(db_hands)
    db.commit()

    for hand in db_hands:
        db.refresh(hand)

    return db_hands


@app.get("/games/{game_id}/hands", response_model=List[HandWithResults])
def list_hands(
    game_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all hands for a game"""
    # Verify game exists and user owns it
    game = (
        db.query(Game)
        .filter(Game.id == game_id, Game.created_by == current_user.id)
        .first()
    )

    if not game:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Game not found"
        )

    hands = db.query(Hand).filter(Hand.game_id == game_id).all()
    for h in hands:
        _ = h.results
    return hands


@app.post("/hands/{hand_id}/results", response_model=ResultSchema)
async def submit_result(
    hand_id: str,
    result: ResultCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Submit a result for a hand"""
    # Verify hand exists
    hand = db.query(Hand).filter(Hand.id == hand_id).first()
    if not hand:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Hand not found"
        )

    # Calculate scores using the scoring logic
    score_ns, score_ew = BridgeScorer.calculate_score(
        result.contract, result.declarer, result.result, hand.vulnerability
    )

    # Create result
    db_result = Result(
        hand_id=hand_id,
        ns_pair=result.ns_pair,
        ew_pair=result.ew_pair,
        contract=result.contract,
        declarer=result.declarer,
        result=result.result,
        score_ns=score_ns,
        score_ew=score_ew,
        entered_by=current_user.id,
    )

    db.add(db_result)
    db.commit()
    db.refresh(db_result)

    # Notify listeners
    awaitable = manager.broadcast
    try:
        import asyncio

        asyncio.create_task(
            awaitable(
                str(hand.game_id), {"type": "result_created", "hand_id": str(hand.id)}
            )
        )
    except RuntimeError:
        # If no running loop (e.g., sync context), ignore
        pass

    return db_result


@app.get("/hands/{hand_id}/results", response_model=List[ResultSchema])
def get_hand_results(
    hand_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get all results for a hand"""
    # Verify hand exists
    hand = db.query(Hand).filter(Hand.id == hand_id).first()
    if not hand:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Hand not found"
        )

    # Verify user has access to the game
    game = db.query(Game).filter(Game.id == hand.game_id).first()
    if not game or game.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Access denied"
        )

    results = db.query(Result).filter(Result.hand_id == hand_id).all()
    return results


@app.delete("/hands/{hand_id}")
def delete_hand(
    hand_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a hand/board"""
    # Verify hand exists
    hand = db.query(Hand).filter(Hand.id == hand_id).first()
    if not hand:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Hand not found"
        )

    # Verify user owns the game
    game = db.query(Game).filter(Game.id == hand.game_id).first()
    if not game or game.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Access denied"
        )

    # Check if hand has results
    results_count = db.query(Result).filter(Result.hand_id == hand_id).count()
    if results_count > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot delete hand with {results_count} existing result(s). Remove all results first.",
        )

    # Delete the hand
    db.delete(hand)
    db.commit()

    return {"message": "Hand deleted successfully"}


@app.get("/games/{game_id}/analytics")
def get_game_analytics(
    game_id: str,
    mode: str = Query("mp"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get game analytics in MP or IMPs"""
    # Verify game exists and user has access
    game = db.query(Game).filter(Game.id == game_id).first()
    if not game:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Game not found"
        )

    if game.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Access denied"
        )

    analytics = BridgeScorer.get_simple_game_analytics(game_id, db, mode)
    return analytics


@app.get("/games/{game_id}/analytics/advanced")
def get_advanced_analytics(
    game_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get comprehensive advanced analytics for a game"""
    # Verify game exists and user has access
    game = db.query(Game).filter(Game.id == game_id).first()
    if not game:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Game not found"
        )

    if game.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Access denied"
        )

    # Get comprehensive analytics
    mp_analytics = BridgeScorer.get_game_analytics(game_id, db, "mp")
    imp_analytics = BridgeScorer.get_game_analytics(game_id, db, "imps")
    vulnerability_analysis = BridgeScorer.get_vulnerability_analysis(game_id, db)

    # Get hand-by-hand analytics
    hands = db.query(Hand).filter(Hand.game_id == game_id).all()
    hand_analytics = []

    for hand in hands:
        hand_data = BridgeScorer.get_detailed_hand_analytics(hand.id, db)
        if hand_data:
            hand_analytics.append(hand_data)

    return {
        "game_info": {"id": game.id, "name": game.name, "total_hands": len(hands)},
        "matchpoint_analytics": mp_analytics,
        "imp_analytics": imp_analytics,
        "vulnerability_analysis": vulnerability_analysis,
        "hand_analytics": hand_analytics,
    }


@app.get("/hands/{hand_id}/analytics")
def get_hand_analytics(
    hand_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get detailed analytics for a specific hand"""
    # Verify hand exists and user has access
    hand = db.query(Hand).filter(Hand.id == hand_id).first()
    if not hand:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Hand not found"
        )

    game = db.query(Game).filter(Game.id == hand.game_id).first()
    if not game or game.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Access denied"
        )

    analytics = BridgeScorer.get_detailed_hand_analytics(hand_id, db)
    return analytics


@app.get("/games/{game_id}/analytics/vulnerability")
def get_vulnerability_analytics(
    game_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get vulnerability-specific analytics"""
    # Verify game exists and user has access
    game = db.query(Game).filter(Game.id == game_id).first()
    if not game:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Game not found"
        )

    if game.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Access denied"
        )

    analytics = BridgeScorer.get_vulnerability_analysis(game_id, db)
    return analytics


@app.get("/games/{game_id}/export.csv")
def export_game_csv(
    game_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    game = (
        db.query(Game)
        .filter(Game.id == game_id, Game.created_by == current_user.id)
        .first()
    )
    if not game:
        raise HTTPException(status_code=404, detail="Game not found")

    hands = db.query(Hand).filter(Hand.game_id == game_id).all()
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "board_number",
            "dealer",
            "vulnerability",
            "ns_pair",
            "ew_pair",
            "contract",
            "declarer",
            "tricks",
            "score_ns",
            "score_ew",
        ]
    )
    for hand in hands:
        results = db.query(Result).filter(Result.hand_id == hand.id).all()
        for r in results:
            writer.writerow(
                [
                    hand.board_number,
                    hand.dealer,
                    hand.vulnerability,
                    r.ns_pair,
                    r.ew_pair,
                    r.contract,
                    r.declarer,
                    r.result,
                    r.score_ns,
                    r.score_ew,
                ]
            )
    output.seek(0)
    return StreamingResponse(
        output,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=game_{game_id}.csv"},
    )


@app.get("/")
def read_root():
    return {"message": "Welcome to BridgeHub API!"}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
