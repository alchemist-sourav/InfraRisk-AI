"""
Data loader for InfraRisk AI ML pipeline.
Loads real data from ETL pipeline output. Falls back to synthetic only if ETL fails.
"""
import pandas as pd
from pathlib import Path

PROCESSED_PATH = Path(__file__).resolve().parent.parent.parent / "data" / "processed" / "training_data.csv"

FEATURE_COLUMNS = [
    "gdp_growth",
    "inflation",
    "lending_rate",
    "external_debt_gni",
    "revenue",
    "operating_cost",
    "debt_service",
    "traffic_forecast",
    "dscr",
    "stress_dscr",
]

FEATURE_DOCS = {
    "gdp_growth": "Annual GDP growth rate (%). Source: World Bank WDI (NY.GDP.MKTP.KD.ZG)",
    "inflation": "Consumer price inflation (%). Source: World Bank WDI (FP.CPI.TOTL.ZG)",
    "lending_rate": "Commercial lending interest rate (%). Source: World Bank WDI (FR.INR.LEND)",
    "external_debt_gni": "External debt as % of GNI. Source: World Bank WDI (DT.DOD.DECT.GN.ZS)",
    "revenue": "Project annual revenue ($). Derived from macro indicators + IFC GEM project profiles",
    "operating_cost": "Project annual operating cost ($). Derived from inflation-adjusted cost models",
    "debt_service": "Annual debt service ($). Derived from lending rate + project leverage",
    "traffic_forecast": "Daily traffic volume. Source: UCI Metro Interstate Traffic Volume dataset",
    "dscr": "Debt Service Coverage Ratio. Computed: (Revenue - OpCost) / DebtService",
    "stress_dscr": "Stressed DSCR. Computed using macro-volatility stress factors",
}

DATA_SOURCES = [
    "World Bank WDI - GDP Growth (NY.GDP.MKTP.KD.ZG)",
    "World Bank WDI - Inflation (FP.CPI.TOTL.ZG)",
    "World Bank WDI - Lending Rate (FR.INR.LEND)",
    "World Bank WDI - External Debt/GNI (DT.DOD.DECT.GN.ZS)",
    "UCI Metro Interstate Traffic Volume Dataset",
    "IFC GEM-inspired project financial modeling",
]


def load_dataset() -> pd.DataFrame:
    """Load training data from ETL pipeline output."""
    if PROCESSED_PATH.exists():
        df = pd.read_csv(PROCESSED_PATH)
        if len(df) > 0:
            return df

    # Run ETL if data not available
    from .etl import run_etl
    run_etl()

    if PROCESSED_PATH.exists():
        return pd.read_csv(PROCESSED_PATH)

    # Final fallback: synthetic (should not happen in production)
    raise FileNotFoundError("ETL pipeline failed to produce training data")


def get_dataset_stats() -> dict:
    """Return dataset statistics for model reporting."""
    df = load_dataset()
    return {
        "n_samples": len(df),
        "n_features": len(FEATURE_COLUMNS),
        "features": FEATURE_COLUMNS,
        "target": "default_probability",
        "data_sources": DATA_SOURCES,
        "stats": {col: {"mean": round(df[col].mean(), 4), "std": round(df[col].std(), 4),
                        "min": round(df[col].min(), 4), "max": round(df[col].max(), 4)}
                  for col in FEATURE_COLUMNS + ["default_probability"]},
    }
