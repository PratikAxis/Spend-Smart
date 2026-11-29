import os
import random
import requests
import datetime
from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import text

from ..database import get_db
from ..models import User, Transaction, Partner, RewardTransaction, Coupon
from ..schemas import (
    PartnerOut, RewardTransactionOut, CouponOut,
    ClaimPointsRequest, RedeemRequest, BillUploadRequest
)
from ..auth.helpers import get_current_user

router = APIRouter(prefix="/api/rewards", tags=["rewards"])

# --- Schema Migration Helper ---
_schema_verified = False

def verify_user_schema(db: Session):
    """Ensure the users table has reward_points and user_tier columns once per process."""
    global _schema_verified
    if _schema_verified:
        return
    from sqlalchemy import inspect
    bind = db.get_bind()
    inspector = inspect(bind)
    if inspector.has_table("users"):
        existing_cols = {col["name"] for col in inspector.get_columns("users")}
        if "reward_points" not in existing_cols:
            db.execute(text("ALTER TABLE users ADD COLUMN reward_points INTEGER DEFAULT 0"))
            db.commit()
        if "user_tier" not in existing_cols:
            db.execute(text("ALTER TABLE users ADD COLUMN user_tier VARCHAR DEFAULT 'Bronze'"))
            db.commit()
    _schema_verified = True

# --- DB Seeder ---
def seed_partners_if_empty(db: Session):
    if db.query(Partner).count() == 0:
        default_partners = [
            # Local
            Partner(
                name="KNS Cafe",
                logo="coffee",
                offer_desc="10% off on all student combos",
                reward_rate="10 points per ₹100",
                category="Local Food & Drinks",
                location="200m from College Gate",
                student_special="Free upgrade to large fries on Wednesdays"
            ),
            Partner(
                name="Yewele Snacks",
                logo="sandwich",
                offer_desc="Buy 2 Chai get 1 Vada Pav free",
                reward_rate="5 points per ₹50",
                category="Local Snacks",
                location="100m from Main Gate",
                student_special="Special Chai combo at just ₹40"
            ),
            Partner(
                name="Pune Chai Corner",
                logo="tea",
                offer_desc="15% discount on monthly tea pass",
                reward_rate="5 points per ₹50",
                category="Local Snacks",
                location="50m from hostel",
                student_special="Free hot biscuits with ginger tea"
            ),
            # International / National
            Partner(
                name="McDonald's",
                logo="mcdonalds",
                offer_desc="Flat ₹50 off on bills above ₹300",
                reward_rate="20 points per ₹200",
                category="Fast Food",
                location="1.2 km away",
                student_special="Free McFlurry on showing Student ID card"
            ),
            Partner(
                name="KFC",
                logo="kfc",
                offer_desc="Free chicken piece on wings combo",
                reward_rate="25 points per ₹250",
                category="Fast Food",
                location="1.5 km away",
                student_special="2x points on student Wednesday offers"
            ),
            Partner(
                name="Domino’s",
                logo="pizza",
                offer_desc="Flat 20% off on regular pizzas",
                reward_rate="35 points per ₹300",
                category="Fast Food",
                location="800m away",
                student_special="Free garlic bread on Medium Pizza order"
            ),
            Partner(
                name="Starbucks",
                logo="starbucks",
                offer_desc="Free customization on any beverage",
                reward_rate="50 points per ₹400",
                category="Beverages",
                location="2.0 km away",
                student_special="10% discount on bringing your own tumbler"
            )
        ]
        db.add_all(default_partners)
        db.commit()

# --- Point Reward Calculator ---
def calculate_earned_points(partner_name: str, amount: float) -> int:
    name_lower = partner_name.lower()
    if "kns cafe" in name_lower:
        # 10 pts per 100
        return int((amount // 100) * 10)
    elif "yewele snacks" in name_lower or "pune chai corner" in name_lower:
        # 5 pts per 50
        return int((amount // 50) * 5)
    elif "mcdonald's" in name_lower or "mcdonalds" in name_lower:
        # 20 pts per 200
        return int((amount // 200) * 20)
    elif "kfc" in name_lower:
        # 25 pts per 250
        return int((amount // 250) * 25)
    elif "domino" in name_lower:
        # 35 pts per 300
        return int((amount // 300) * 35)
    elif "starbucks" in name_lower:
        # 50 pts per 400
        return int((amount // 400) * 50)
    else:
        # Default: 5 points per 100
        return int((amount // 100) * 5)

# --- Tier Evaluator ---
def update_user_tier(user: User):
    points = user.reward_points or 0
    if points >= 800:
        user.user_tier = "Gold"
    elif points >= 300:
        user.user_tier = "Silver"
    else:
        user.user_tier = "Bronze"

# --- Endpoints ---

@router.get("/partners", response_model=List[PartnerOut])
def get_partners(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    verify_user_schema(db)
    seed_partners_if_empty(db)
    return db.query(Partner).all()

@router.get("/history")
def get_reward_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    verify_user_schema(db)
    # Ensure reward_points & user_tier defaults are initialized on object
    if current_user.reward_points is None:
        current_user.reward_points = 0
        db.commit()
    if not current_user.user_tier:
        current_user.user_tier = "Bronze"
        db.commit()

    txns = db.query(RewardTransaction).filter(
        RewardTransaction.user_id == current_user.id
    ).order_by(RewardTransaction.timestamp.desc()).all()

    coupons = db.query(Coupon).filter(
        Coupon.user_id == current_user.id
    ).order_by(Coupon.created_at.desc()).all()

    # Calculate points needed for next tier
    points = current_user.reward_points
    next_tier = "Silver" if current_user.user_tier == "Bronze" else ("Gold" if current_user.user_tier == "Silver" else "Max Tier reached")
    next_tier_points = 300 if current_user.user_tier == "Bronze" else (800 if current_user.user_tier == "Silver" else 800)
    points_needed = max(0, next_tier_points - points)

    return {
        "reward_points": points,
        "user_tier": current_user.user_tier,
        "next_tier": next_tier,
        "points_needed": points_needed,
        "transactions": txns,
        "coupons": coupons
    }

@router.post("/claim")
def claim_points(
    payload: ClaimPointsRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    verify_user_schema(db)
    partner = db.query(Partner).filter(Partner.id == payload.partner_id).first()
    if not partner:
        raise HTTPException(status_code=404, detail="Partnered seller not found")

    points_earned = calculate_earned_points(partner.name, payload.amount)
    if points_earned <= 0:
        # Give a minimum of 2 points just for scanning / uploading to keep it encouraging
        points_earned = 2

    # Update User Points
    if current_user.reward_points is None:
        current_user.reward_points = 0
    current_user.reward_points += points_earned
    update_user_tier(current_user)

    # Log Reward Transaction
    rew_txn = RewardTransaction(
        user_id=current_user.id,
        partner_name=partner.name,
        points=points_earned,
        amount=payload.amount,
        transaction_type="earn",
        description=f"Earned points via {payload.verification_method.upper()} at {partner.name}",
        timestamp=datetime.date.today()
    )
    db.add(rew_txn)

    # Automatically log a main Transaction under "Food" category to reflect the actual student spend!
    main_txn = Transaction(
        user_id=current_user.id,
        amount=payload.amount,
        type="expense",
        category="Food",
        date=datetime.date.today(),
        notes=f"Purchased combo from {partner.name} (Rewards linked)",
        is_anomaly=False
    )
    db.add(main_txn)

    db.commit()

    return {
        "success": True,
        "points_earned": points_earned,
        "total_points": current_user.reward_points,
        "user_tier": current_user.user_tier
    }

@router.post("/redeem")
def redeem_points(
    payload: RedeemRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    verify_user_schema(db)
    # Define redeem offers
    offers = {
        100: {"value": "₹50 OFF Coupon", "cost": 100, "desc": "Redeemed ₹50 discount coupon"},
        250: {"value": "Free Cold Coffee", "cost": 250, "desc": "Redeemed free cold coffee voucher"},
        500: {"value": "Buy 1 Get 1 Combo", "cost": 500, "desc": "Redeemed Buy 1 Get 1 Free Voucher"},
        1000: {"value": "Premium Student Membership", "cost": 1000, "desc": "Upgraded to premium membership"}
    }

    offer = offers.get(payload.offer_id)
    if not offer:
        raise HTTPException(status_code=400, detail="Invalid offer selection")

    if (current_user.reward_points or 0) < offer["cost"]:
        raise HTTPException(status_code=400, detail="Insufficient reward points to redeem this offer")

    # Deduct points
    current_user.reward_points -= offer["cost"]
    update_user_tier(current_user)

    # Generate a unique coupon code
    code_chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
    coupon_code = "SPEND-" + "".join(random.choices(code_chars, k=6))

    # Log Reward Transaction (negative points)
    rew_txn = RewardTransaction(
        user_id=current_user.id,
        partner_name="Redeem Store",
        points=-offer["cost"],
        amount=0.0,
        transaction_type="redeem",
        description=offer["desc"],
        timestamp=datetime.date.today()
    )
    db.add(rew_txn)

    # Create Coupon Record
    coupon = Coupon(
        user_id=current_user.id,
        partner_name="Partner Brand Outlet",
        code=coupon_code,
        offer_value=offer["value"],
        points_cost=offer["cost"],
        is_redeemed=False,
        created_at=datetime.date.today()
    )
    db.add(coupon)
    db.commit()

    return {
        "success": True,
        "coupon_code": coupon_code,
        "offer_value": offer["value"],
        "points_deducted": offer["cost"],
        "remaining_points": current_user.reward_points
    }

@router.post("/upload-bill")
def upload_bill(
    payload: BillUploadRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    verify_user_schema(db)
    partner = db.query(Partner).filter(Partner.id == payload.partner_id).first()
    if not partner:
        raise HTTPException(status_code=404, detail="Partnered seller not found")

    # Simulate AI Receipt Scanning OCR
    items_pool = [
        {"item": "Chai & Samosa Combo", "price": 45.0},
        {"item": "Veg Burger & Fries", "price": 120.0},
        {"item": "Pepperoni regular Pizza", "price": 280.0},
        {"item": "Cold Coffee large", "price": 90.0},
        {"item": "Chicken Wings bucket", "price": 350.0},
        {"item": "Caramel Macchiato", "price": 240.0}
    ]
    
    # Select random items matching approximately the amount
    scanned_items = []
    scanned_items.append({
        "item": f"Special combo at {partner.name}",
        "qty": 1,
        "price": payload.amount
    })

    points_earned = calculate_earned_points(partner.name, payload.amount)
    if points_earned <= 0:
        points_earned = 2

    # Add points
    if current_user.reward_points is None:
        current_user.reward_points = 0
    current_user.reward_points += points_earned
    update_user_tier(current_user)

    # Log Reward Transaction
    rew_txn = RewardTransaction(
        user_id=current_user.id,
        partner_name=partner.name,
        points=points_earned,
        amount=payload.amount,
        transaction_type="earn",
        description=f"Earned points via AI Bill OCR scan at {partner.name}",
        timestamp=datetime.date.today()
    )
    db.add(rew_txn)

    # Automatically log main Transaction
    main_txn = Transaction(
        user_id=current_user.id,
        amount=payload.amount,
        type="expense",
        category="Food",
        date=datetime.date.today(),
        notes=f"Bill scanned: {partner.name} purchase",
        is_anomaly=False
    )
    db.add(main_txn)
    db.commit()

    return {
        "success": True,
        "extracted_store": partner.name,
        "extracted_amount": payload.amount,
        "extracted_date": datetime.date.today().strftime("%Y-%m-%d"),
        "scanned_items": scanned_items,
        "points_earned": points_earned,
        "total_points": current_user.reward_points
    }

@router.get("/recommendations")
def get_rewards_recommendations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Generate personalized recommendations for nearby partnered brands using Gemini AI,
    or fallback to a robust rule-based model matching user expense behavior.
    """
    verify_user_schema(db)
    
    # 1. Fetch user expenses
    txns = db.query(Transaction).filter(
        Transaction.user_id == current_user.id,
        Transaction.type == "expense"
    ).all()
    
    food_spend = sum(t.amount for t in txns if t.category.lower() in ["food", "canteen"])
    total_spend = sum(t.amount for t in txns) if txns else 1.0
    food_ratio = food_spend / total_spend
    
    # Query partners list
    partners = db.query(Partner).all()
    if not partners:
        seed_partners_if_empty(db)
        partners = db.query(Partner).all()
        
    # Get Gemini recommendations if API key is configured
    gemini_api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if gemini_api_key:
        gemini_url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={gemini_api_key}"

        prompt = f"""
        You are SpendSmart AI Loyalty recommender.
        We have a student user named {current_user.name} who has spent ₹{food_spend} on food out of ₹{total_spend} total expenses.
        Their reward tier is {current_user.user_tier} and currently has {current_user.reward_points or 0} points.
        
        Here are our active student brand partnerships:
        - KNS Cafe (Local, Food/Combo, reward: 10 pts per ₹100, offer: 10% off combo)
        - Yewele Snacks (Local, Snacks/Tea, reward: 5 pts per ₹50, offer: Buy 2 Chai get 1 Vada Pav free)
        - McDonald's (National, Fast food, reward: 20 pts per ₹200, offer: ₹50 off above ₹300)
        - KFC (National, Fast food, reward: 25 pts per ₹250, offer: Free wings on combo)
        - Domino's (National, Pizza, reward: 35 pts per ₹300, offer: 20% off regular)
        - Starbucks (National, Coffee, reward: 50 pts per ₹400, offer: Free customization)
        
        Generate 2 personalized student-friendly bullet-point recommendations (1-2 sentences each) explaining which partnered outlets they should visit near college to save money and earn points. Make it sound extremely friendly, relatable, and localized. Mention specific rewards/offers.
        """

        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.7,
                "maxOutputTokens": 200
            }
        }

        try:
            response = requests.post(gemini_url, json=payload, headers={"Content-Type": "application/json"}, timeout=8)
            if response.status_code == 200:
                data = response.json()
                recommendations_text = data["candidates"][0]["content"]["parts"][0]["text"]
                return {"recommendations": recommendations_text}
        except Exception:
            pass
        
    # Heuristic Fallback recommendations if Gemini fails
    rec_bullets = []
    if food_ratio > 0.3:
        rec_bullets.append(
            f"🍔 **KFC student special is live!** Since you love fast food, head to the KFC branch 1.5km from your college. Grab 2x points on student Wednesday orders!"
        )
        rec_bullets.append(
            f"☕ **Craving quick snacks?** Check out KNS Cafe right near your college gate. Spend ₹100 to gain 10 reward points, plus claim a flat 10% off combo coupon!"
        )
    else:
        rec_bullets.append(
            f"🍕 **Pizza party at Domino's!** Since your budget is looking healthy, Domino's (800m away) is currently giving 35 points per ₹300 spend + 20% discount on regular pizza."
        )
        rec_bullets.append(
            f"🍵 **Save on Daily Commutes!** Grab a hot ginger tea at Pune Chai Corner (50m from hostel) and get free hot biscuits while earning 5 points on a ₹50 spend."
        )
        
    recommendations_text = "\n\n".join(rec_bullets)
    return {"recommendations": recommendations_text}

@router.get("/analytics")
def get_business_analytics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Returns admin/business dashboard metrics for reward redemptions and partner trends.
    """
    verify_user_schema(db)
    
    # 1. Top Partnered Brand metrics (Mocked data representing college stats)
    brand_redemptions = [
        {"name": "KNS Cafe", "redemptions": 142, "earnings": 14200},
        {"name": "McDonald's", "redemptions": 118, "earnings": 23600},
        {"name": "Yewele Snacks", "redemptions": 95, "earnings": 4750},
        {"name": "Domino's", "redemptions": 84, "earnings": 25200},
        {"name": "Pune Chai Corner", "redemptions": 78, "earnings": 3900},
        {"name": "KFC", "redemptions": 62, "earnings": 15500},
        {"name": "Starbucks", "redemptions": 41, "earnings": 16400}
    ]

    # 2. Monthly Redemption Trends (Mocked chart data)
    monthly_trends = [
        {"month": "Jan", "pointsEarned": 4200, "pointsRedeemed": 3100},
        {"month": "Feb", "pointsEarned": 5100, "pointsRedeemed": 3900},
        {"month": "Mar", "pointsEarned": 6400, "pointsRedeemed": 4800},
        {"month": "Apr", "pointsEarned": 7200, "pointsRedeemed": 5900},
        {"month": "May", "pointsEarned": 8100, "pointsRedeemed": 6800}
    ]

    return {
        "top_brand": "KNS Cafe",
        "most_redeemed_value": "₹50 OFF Coupon",
        "total_active_partners": 7,
        "total_points_distributed_college": 31000,
        "average_redemption_rate": "84%",
        "brand_redemptions": brand_redemptions,
        "monthly_trends": monthly_trends
    }
