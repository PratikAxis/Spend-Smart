import csv
import io
import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Transaction
from ..schemas import TransactionCreate, TransactionOut
from ..auth.helpers import get_current_user, User

# Import the ML anomaly detection function
from ml_models.anomaly_detection import detect_anomaly

router = APIRouter(prefix="/api/transactions")

@router.get("", response_model=List[TransactionOut])
def get_transactions(
    type: Optional[str] = None,
    category: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Transaction).filter(Transaction.user_id == current_user.id)
    
    if type:
        query = query.filter(Transaction.type == type)
    if category:
        query = query.filter(Transaction.category == category)
    if start_date:
        try:
            start = datetime.datetime.strptime(start_date, "%Y-%m-%d").date()
            query = query.filter(Transaction.date >= start)
        except ValueError:
            pass
    if end_date:
        try:
            end = datetime.datetime.strptime(end_date, "%Y-%m-%d").date()
            query = query.filter(Transaction.date <= end)
        except ValueError:
            pass
    if search:
        query = query.filter(Transaction.notes.ilike(f"%{search}%"))
        
    # Return sorted by date descending, then id descending
    return query.order_by(Transaction.date.desc(), Transaction.id.desc()).all()

@router.post("", response_model=TransactionOut, status_code=status.HTTP_201_CREATED)
def create_transaction(
    transaction_data: TransactionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Run ML Anomaly Detection on the transaction if it is an expense
    is_anom = False
    if transaction_data.type == "expense":
        try:
            is_anom = detect_anomaly(transaction_data.amount, transaction_data.category)
        except Exception as e:
            print(f"Error executing anomaly detection: {e}")
            
    new_txn = Transaction(
        user_id=current_user.id,
        amount=transaction_data.amount,
        type=transaction_data.type,
        category=transaction_data.category,
        date=transaction_data.date,
        notes=transaction_data.notes,
        is_anomaly=is_anom
    )
    db.add(new_txn)
    db.commit()
    db.refresh(new_txn)
    return new_txn

@router.delete("/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_transaction(
    transaction_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    txn = db.query(Transaction).filter(
        Transaction.id == transaction_id, 
        Transaction.user_id == current_user.id
    ).first()
    
    if not txn:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transaction not found"
        )
        
    db.delete(txn)
    db.commit()
    return None

@router.post("/import", response_model=List[TransactionOut])
async def import_transactions_csv(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not file.filename.endswith('.csv'):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file must be a CSV."
        )
        
    contents = await file.read()
    string_data = contents.decode("utf-8")
    csv_file = io.StringIO(string_data)
    reader = csv.DictReader(csv_file)
    
    # Expected headers: amount, type, category, date, notes
    transactions_to_add = []
    
    for row in reader:
        try:
            amount = float(row.get("amount", 0))
            txn_type = row.get("type", "expense").strip().lower()
            category = row.get("category", "Miscellaneous").strip()
            date_str = row.get("date", datetime.date.today().strftime("%Y-%m-%d")).strip()
            notes = row.get("notes", "").strip()
            
            txn_date = datetime.datetime.strptime(date_str, "%Y-%m-%d").date()
            
            # Anomaly check
            is_anom = False
            if txn_type == "expense":
                try:
                    is_anom = detect_anomaly(amount, category)
                except Exception:
                    pass
            
            new_txn = Transaction(
                user_id=current_user.id,
                amount=amount,
                type=txn_type,
                category=category,
                date=txn_date,
                notes=notes,
                is_anomaly=is_anom
            )
            db.add(new_txn)
            transactions_to_add.append(new_txn)
        except Exception as e:
            # Skip invalid lines
            print(f"Skipping CSV line due to parse error: {e}")
            
    if not transactions_to_add:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No valid transactions found in CSV."
        )
        
    db.commit()
    
    # Return the newly imported transactions
    for t in transactions_to_add:
        db.refresh(t)
        
    return transactions_to_add
