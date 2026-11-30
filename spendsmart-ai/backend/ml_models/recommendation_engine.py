import numpy as np

def calculate_financial_health_score(income: float, expenses: float, budget: float, num_anomalies: int) -> dict:
    """
    Calculate a spending score and financial health meter from 0 to 100.
    Returns score, status string, and color code.
    """
    if income <= 0:
        status = "No Data" if expenses == 0 else "No Income Data"
        color = "#8a94a6" if expenses == 0 else "#ff5f6d"
        return {"score": 0, "status": status, "color": color, "savings_rate": 0.0}
        
    savings = income - expenses
    savings_rate = (savings / income) * 100
    
    # 1. Savings Rate Component (out of 40 points)
    # A student saving 30%+ of allowance gets full points
    if savings_rate >= 30:
        savings_score = 40
    elif savings_rate > 0:
        savings_score = (savings_rate / 30) * 40
    else:
        savings_score = 0
        
    # 2. Budget Compliance Component (out of 40 points)
    # How close the user is to their budget
    if budget <= 0:
        budget_score = 30 # Neutral
    elif expenses <= budget:
        # Full points if under budget, scaled if very far under
        budget_score = 40
    else:
        # Penalized if over budget
        over_pct = (expenses - budget) / budget
        budget_score = max(0, 40 - (over_pct * 80))
        
    # 3. Anomaly / Impulse Spends Component (out of 20 points)
    # Penalize for anomalous transactions (impulse purchases)
    anomaly_penalty = num_anomalies * 5
    anomaly_score = max(0, 20 - anomaly_penalty)
    
    total_score = int(savings_score + budget_score + anomaly_score)
    total_score = min(100, max(0, total_score))
    
    # Status categorizations
    if total_score >= 80:
        status = "Excellent"
        color = "#2dd4a0" # Teal-green
    elif total_score >= 60:
        status = "Good"
        color = "#4facfe" # Blue
    elif total_score >= 40:
        status = "Average"
        color = "#6c6fff" # Indigo-violet
    else:
        status = "Critical"
        color = "#ff5f6d" # Coral-red
        
    return {
        "score": total_score,
        "status": status,
        "color": color,
        "savings_rate": round(savings_rate, 2),
        "savings_score": round(savings_score, 1),
        "budget_score": round(budget_score, 1),
        "anomaly_score": round(anomaly_score, 1)
    }

def generate_student_recommendations(category_totals: dict, budget: float, expenses: float) -> list:
    """
    Generate category-wise saving recommendations specifically for Indian college students.
    """
    recommendations = []
    
    # Check overall spending
    if budget > 0 and expenses > budget:
        recommendations.append({
            "category": "General",
            "title": "Budget Limit Exceeded",
            "description": f"You are ₹{int(expenses - budget)} over your budget. Try locking your non-essential spending for the rest of the month.",
            "impact": "High"
        })
        
    # Check specific categories
    food_spend = category_totals.get("Food", 0)
    ent_spend = category_totals.get("Entertainment", 0)
    travel_spend = category_totals.get("Travel", 0)
    shopping_spend = category_totals.get("Shopping", 0)
    acad_spend = category_totals.get("Academics", 0)
    
    total_spend = sum(category_totals.values()) if category_totals else 1
    
    # Food recommendations (Indian student context: Mess, canteen, Zomato/Swiggy)
    if food_spend / total_spend > 0.35 and food_spend > 2000:
        recommendations.append({
            "category": "Food",
            "title": "High Dining Out Expense",
            "description": "Your food expenses are over 35% of your total budget. Consider eating at the hostel mess more often and using Swiggy/Zomato discount coupons or sharing orders with roommates.",
            "impact": "Medium"
        })
        
    # Entertainment recommendations (Netflix, clubs, cafes, cinema)
    if ent_spend / total_spend > 0.20 and ent_spend > 1500:
        recommendations.append({
            "category": "Entertainment",
            "title": "Impulse Entertainment Spending",
            "description": "Entertainment is consuming a large chunk of your pocket money. Look out for split subscriptions (Netflix/Spotify Student Plan) and check for free campus events or student discounts at movie theaters.",
            "impact": "Medium"
        })
        
    # Shopping recommendations (Myntra, Amazon, tech)
    if shopping_spend / total_spend > 0.20 and shopping_spend > 2000:
        recommendations.append({
            "category": "Shopping",
            "title": "Shopping Splurges",
            "description": "You spent a lot on shopping. Use the '3-Day Rule': add items to your cart and wait 3 days. If you still need them, check for student discounts on Amazon Prime Student or Unidays.",
            "impact": "High"
        })

    # Travel recommendations (Uber/Ola vs Metro/Auto)
    if travel_spend / total_spend > 0.15 and travel_spend > 1000:
        recommendations.append({
            "category": "Travel",
            "title": "High Transit Costs",
            "description": "Reduce travel costs by using metro cards, shared auto-rickshaws, or college shuttle services instead of booking individual Uber/Ola cabs.",
            "impact": "Low"
        })
        
    # Academic savings
    if acad_spend > 1500:
        recommendations.append({
            "category": "Academics",
            "title": "Academic Spend Hack",
            "description": "You're spending heavily on academics. Check the college library for textbooks, join senior student resell groups for half-price books, or use online open-source PDFs.",
            "impact": "Low"
        })

    # Add general student financial hacks if list is short
    if len(recommendations) < 3:
        recommendations.append({
            "category": "General",
            "title": "Emergency Fund Starter",
            "description": "Try to save at least 10% of your monthly pocket money in a separate digital wallet account (like a secondary UPI node) and label it as 'Emergency Book/Exam Fund'.",
            "impact": "Medium"
        })
        recommendations.append({
            "category": "General",
            "title": "Use UPI Wisely",
            "description": "UPI makes small transactions of ₹10, ₹20 feel invisible. At the end of each day, review your UPI history to avoid 'death by a thousand small cups of chai'.",
            "impact": "Medium"
        })
        
    return recommendations
