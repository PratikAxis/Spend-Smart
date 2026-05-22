from sqlalchemy import Column, Integer, String, Float, Boolean, Date, ForeignKey
from sqlalchemy.orm import relationship
from .database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    monthly_budget = Column(Float, default=10000.0)
    saving_goal = Column(Float, default=2000.0)

    # Relationships
    transactions = relationship("Transaction", back_populates="owner", cascade="all, delete-orphan")

class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    amount = Column(Float, nullable=False)
    type = Column(String, nullable=False) # "expense" or "income"
    category = Column(String, nullable=False) # e.g. "Food", "Travel"
    date = Column(Date, nullable=False)
    notes = Column(String, nullable=True)
    is_anomaly = Column(Boolean, default=False)

    # Relationships
    owner = relationship("User", back_populates="transactions")
