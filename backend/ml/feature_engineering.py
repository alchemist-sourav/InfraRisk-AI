"""
Feature engineering for risk prediction model.
Transforms raw inputs into model-ready features.
"""
import numpy as np
import pandas as pd
from .data_loader import FEATURE_COLUMNS


def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    """Apply feature engineering. Input must contain raw columns; outputs model-ready features."""
    out = df.copy()

    # Ensure DSCR is computed if not present
    if "dscr" not in out.columns and "revenue" in out.columns:
        cfads = out["revenue"] - out["operating_cost"]
        out["dscr"] = cfads / out["debt_service"].replace(0, np.nan)
        out["dscr"] = out["dscr"].fillna(0)

    if "stress_dscr" not in out.columns:
        out["stress_dscr"] = out.get("dscr", 0) * 0.8

    return out[FEATURE_COLUMNS]


def prepare_single_input(data: dict) -> pd.DataFrame:
    """Prepare a single prediction input dict into a DataFrame with engineered features."""
    df = pd.DataFrame([data])

    if "dscr" not in df.columns:
        rev = df.get("revenue", pd.Series([0]))[0]
        opc = df.get("operating_cost", pd.Series([0]))[0]
        ds = df.get("debt_service", pd.Series([1]))[0]
        df["dscr"] = (rev - opc) / ds if ds != 0 else 0

    if "stress_dscr" not in df.columns:
        df["stress_dscr"] = df["dscr"] * 0.8

    # Fill missing macro features with median values
    defaults = {
        "gdp_growth": 3.5,
        "inflation": 5.0,
        "lending_rate": 10.0,
        "external_debt_gni": 40.0,
        "traffic_forecast": 20000,
    }
    for col, val in defaults.items():
        if col not in df.columns:
            df[col] = val

    return df[FEATURE_COLUMNS]
