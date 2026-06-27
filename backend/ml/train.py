"""
Model training pipeline.
Evaluates XGBoost, CatBoost, and Random Forest on real ETL data.
Selects and persists the best model.
"""
import json
import os
import pickle
from datetime import datetime, timezone

import numpy as np
from sklearn.model_selection import train_test_split
from xgboost import XGBRegressor
from catboost import CatBoostRegressor
from sklearn.ensemble import RandomForestRegressor

from .data_loader import load_dataset, FEATURE_COLUMNS, FEATURE_DOCS, DATA_SOURCES
from .feature_engineering import engineer_features
from .metrics import evaluate_model, cross_validate

MODEL_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "..", "models")
MODEL_PATH = os.path.join(MODEL_DIR, "risk_model.pkl")
META_PATH = os.path.join(MODEL_DIR, "risk_model_meta.json")


def train_and_persist() -> dict:
    """Train models, select best, persist to disk. Returns training report."""
    os.makedirs(MODEL_DIR, exist_ok=True)

    # Load real data from ETL
    df = load_dataset()
    X = engineer_features(df)
    y = df["default_probability"].values

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    # Candidate models
    candidates = {
        "XGBoost": XGBRegressor(
            n_estimators=200, max_depth=6, learning_rate=0.05,
            random_state=42, verbosity=0,
        ),
        "CatBoost": CatBoostRegressor(
            iterations=200, depth=6, learning_rate=0.05,
            random_seed=42, verbose=0,
        ),
        "RandomForest": RandomForestRegressor(
            n_estimators=200, max_depth=8, random_state=42, n_jobs=-1,
        ),
    }

    results = {}
    best_name = None
    best_score = -np.inf
    best_model = None

    for name, model in candidates.items():
        model.fit(X_train, y_train)
        metrics = evaluate_model(model, X_test, y_test)
        cv = cross_validate(model, X_train, y_train)
        results[name] = {**metrics, **cv}

        if metrics["r2"] > best_score:
            best_score = metrics["r2"]
            best_name = name
            best_model = model

    # Persist best model
    with open(MODEL_PATH, "wb") as f:
        pickle.dump(best_model, f)

    # Persist metadata
    meta = {
        "algorithm": best_name,
        "version": "2.0.0",
        "training_date": datetime.now(timezone.utc).isoformat(),
        "dataset_version": "real_worldbank_uci_v1",
        "data_sources": DATA_SOURCES,
        "n_samples": len(df),
        "n_train": len(X_train),
        "n_test": len(X_test),
        "test_size": 0.2,
        "missing_value_strategy": "Forward-fill within country groups, then backfill, then drop remaining nulls",
        "features": FEATURE_COLUMNS,
        "feature_docs": FEATURE_DOCS,
        "metrics": results[best_name],
        "all_model_results": results,
    }
    with open(META_PATH, "w") as f:
        json.dump(meta, f, indent=2)

    return meta


if __name__ == "__main__":
    import logging
    logging.basicConfig(level=logging.INFO)
    report = train_and_persist()
    logging.info("Best model: %s", report['algorithm'])
    logging.info("Training samples: %s", report['n_samples'])
    logging.info("R²: %s", report['metrics']['r2'])
    logging.info("MAE: %s", report['metrics']['mae'])
    logging.info("RMSE: %s", report['metrics']['rmse'])
    logging.info("CV R²: %s ± %s", report['metrics']['cv_mean_r2'], report['metrics']['cv_std_r2'])
