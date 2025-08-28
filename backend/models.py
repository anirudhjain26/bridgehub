from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Text, CHAR, Index
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
import uuid
from datetime import datetime

Base = declarative_base()


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False)
    password_hash = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    games = relationship("Game", back_populates="created_by_user")
    results = relationship("Result", back_populates="entered_by_user")


class Game(Base):
    __tablename__ = "games"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    created_by_user = relationship("User", back_populates="games")
    hands = relationship("Hand", back_populates="game", cascade="all, delete-orphan")

    __table_args__ = (Index("ix_games_created_by", "created_by"),)


class Hand(Base):
    __tablename__ = "hands"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    game_id = Column(UUID(as_uuid=True), ForeignKey("games.id"), nullable=False)
    board_number = Column(Integer, nullable=False)
    dealer = Column(CHAR(1), nullable=False)  # N/S/E/W
    vulnerability = Column(Text, nullable=False)  # "None", "NS", "EW", "Both"

    # Relationships
    game = relationship("Game", back_populates="hands")
    results = relationship(
        "Result", back_populates="hand", cascade="all, delete-orphan"
    )

    __table_args__ = (
        Index("ix_hands_game_id", "game_id"),
        Index("ix_hands_board_number", "board_number"),
    )


class Result(Base):
    __tablename__ = "results"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    hand_id = Column(UUID(as_uuid=True), ForeignKey("hands.id"), nullable=False)
    ns_pair = Column(String, nullable=False)  # e.g., "A1"
    ew_pair = Column(String, nullable=False)  # e.g., "B2"
    contract = Column(String, nullable=False)  # e.g., "4H", "3NTx"
    declarer = Column(CHAR(1), nullable=False)  # N/S/E/W
    result = Column(Integer, nullable=False)  # Tricks made
    score_ns = Column(Integer, nullable=False)  # e.g., 420
    score_ew = Column(Integer, nullable=False)  # e.g., -420
    entered_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)

    # Relationships
    hand = relationship("Hand", back_populates="results")
    entered_by_user = relationship("User", back_populates="results")

    __table_args__ = (
        Index("ix_results_hand_id", "hand_id"),
        Index("ix_results_entered_by", "entered_by"),
    )
