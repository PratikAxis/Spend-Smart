import os
import joblib
import numpy as np

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS_DIR = os.path.join(BASE_DIR, "trained_models")

# Default category mappings if model not loaded
DEFAULT_CAT_MAPPING = {
    "Food": 0,
    "Rent/Hostel": 1,
    "Academics": 2,
    "Entertainment": 3,
    "Travel": 4,
    "Shopping": 5,
    "Allowance": 6,
    "Stipend": 7,
    "Miscellaneous": 8
}

def load_anomaly_model():
    model_path = os.path.join(MODELS_DIR, "anomaly_detector.joblib")
    if os.path.exists(model_path):
        try:
            return joblib.load(model_path)
        except Exception as e:
            print(f"Error loading anomaly detector: {e}")
    return None

def detect_anomaly(amount: float, category: str) -> bool:
    """
    Check if a transaction is anomalous (i.e. outlier high spending)
    using the Isolation Forest model.
    """
    pack = load_anomaly_model()
    
    if pack is None:
        # Fallback rule-based anomaly detection (e.g., spending more than 4000 INR on one normal purchase,
        # or typical categories like Food exceeding 1500 INR, Travel exceeding 1000 INR)
        if category == "Food" and amount > 1500:
            return True
        if category == "Travel" and amount > 1000:
            return True
        if category == "Shopping" and amount > 4000:
            return True
        if category == "Entertainment" and amount > 3000:
            return True
        if amount > 5000 and category != "Rent/Hostel":
            return True
        return False
        
    model = pack["model"]
    cat_mapping = pack.get("category_mapping", DEFAULT_CAT_MAPPING)
    
    # Map category to integer
    cat_code = cat_mapping.get(category, cat_mapping.get("Miscellaneous", 8))
    
    X = np.array([[amount, cat_code]])
    
    # IsolationForest predict returns -1 for anomalies, 1 for normal
    prediction = model.predict(X)[0]
    
    # We want to make sure it's an anomaly AND is higher than average (we don't flag small amounts as anomalous)
    # E.g. isolation forest might flag amount=10 as an anomaly if it's rare, but it's not a financial concern.
    is_outlier = prediction == -1
    
    # Only flag as anomaly if it is a relatively large amount
    is_significant_spend = False
    if category == "Food" and amount > 600:
        is_significant_spend = True
    elif category == "Travel" and amount > 500:
        is_significant_spend = True
    elif category == "Entertainment" and amount > 1000:
        is_significant_spend = True
    elif category == "Shopping" and amount > 2500:
        is_significant_spend = True
    elif category == "Academics" and amount > 1500:
        is_significant_spend = True
    elif amount > 3500 and category != "Rent/Hostel":
        is_significant_spend = True
        
    return bool(is_outlier and is_significant_spend)

if __name__ == "__main__":
    # Test cases
    test_cases = [
        (200, "Food"),
        (2500, "Food"),       # Likely anomaly
        (4500, "Rent/Hostel"), # Normal rent
        (100, "Travel"),
        (1500, "Travel"),     # Likely anomaly
        (8000, "Shopping")    # Anomaly
    ]
    
    print("Testing Anomaly Detection:")
    for amt, cat in test_cases:
        ans = detect_anomaly(amt, cat)
        print(f"Amt: ₹{amt}, Category: {cat} -> Is Anomaly? {ans}")
