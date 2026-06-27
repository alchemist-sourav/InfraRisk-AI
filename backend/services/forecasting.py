import logging
from pathlib import Path
import joblib

logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent.parent.parent
MODEL_PATH = BASE_DIR / "models" / "traffic_forecast_model.pkl"

try:
    model = joblib.load(MODEL_PATH)
    logger.info("Loaded traffic forecast model from %s", MODEL_PATH)
except Exception as e:
    logger.warning("Could not load traffic model from %s: %s", MODEL_PATH, e)
    model = None


def forecast_traffic(days=30):
    if model is None:
        return []
    future = model.make_future_dataframe(periods=days, freq="D")
    forecast = model.predict(future)
    future_forecast = forecast.iloc[-days:].copy()
    future_forecast["ds"] = future_forecast["ds"].dt.strftime("%Y-%m-%d")
    return future_forecast[["ds", "yhat"]].to_dict(orient="records")
