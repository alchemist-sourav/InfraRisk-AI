"""Model evaluation metrics."""
import numpy as np
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import cross_val_score


def evaluate_model(model, X, y) -> dict:
    """Compute regression metrics."""
    preds = model.predict(X)
    return {
        "mae": round(float(mean_absolute_error(y, preds)), 6),
        "rmse": round(float(np.sqrt(mean_squared_error(y, preds))), 6),
        "r2": round(float(r2_score(y, preds)), 4),
    }


def cross_validate(model, X, y, cv: int = 5) -> dict:
    """Run cross-validation and return summary."""
    scores = cross_val_score(model, X, y, cv=cv, scoring="r2")
    return {
        "cv_mean_r2": round(float(scores.mean()), 4),
        "cv_std_r2": round(float(scores.std()), 4),
        "cv_scores": [round(float(s), 4) for s in scores],
    }
