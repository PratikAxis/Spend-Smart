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
    reward_points = Column(Integer, default=0)
    user_tier = Column(String, default="Bronze")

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

class Partner(Base):
    __tablename__ = "partners"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    logo = Column(String, nullable=False)
    offer_desc = Column(String, nullable=False)
    reward_rate = Column(String, nullable=False)
    category = Column(String, nullable=False)
    location = Column(String, nullable=True)
    student_special = Column(String, nullable=True)

class RewardTransaction(Base):
    __tablename__ = "reward_transactions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    partner_name = Column(String, nullable=True)
    points = Column(Integer, nullable=False)
    amount = Column(Float, nullable=True)
    transaction_type = Column(String, nullable=False) # "earn" or "redeem"
    description = Column(String, nullable=False)
    timestamp = Column(Date, nullable=False)

class Coupon(Base):
    __tablename__ = "coupons"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    partner_name = Column(String, nullable=False)
    code = Column(String, nullable=False)
    offer_value = Column(String, nullable=False)
    points_cost = Column(Integer, nullable=False)
    is_redeemed = Column(Boolean, default=False)
    created_at = Column(Date, nullable=False)
