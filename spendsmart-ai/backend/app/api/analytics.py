import datetime
from collections import defaultdict
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Transaction
from ..schemas import DashboardSummary, AnalyticsPredictions, ChartDataPoint, HealthMeter, RecommendationOut
from ..auth.helpers import get_current_user, User

# Import ML model logic
from ml_models.predict_expense import predict_next_month_expense
from ml_models.category_forecast import predict_category_spend
from ml_models.recommendation_engine import calculate_financial_health_score, generate_student_recommendations

router = APIRouter(prefix="/api/analytics")

def get_monthly_aggregates(db: Session, user_id: int):
    """
    Helper to get income and expense aggregates grouped by year-month.
    """
    txns = db.query(Transaction).filter(Transaction.user_id == user_id).all()
    
    monthly_data = defaultdict(lambda: {"income": 0.0, "expense": 0.0, "categories": defaultdict(float), "anomalies": 0})
    
    for t in txns:
        year_month = t.date.strftime("%Y-%m")
        if t.type == "income":
            monthly_data[year_month]["income"] += t.amount
        else:
            monthly_data[year_month]["expense"] += t.amount
            monthly_data[year_month]["categories"][t.category] += t.amount
            if t.is_anomaly:
                monthly_data[year_month]["anomalies"] += 1
                
    return monthly_data

@router.get("/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    today = datetime.date.today()
    current_month_str = today.strftime("%Y-%m")
    
    # Fetch all transactions to build aggregates
    txns = db.query(Transaction).filter(Transaction.user_id == current_user.id).all()
    
    total_income = 0.0
    total_expense = 0.0
    
    current_month_income = 0.0
    current_month_expense = 0.0
    current_month_anomalies = 0
    current_month_cats = defaultdict(float)
    
    for t in txns:
        # Lifetime totals
        if t.type == "income":
            total_income += t.amount
        else:
            total_expense += t.amount
            
        # Current month specific
        if t.date.strftime("%Y-%m") == current_month_str:
            if t.type == "income":
                current_month_income += t.amount
            else:
                current_month_expense += t.amount
                current_month_cats[t.category] += t.amount
                if t.is_anomaly:
                    current_month_anomalies += 1
                    
    # Calculate savings streak (consecutive months where savings >= saving_goal)
    monthly_aggs = get_monthly_aggregates(db, current_user.id)
    sorted_months = sorted(list(monthly_aggs.keys()))
    
    savings_streak = 0
    for month in reversed(sorted_months):
        income_m = monthly_aggs[month]["income"]
        expense_m = monthly_aggs[month]["expense"]
        net_savings = income_m - expense_m
        if net_savings >= current_user.saving_goal:
            savings_streak += 1
        else:
            break # Streak broken
            
    # Call ML recommendation engine for health score and tips
    # Treat current month pocket money as the income reference, fall back to allowance default if 0
    income_ref = current_month_income if current_month_income > 0 else 12000.0
    health_score_data = calculate_financial_health_score(
        income=income_ref,
        expenses=current_month_expense,
        budget=current_user.monthly_budget,
        num_anomalies=current_month_anomalies
    )
    
    health_meter = HealthMeter(
        score=health_score_data["score"],
        status=health_score_data["status"],
        color=health_score_data["color"],
        savings_rate=health_score_data["savings_rate"]
    )
    
    # Recommendations
    tips = generate_student_recommendations(
        category_totals=dict(current_month_cats),
        budget=current_user.monthly_budget,
        expenses=current_month_expense
    )
    
    recommendations_out = [
        RecommendationOut(
            category=t["category"],
            title=t["title"],
            description=t["description"],
            impact=t["impact"]
        ) for t in tips
    ]
    
    # Recent 5 transactions
    recent_txns = db.query(Transaction).filter(
        Transaction.user_id == current_user.id
    ).order_by(Transaction.date.desc(), Transaction.id.desc()).limit(5).all()
    
    return DashboardSummary(
        total_balance=total_income - total_expense,
        total_income=current_month_income,
        total_expense=current_month_expense,
        monthly_budget=current_user.monthly_budget,
        saving_goal=current_user.saving_goal,
        savings_streak=savings_streak,
        financial_health=health_meter,
        recent_transactions=recent_txns,
        recommendations=recommendations_out
    )

@router.get("/predictions", response_model=AnalyticsPredictions)
def get_ml_predictions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    monthly_aggs = get_monthly_aggregates(db, current_user.id)
    sorted_months = sorted(list(monthly_aggs.keys()))
    
    # 1. Total monthly expense forecast
    historical_expenses = [monthly_aggs[m]["expense"] for m in sorted_months]
    predicted_total = predict_next_month_expense(historical_expenses)
    
    # 2. Category forecasting
    # Get standard categories
    categories = ["Food", "Entertainment", "Travel", "Shopping", "Academics", "Miscellaneous"]
    predicted_categories = []
    
    for cat in categories:
        # Extract history for this category
        cat_history = []
        for m in sorted_months:
            cat_history.append(monthly_aggs[m]["categories"].get(cat, 0.0))
            
        pred_cat_spend = predict_category_spend(cat, cat_history)
        predicted_categories.append(
            ChartDataPoint(label=cat, amount=round(pred_cat_spend, 2))
        )
        
    # 3. Fetch all detected anomalies
    anomalies = db.query(Transaction).filter(
        Transaction.user_id == current_user.id,
        Transaction.is_anomaly == True
    ).order_by(Transaction.date.desc()).all()
    
    return AnalyticsPredictions(
        forecast_total_spend=round(predicted_total, 2),
        predicted_category_spend=predicted_categories,
        detected_anomalies=anomalies
    )

@router.get("/trends")
def get_spending_trends(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Fetch all transactions to form trends
    txns = db.query(Transaction).filter(Transaction.user_id == current_user.id).all()
    today = datetime.date.today()
    current_month_str = today.strftime("%Y-%m")
    
    # 1. Weekly trends (Last 4 weeks expenses)
    weekly_totals = defaultdict(float)
    for i in range(4):
        start = today - datetime.timedelta(days=7 * (i + 1))
        end = today - datetime.timedelta(days=7 * i)
        week_label = f"Week {4 - i}"
        for t in txns:
            if t.type == "expense" and start <= t.date <= end:
                weekly_totals[week_label] += t.amount
                
    weekly_chart = [
        {"label": week, "amount": weekly_totals[week]} 
        for week in sorted(list(weekly_totals.keys()))
    ]
    
    # If weekly_chart is empty, mock some basic indicators
    if not weekly_chart:
        weekly_chart = [{"label": "Week 1", "amount": 0}, {"label": "Week 2", "amount": 0}, {"label": "Week 3", "amount": 0}, {"label": "Week 4", "amount": 0}]

    # 2. Category Pie Chart data (Current month expenses)
    category_totals = defaultdict(float)
    for t in txns:
        if t.type == "expense" and t.date.strftime("%Y-%m") == current_month_str:
            category_totals[t.category] += t.amount
            
    category_chart = [
        {"label": cat, "amount": amt} for cat, amt in category_totals.items()
    ]
    
    # 3. Monthly trends (Last 6 months comparison)
    monthly_aggs = get_monthly_aggregates(db, current_user.id)
    sorted_months = sorted(list(monthly_aggs.keys()))[-6:] # Keep last 6 months
    
    monthly_comparison = []
    for month in sorted_months:
        monthly_comparison.append({
            "month": month,
            "income": monthly_aggs[month]["income"],
            "expense": monthly_aggs[month]["expense"]
        })
        
    return {
        "weekly_trends": weekly_chart,
        "category_spending": category_chart,
        "monthly_comparison": monthly_comparison
    }
