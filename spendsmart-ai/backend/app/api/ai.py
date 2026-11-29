import os
import requests
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from collections import defaultdict
import datetime

from ..database import get_db
from ..models import Transaction
from ..schemas import ChatQuery, ChatResponse
from ..auth.helpers import get_current_user, User

router = APIRouter(prefix="/api/chat")

GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

def build_student_context(user: User, db: Session) -> str:
    """
    Gather financial stats of the current user to inject as context into the prompt.
    """
    today = datetime.date.today()
    current_month_str = today.strftime("%Y-%m")
    
    txns = db.query(Transaction).filter(Transaction.user_id == user.id).all()
    
    current_month_income = 0.0
    current_month_expense = 0.0
    current_month_cats = defaultdict(float)
    anomalies_count = 0
    recent_list = []
    
    for t in txns:
        if t.date.strftime("%Y-%m") == current_month_str:
            if t.type == "income":
                current_month_income += t.amount
            else:
                current_month_expense += t.amount
                current_month_cats[t.category] += t.amount
                if t.is_anomaly:
                    anomalies_count += 1
                    
    # Sort category spending
    sorted_cats = sorted(current_month_cats.items(), key=lambda x: x[1], reverse=True)
    cat_summary = ", ".join([f"{cat}: ₹{amt}" for cat, amt in sorted_cats[:4]])
    
    # Get last 5 transactions
    recent_txns = db.query(Transaction).filter(
        Transaction.user_id == user.id
    ).order_by(Transaction.date.desc()).limit(5).all()
    
    for t in recent_txns:
        recent_list.append(f"- ₹{t.amount} for {t.notes or t.category} ({t.type}) on {t.date}")
        
    recent_txns_str = "\n".join(recent_list)
    
    context = f"""
    [STUDENT ACCOUNT SUMMARY]
    Student Name: {user.name}
    Monthly Budget: ₹{user.monthly_budget}
    Current Month Savings Goal: ₹{user.saving_goal}
    Current Month Income so far: ₹{current_month_income}
    Current Month Expense so far: ₹{current_month_expense}
    Number of Flagged Anomaly (Impulse) Spends: {anomalies_count}
    Top Spending Categories: {cat_summary if cat_summary else 'No expense data yet'}
    
    Recent Transactions:
    {recent_txns_str if recent_txns_str else 'No transactions recorded yet'}
    """
    return context

@router.post("", response_model=ChatResponse)
def chat_with_gemini(
    query: ChatQuery,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    student_context = build_student_context(current_user, db)
    
    system_prompt = f"""You are SpendSmart AI, a financial advisor chatbot specialized for Indian college students. 
    Analyze spending patterns, detect unnecessary expenses, give personalized saving recommendations, explain monthly summaries, and provide actionable budgeting advice.
    Be extremely concise, friendly, and practical. Use relatable terms (canteen, chai, metro, auto, Zomato, hostel, pocket money).
    
    Here is the live financial context of the student you are talking to:
    {student_context}
    
    Always address the student by their name: {current_user.name}. Keep your response limited to 2-3 short paragraphs max, and use bullet points for lists.
    """
    
    # Structure contents for Gemini API (user / model roles)
    contents = []
    
    # Map chat history
    for msg in query.history:
        role = "user" if msg.sender.lower() == "user" else "model"
        contents.append({
            "role": role,
            "parts": [{"text": msg.text}]
        })
        
    # Append the current message
    contents.append({
        "role": "user",
        "parts": [{"text": query.message}]
    })
    
    payload = {
        "contents": contents,
        "systemInstruction": {
            "parts": [{"text": system_prompt}]
        },
        "generationConfig": {
            "temperature": 0.7,
            "maxOutputTokens": 400
        }
    }
    
    headers = {"Content-Type": "application/json"}
    gemini_api_key = os.getenv("GEMINI_API_KEY", "").strip()

    if not gemini_api_key:
        fallback_reply = generate_fallback_reply(query.message, current_user, db)
        return ChatResponse(reply=fallback_reply)

    gemini_url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={gemini_api_key}"

    try:
        response = requests.post(gemini_url, json=payload, headers=headers, timeout=10)
        
        if response.status_code != 200:
            print(f"Gemini API Error: {response.text}")
            raise HTTPException(status_code=502, detail="Error communicating with Gemini AI service")
            
        data = response.json()
        reply_text = data["candidates"][0]["content"]["parts"][0]["text"]
        return ChatResponse(reply=reply_text)
        
    except Exception as e:
        print(f"Chat error: {e}")
        # Rule-based fallback if API key fails or network is down
        fallback_reply = generate_fallback_reply(query.message, current_user, db)
        return ChatResponse(reply=fallback_reply)

def generate_fallback_reply(message: str, user: User, db: Session) -> str:
    """
    Generates a helpful fallback reply in case the Gemini API call fails.
    """
    msg_lower = message.lower()
    
    intro = f"Hey {user.name}, I'm running in offline mode right now, but here's some advice based on your current stats: "
    
    if "budget" in msg_lower or "limit" in msg_lower:
        return intro + f"Your monthly budget is ₹{user.monthly_budget}. Make sure you track every UPI payment, as small canteen and chai spends add up quickly! Try splitting it into weekly caps."
        
    if "save" in msg_lower or "saving" in msg_lower:
        return intro + f"Your monthly savings goal is ₹{user.saving_goal}. You can save a lot by getting split subscriptions for streaming, using student discounts, and taking public transit (buses/metro) instead of Ola or Uber cabs."
        
    if "food" in msg_lower or "eat" in msg_lower or "zomato" in msg_lower:
        return intro + "Food is usually a student's highest expense! Try to stick to the mess meals and keep Zomato/Swiggy orderings for special weekends. Sharing orders with roomies also splits delivery charges!"
        
    return intro + f"I see you have set a budget of ₹{user.monthly_budget}. Focus on keeping your savings streak going, and let me know if you want to export your transaction history to plan better!"
