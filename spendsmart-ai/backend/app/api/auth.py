import datetime
import random
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import User, Transaction
from ..schemas import UserCreate, UserOut, Token, UserUpdate
from ..auth.helpers import get_password_hash, verify_password, create_access_token, get_current_user

router = APIRouter(prefix="/api")

def seed_user_transactions(db: Session, user_id: int):
    """
    Populate a new user's account with 2 months of realistic Indian student transactions
    so they immediately see charts, forecasts, streaks, and recommendations.
    """
    categories = {
        "Food": {"min": 60, "max": 350, "weight": 0.40},
        "Rent/Hostel": {"min": 4000, "max": 4500, "weight": 0.05},
        "Academics": {"min": 100, "max": 800, "weight": 0.15},
        "Entertainment": {"min": 100, "max": 800, "weight": 0.15},
        "Travel": {"min": 30, "max": 200, "weight": 0.15},
        "Shopping": {"min": 200, "max": 1500, "weight": 0.10}
    }
    
    # Generate 60 days of data ending today
    today = datetime.date.today()
    start_date = today - datetime.timedelta(days=60)
    
    # 1. Add Monthly pocket money (Income)
    # Month 1 Allowance
    db.add(Transaction(
        user_id=user_id,
        amount=14000,
        type="income",
        category="Allowance",
        date=start_date + datetime.timedelta(days=1),
        notes="Monthly allowance from parents",
        is_anomaly=False
    ))
    # Month 1 Rent
    db.add(Transaction(
        user_id=user_id,
        amount=4200,
        type="expense",
        category="Rent/Hostel",
        date=start_date + datetime.timedelta(days=2),
        notes="Hostel fee",
        is_anomaly=False
    ))
    # Month 2 Allowance
    db.add(Transaction(
        user_id=user_id,
        amount=14000,
        type="income",
        category="Allowance",
        date=start_date + datetime.timedelta(days=31),
        notes="Monthly allowance from parents",
        is_anomaly=False
    ))
    # Month 2 Rent
    db.add(Transaction(
        user_id=user_id,
        amount=4200,
        type="expense",
        category="Rent/Hostel",
        date=start_date + datetime.timedelta(days=32),
        notes="Hostel fee",
        is_anomaly=False
    ))
    
    # Add a small stipend in month 2
    db.add(Transaction(
        user_id=user_id,
        amount=2500,
        type="income",
        category="Stipend",
        date=start_date + datetime.timedelta(days=45),
        notes="Research assistant stipend",
        is_anomaly=False
    ))

    # Daily random expenses
    for day_offset in range(1, 60):
        # Skip rent dates to avoid double expenses
        if day_offset in [1, 2, 31, 32]:
            continue
            
        current_date = start_date + datetime.timedelta(days=day_offset)
        
        # 70% chance of spending on a day
        if random.random() < 0.7:
            # 1 to 2 expenses
            for _ in range(random.randint(1, 2)):
                cat = random.choices(
                    list(categories.keys()),
                    weights=[categories[c]["weight"] for c in categories.keys()]
                )[0]
                
                # Exclude Rent/Hostel from random daily expenses
                if cat == "Rent/Hostel":
                    continue
                    
                min_val = categories[cat]["min"]
                max_val = categories[cat]["max"]
                amount = random.randint(min_val, max_val)
                
                # Notes
                notes_choices = {
                    "Food": ["Canteen breakfast", "Juice center", "Tea & cookies", "Dinner at Dhaba", "Biryani ordering", "Groceries"],
                    "Academics": ["Xerox sheets", "Calculus textbook", "Lab manual", "Registration for hackathon"],
                    "Entertainment": ["Movie tickets", "Gaming arcade", "Cafe coffee", "Fast food with squad"],
                    "Travel": ["Metro ticket", "Auto ride", "Bus card reload", "Uber Share"],
                    "Shopping": ["Basic T-shirt", "New notebook", "Socks", "Earphone case"]
                }
                notes = random.choice(notes_choices.get(cat, ["Daily expense"]))
                
                # Check for intentional anomaly
                is_anomaly = False
                if random.random() < 0.04: # 4% anomaly rate
                    amount = int(amount * random.uniform(4.5, 7.5))
                    notes = f"Impulse: {notes}"
                    is_anomaly = True
                
                db.add(Transaction(
                    user_id=user_id,
                    amount=amount,
                    type="expense",
                    category=cat,
                    date=current_date,
                    notes=notes,
                    is_anomaly=is_anomaly
                ))
    
    db.commit()

@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    normalized_email = user_data.email.strip().lower()
    # Check if user already exists
    existing_user = db.query(User).filter(User.email == normalized_email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    hashed_password = get_password_hash(user_data.password)
    new_user = User(
        name=user_data.name.strip(),
        email=normalized_email,
        hashed_password=hashed_password,
        monthly_budget=10000.0, # Default budget for Indian students
        saving_goal=2000.0      # Default saving goal
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    # Seed transactions for a beautiful visual startup-grade initial dashboard
    seed_user_transactions(db, new_user.id)
    
    return new_user

@router.post("/login", response_model=Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    normalized_email = form_data.username.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token = create_access_token(
        data={"sub": user.email, "user_id": user.id}
    )
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/users/me", response_model=UserOut)
def read_users_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.put("/users/me", response_model=UserOut)
def update_user_profile(user_update: UserUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if user_update.name is not None:
        current_user.name = user_update.name
    if user_update.monthly_budget is not None:
        current_user.monthly_budget = user_update.monthly_budget
    if user_update.saving_goal is not None:
        current_user.saving_goal = user_update.saving_goal
        
    db.commit()
    db.refresh(current_user)
    return current_user
