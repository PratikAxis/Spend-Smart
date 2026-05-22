import os
import joblib
import numpy as np

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS_DIR = os.path.join(BASE_DIR, "trained_models")

DEFAULT_CAT_MAPPING = {
    "Food": 0,
    "Rent/Hostel": 1,
    "Academics": 2,
    "Entertainment": 3,
    "Travel": 4,
    "Shopping": 5,
    "Miscellaneous": 8
}

def predict_category_spend(category: str, historical_category_totals: list) -> float:
    """
    Predict next month's spend for a specific category.
    historical_category_totals is a list of spending totals for this category over past months.
    """
    if len(historical_category_totals) == 0:
        # Default starting values for Indian students
        defaults = {
            "Food": 3500,
            "Rent/Hostel": 4500,
            "Academics": 800,
            "Entertainment": 1500,
            "Travel": 600,
            "Shopping": 1500,
            "Miscellaneous": 500
        }
        return float(defaults.get(category, 500))
        
    if len(historical_category_totals) < 3:
        return float(np.mean(historical_category_totals))
        
    model_path = os.path.join(MODELS_DIR, "category_forecaster.joblib")
    if os.path.exists(model_path):
        try:
            model = joblib.load(model_path)
            # Find next month index
            next_month_idx = len(historical_category_totals)
            # Map category
            # Let's see if we have the mapping from anomaly_detector (they share categories)
            cat_mapping = DEFAULT_CAT_MAPPING
            anomaly_path = os.path.join(MODELS_DIR, "anomaly_detector.joblib")
            if os.path.exists(anomaly_path):
                anomaly_pack = joblib.load(anomaly_path)
                cat_mapping = anomaly_pack.get("category_mapping", DEFAULT_CAT_MAPPING)
                
            cat_code = cat_mapping.get(category, cat_mapping.get("Miscellaneous", 8))
            
            X = np.array([[next_month_idx, cat_code]])
            prediction = model.predict(X)[0]
            
            # Bound prediction to reasonable values based on history
            min_limit = min(historical_category_totals) * 0.6
            max_limit = max(historical_category_totals) * 1.5
            return float(np.clip(prediction, min_limit, max_limit))
        except Exception as e:
            print(f"Error in category_forecaster: {e}")
            
    # Fallback: Simple moving average
    return float(np.mean(historical_category_totals[-3:]) * 1.05)
