"""
Prediction module. Loads persisted model and returns risk predictions.
"""
import os
import pickle
from datetime import datetime, timezone

import numpy as np

from .feature_engineering import prepare_single_input

MODEL_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "..", "models")
MODEL_PATH = os.path.join(MODEL_DIR, "risk_model.pkl")
META_PATH = os.path.join(MODEL_DIR, "risk_model_meta.json")

_model = None
_version = "2.0.0"


def _load_model():
    global _model, _version
    if _model is None:
        if not os.path.exists(MODEL_PATH):
            from .train import train_and_persist
            train_and_persist()
        with open(MODEL_PATH, "rb") as f:
            _model = pickle.load(f)
        if os.path.exists(META_PATH):
            import json
            with open(META_PATH) as f:
                _version = json.load(f).get("version", "2.0.0")
    return _model


def predict_risk(input_data: dict) -> dict:
    """
    Predict default probability and return structured result.
    input_data keys: gdp_growth, inflation, lending_rate, external_debt_gni,
                     revenue, operating_cost, debt_service, traffic_forecast
    """
    model = _load_model()
    X = prepare_single_input(input_data)
    prob = float(np.clip(model.predict(X)[0], 0, 1))

    # Derive outputs
    revenue = input_data.get("revenue", 0)
    expected_loss = prob * revenue

    if prob < 0.1:
        category = "Low Risk"
    elif prob < 0.3:
        category = "Moderate Risk"
    elif prob < 0.6:
        category = "Elevated Risk"
    else:
        category = "High Risk"

    # Confidence: inverse of model uncertainty proxy (distance from 0.5)
    confidence = round(min(1.0, abs(prob - 0.5) * 2 + 0.5), 3)

    return {
        "default_probability": round(prob, 4),
        "expected_loss": round(expected_loss, 0),
        "risk_category": category,
        "confidence": confidence,
        "model_version": _version,
        "prediction_timestamp": datetime.now(timezone.utc).isoformat(),
    }
