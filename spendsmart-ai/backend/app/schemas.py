from pydantic import BaseModel, EmailStr
from datetime import date
from typing import List, Optional

# --- Auth Schemas ---
class UserBase(BaseModel):
    name: str
    email: EmailStr

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    name: Optional[str] = None
    monthly_budget: Optional[float] = None
    saving_goal: Optional[float] = None

class UserOut(UserBase):
    id: int
    monthly_budget: float
    saving_goal: float
    reward_points: int
    user_tier: str

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None
    user_id: Optional[int] = None

# --- Transaction Schemas ---
class TransactionBase(BaseModel):
    amount: float
    type: str # "expense" or "income"
    category: str
    date: date
    notes: Optional[str] = None

class TransactionCreate(TransactionBase):
    pass

class TransactionOut(TransactionBase):
    id: int
    user_id: int
    is_anomaly: bool

    class Config:
        from_attributes = True

# --- Analytics Schemas ---
class HealthMeter(BaseModel):
    score: int
    status: str
    color: str
    savings_rate: float

class RecommendationOut(BaseModel):
    category: str
    title: str
    description: str
    impact: str

class DashboardSummary(BaseModel):
    total_balance: float
    total_income: float
    total_expense: float
    monthly_budget: float
    saving_goal: float
    savings_streak: int # Number of months saved
    financial_health: HealthMeter
    recent_transactions: List[TransactionOut]
    recommendations: List[RecommendationOut]

class ChartDataPoint(BaseModel):
    label: str # E.g. date string or category
    amount: float

class AnalyticsPredictions(BaseModel):
    forecast_total_spend: float
    predicted_category_spend: List[ChartDataPoint]
    detected_anomalies: List[TransactionOut]

# --- Chatbot Schemas ---
class ChatMessage(BaseModel):
    sender: str # "user" or "ai"
    text: str

class ChatQuery(BaseModel):
    message: str
    history: List[ChatMessage] = []

class ChatResponse(BaseModel):
    reply: str

# --- Rewards Ecosystem Schemas ---
class PartnerOut(BaseModel):
    id: int
    name: str
    logo: str
    offer_desc: str
    reward_rate: str
    category: str
    location: Optional[str] = None
    student_special: Optional[str] = None

    class Config:
        from_attributes = True

class RewardTransactionOut(BaseModel):
    id: int
    partner_name: Optional[str] = None
    points: int
    amount: Optional[float] = None
    transaction_type: str
    description: str
    timestamp: date

    class Config:
        from_attributes = True

class CouponOut(BaseModel):
    id: int
    partner_name: str
    code: str
    offer_value: str
    points_cost: int
    is_redeemed: bool
    created_at: date

    class Config:
        from_attributes = True

class ClaimPointsRequest(BaseModel):
    partner_id: int
    amount: float
    verification_method: str # "bill", "qr", "manual", "spin"

class RedeemRequest(BaseModel):
    offer_id: int # 100, 250, 500, 1000

class BillUploadRequest(BaseModel):
    partner_id: int
    amount: float
    bill_image_base64: Optional[str] = None
