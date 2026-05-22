import os
import datetime
import random
import pandas as pd
import numpy as np
from sklearn.ensemble import IsolationForest, RandomForestRegressor
from sklearn.linear_model import LinearRegression
import joblib

# Setup paths
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
PROCESSED_DIR = os.path.join(DATA_DIR, "processed")
MODELS_DIR = os.path.join(BASE_DIR, "trained_models")

os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(PROCESSED_DIR, exist_ok=True)
os.makedirs(MODELS_DIR, exist_ok=True)

# Generate Dummy Indian College Student Data
def generate_student_data(num_months=12):
    categories = {
        "Food": {"min": 50, "max": 400, "weight": 0.45},
        "Rent/Hostel": {"min": 3000, "max": 6000, "weight": 0.05}, # Monthly rent is usually fixed, but we model it as occasional or monthly
        "Academics": {"min": 100, "max": 1500, "weight": 0.10},
        "Entertainment": {"min": 100, "max": 1000, "weight": 0.15},
        "Travel": {"min": 30, "max": 300, "weight": 0.15},
        "Shopping": {"min": 200, "max": 2000, "weight": 0.10}
    }
    
    transactions = []
    start_date = datetime.date.today() - datetime.timedelta(days=30 * num_months)
    
    current_id = 1
    for m in range(num_months):
        month_start = start_date + datetime.timedelta(days=30 * m)
        # Income at the start of each month (Pocket money + part-time stipend)
        income_amt = random.randint(12000, 18000)
        transactions.append({
            "id": current_id,
            "amount": income_amt,
            "type": "income",
            "category": "Allowance",
            "date": month_start.strftime("%Y-%m-%d"),
            "notes": "Monthly pocket money from parents",
            "is_anomaly": False
        })
        current_id += 1
        
        # Add another small income like stipend or freelancing
        if random.random() > 0.4:
            transactions.append({
                "id": current_id,
                "amount": random.randint(1500, 4000),
                "type": "income",
                "category": "Stipend",
                "date": (month_start + datetime.timedelta(days=15)).strftime("%Y-%m-%d"),
                "notes": "Freelance web design payment",
                "is_anomaly": False
            })
            current_id += 1

        # Fixed Rent Expense on 2nd of the month
        transactions.append({
            "id": current_id,
            "amount": random.randint(4500, 5000),
            "type": "expense",
            "category": "Rent/Hostel",
            "date": (month_start + datetime.timedelta(days=2)).strftime("%Y-%m-%d"),
            "notes": "Hostel room rent",
            "is_anomaly": False
        })
        current_id += 1
        
        # Daily or semi-daily expenses
        days_in_month = 30
        for day in range(1, days_in_month + 1):
            txn_date = month_start + datetime.timedelta(days=day)
            
            # Decide how many expenses on this day (0 to 3)
            num_txns = np.random.choice([0, 1, 2, 3], p=[0.2, 0.5, 0.2, 0.1])
            for _ in range(num_txns):
                cat = np.random.choice(list(categories.keys()), p=[categories[c]["weight"] for c in categories.keys()])
                min_val = categories[cat]["min"]
                max_val = categories[cat]["max"]
                
                # Log-normal distribution of expense amounts
                amount = int(np.random.lognormal(mean=np.log((min_val + max_val)/2), sigma=0.4))
                amount = max(min_val, min(amount, max_val * 2)) # Clip values
                
                # Add specific notes based on category
                notes_choices = {
                    "Food": ["Canteen lunch", "Chai and Maggi", "Dinner with roommates", "Zomato order", "Groceries", "Hostel mess fee"],
                    "Academics": ["Notebooks and pens", "Photocopying notes", "Semester textbook", "Online course fee", "Exam registration"],
                    "Entertainment": ["Movie ticket", "Netflix subscription", "Gaming zone", "Concert ticket", "Weekend party", "Cafe hanging"],
                    "Travel": ["Auto rickshaw fare", "Metro recharge", "Uber ride", "Train ticket to hometown", "Bus ticket"],
                    "Shopping": ["New t-shirt", "Sneakers", "Phone case", "Deodorant", "Earphones"]
                }
                note = random.choice(notes_choices.get(cat, ["General expense"]))
                
                # Check for anomalies (occasional high spending)
                is_anomaly = False
                if random.random() < 0.03: # 3% chance of anomalous transaction
                    amount = int(amount * random.uniform(5.0, 10.0))
                    note = f"UNUSUAL: {note} (Big spend)"
                    is_anomaly = True
                
                transactions.append({
                    "id": current_id,
                    "amount": amount,
                    "type": "expense",
                    "category": cat,
                    "date": txn_date.strftime("%Y-%m-%d"),
                    "notes": note,
                    "is_anomaly": is_anomaly
                })
                current_id += 1
                
    df = pd.DataFrame(transactions)
    df.to_csv(os.path.join(DATA_DIR, "student_transactions.csv"), index=False)
    print(f"Generated {len(df)} transactions and saved to data/student_transactions.csv")
    return df

def train_models():
    print("Generating training data...")
    df = generate_student_data(num_months=12)
    
    # --- 1. Train Anomaly Detection Model (Isolation Forest) ---
    print("Training Anomaly Detection Model...")
    expenses = df[df["type"] == "expense"].copy()
    
    # Feature engineering for transactions: amount, and category mapped to numeric
    # Let's map categories to integers
    cat_mapping = {cat: idx for idx, cat in enumerate(expenses["category"].unique())}
    expenses["cat_code"] = expenses["category"].map(cat_mapping)
    
    X_anomaly = expenses[["amount", "cat_code"]].values
    
    # Train Isolation Forest
    # Contamination set to roughly 4-5% based on our anomaly generation rate
    clf = IsolationForest(n_estimators=100, contamination=0.05, random_state=42)
    clf.fit(X_anomaly)
    
    # Save Anomaly Model and Metadata
    anomaly_pack = {
        "model": clf,
        "category_mapping": cat_mapping
    }
    joblib.dump(anomaly_pack, os.path.join(MODELS_DIR, "anomaly_detector.joblib"))
    print("Saved anomaly_detector.joblib")
    
    # --- 2. Train Monthly Expense Forecast Model (Linear Regression) ---
    print("Training Monthly Spending Forecast Model...")
    expenses["date_dt"] = pd.to_datetime(expenses["date"])
    expenses["year_month"] = expenses["date_dt"].dt.to_period("M")
    
    monthly_totals = expenses.groupby("year_month")["amount"].sum().reset_index()
    monthly_totals["month_index"] = np.arange(len(monthly_totals))
    
    X_fore = monthly_totals[["month_index"]].values
    y_fore = monthly_totals["amount"].values
    
    forecaster = LinearRegression()
    forecaster.fit(X_fore, y_fore)
    
    # Save Forecast Model
    joblib.dump(forecaster, os.path.join(MODELS_DIR, "monthly_forecaster.joblib"))
    print("Saved monthly_forecaster.joblib")
    
    # --- 3. Train Category-wise Expense Forecast Model (Random Forest) ---
    print("Training Category-wise Spending Forecast Model...")
    # Group by month and category
    cat_monthly = expenses.groupby(["year_month", "category"])["amount"].sum().reset_index()
    
    # Build a pivot table of month_index and category codes
    # We want to predict category spending next month based on month_index
    # First, let's establish all month indices
    months_mapping = {period: idx for idx, period in enumerate(monthly_totals["year_month"])}
    cat_monthly["month_index"] = cat_monthly["year_month"].map(months_mapping)
    cat_monthly["cat_code"] = cat_monthly["category"].map(cat_mapping)
    
    X_cat = cat_monthly[["month_index", "cat_code"]].values
    y_cat = cat_monthly["amount"].values
    
    cat_forecaster = RandomForestRegressor(n_estimators=50, random_state=42)
    cat_forecaster.fit(X_cat, y_cat)
    
    # Save Category Forecast Model
    joblib.dump(cat_forecaster, os.path.join(MODELS_DIR, "category_forecaster.joblib"))
    print("Saved category_forecaster.joblib")
    
if __name__ == "__main__":
    train_models()
