import logging
from pathlib import Path

import joblib

logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent.parent.parent
MODEL_PATH = BASE_DIR / "models" / "traffic_forecast_model.pkl"


def _load_model():
    """Load the Prophet model from disk. Raises if model is unavailable."""
    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Traffic forecast model not found at {MODEL_PATH}. "
            "Run 'python -m ml.train_prophet' to train the model."
        )
    model = joblib.load(MODEL_PATH)
    logger.info("Loaded traffic forecast model from %s", MODEL_PATH)
    return model


def forecast_traffic(days: int = 30) -> list[dict]:
    """Generate real traffic forecast using the trained Prophet model.

    Returns a list of dicts with 'ds' (date string YYYY-MM-DD) and 'yhat' (float).
    Raises exceptions with clear messages if anything fails.
    """
    model = _load_model()

    future = model.make_future_dataframe(periods=days, freq="D")
    forecast = model.predict(future)

    # Take only the forecasted future period
    future_forecast = forecast.iloc[-days:].copy()
    future_forecast["ds"] = future_forecast["ds"].dt.strftime("%Y-%m-%d")

    # Validate no NaN values
    if future_forecast["yhat"].isna().any():
        nan_count = int(future_forecast["yhat"].isna().sum())
        raise ValueError(
            f"Prophet model produced {nan_count} NaN predictions out of {days} days. "
            "Model may need retraining."
        )

    result = future_forecast[["ds", "yhat"]].to_dict(orient="records")

    # Round yhat to 2 decimal places for clean JSON
    for item in result:
        item["yhat"] = round(item["yhat"], 2)

    logger.info(
        "Prophet forecast generated: %d points, date range %s to %s",
        len(result),
        result[0]["ds"],
        result[-1]["ds"],
    )

    return result
