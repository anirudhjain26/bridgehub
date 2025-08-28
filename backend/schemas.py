from pydantic import BaseModel, EmailStr
from typing import List, Optional
from datetime import datetime
from uuid import UUID


# User schemas
class UserBase(BaseModel):
    name: str
    email: EmailStr


class UserCreate(UserBase):
    password: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class User(UserBase):
    id: UUID
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    email: Optional[str] = None


# Game schemas
class GameBase(BaseModel):
    name: str


class GameCreate(GameBase):
    pass


class Game(GameBase):
    id: UUID
    created_by: UUID
    created_at: datetime

    class Config:
        from_attributes = True


class GameWithHands(Game):
    hands: List["Hand"] = []


# Hand schemas
class HandBase(BaseModel):
    board_number: int
    dealer: str
    vulnerability: str


class HandCreate(HandBase):
    pass


class Hand(HandBase):
    id: UUID
    game_id: UUID

    class Config:
        from_attributes = True


class HandWithResults(Hand):
    results: List["Result"] = []


# Result schemas
class ResultBase(BaseModel):
    ns_pair: str
    ew_pair: str
    contract: str
    declarer: str
    result: int


class ResultCreate(ResultBase):
    pass


class Result(ResultBase):
    id: UUID
    hand_id: UUID
    entered_by: UUID
    score_ns: int
    score_ew: int

    class Config:
        from_attributes = True


class GameWithHandsAndResults(Game):
    hands: List[HandWithResults] = []


# Analytics schemas
class PairScore(BaseModel):
    pair: str
    total_mp: float
    rank: int


class GameAnalytics(BaseModel):
    game_id: UUID
    pairs: List[PairScore]
    total_boards: int


# Update the forward references
GameWithHands.model_rebuild()
HandWithResults.model_rebuild()
GameWithHandsAndResults.model_rebuild()
