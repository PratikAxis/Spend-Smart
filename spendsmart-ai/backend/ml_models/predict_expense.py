import os
import joblib
import numpy as np
import pandas as pd

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS_DIR = os.path.join(BASE_DIR, "trained_models")

def predict_next_month_expense(historical_monthly_totals: list) -> float:
    """
    Predict next month's spending based on historical monthly spending totals.
    If historical data is sparse, fall back to EMA or simple averaging.
    """
    if len(historical_monthly_totals) == 0:
        return 0.0
    
    # Fallback to average/EMA if we have very little data
    if len(historical_monthly_totals) < 3:
        return float(np.mean(historical_monthly_totals))
        
    # Attempt to load the pre-trained linear regression model
    model_path = os.path.join(MODELS_DIR, "monthly_forecaster.joblib")
    if os.path.exists(model_path):
        try:
            model = joblib.load(model_path)
            # Predict using the next index
            next_index = len(historical_monthly_totals)
            prediction = model.predict(np.array([[next_index]]))[0]
            # Enforce reasonable range based on history (no negative spending or massive jumps)
            min_limit = min(historical_monthly_totals) * 0.7
            max_limit = max(historical_monthly_totals) * 1.5
            return float(np.clip(prediction, min_limit, max_limit))
        except Exception as e:
            print(f"Error using monthly_forecaster model: {e}")
            
    # Fallback: Simple Linear Regression on the spot or EMA
    n = len(historical_monthly_totals)
    x = np.arange(n).reshape(-1, 1)
    y = np.array(historical_monthly_totals)
    
    from sklearn.linear_model import LinearRegression
    temp_model = LinearRegression()
    temp_model.fit(x, y)
    prediction = temp_model.predict(np.array([[n]]))[0]
    return float(np.clip(prediction, min(y) * 0.7, max(y) * 1.5))

def calculate_ema(data_list: list, span: int = 3) -> list:
    """
    Calculate the Exponential Moving Average (EMA) for a series of values.
    """
    if not data_list:
        return []
    df = pd.Series(data_list)
    ema = df.ewm(span=span, adjust=False).mean()
    return ema.tolist()

if __name__ == "__main__":
    # Test case
    test_history = [8500, 9200, 8900, 9500, 11000, 10200]
    pred = predict_next_month_expense(test_history)
    ema_vals = calculate_ema(test_history)
    print(f"History: {test_history}")
    print(f"EMA Trend: {ema_vals}")
    print(f"Next Month Forecast: {pred}")
