"""
Explainability module using SHAP for feature importance explanations.
"""
import numpy as np
import shap

from .predict import _load_model
from .feature_engineering import prepare_single_input
from .data_loader import FEATURE_COLUMNS


def explain_prediction(input_data: dict) -> dict:
    """Generate SHAP-based explanation for a single prediction."""
    model = _load_model()
    X = prepare_single_input(input_data)

    explainer = shap.TreeExplainer(model)
    shap_values = explainer.shap_values(X)
    values = shap_values[0]  # single row

    # Pair features with SHAP values
    feature_impacts = sorted(
        zip(FEATURE_COLUMNS, values.tolist(), X.iloc[0].tolist()),
        key=lambda x: abs(x[1]),
        reverse=True,
    )

    positive = [{"feature": f, "impact": round(v, 4), "value": round(val, 4)} for f, v, val in feature_impacts if v > 0]
    negative = [{"feature": f, "impact": round(v, 4), "value": round(val, 4)} for f, v, val in feature_impacts if v < 0]

    # Generate recommendations based on top risk drivers
    actions = []
    for f, v, val in feature_impacts[:3]:
        if f == "dscr" and v > 0:
            actions.append("Improve DSCR by increasing revenue or reducing operating costs")
        elif f == "inflation" and v > 0:
            actions.append("Hedge against inflation through indexed contracts")
        elif f == "lending_rate" and v > 0:
            actions.append("Consider refinancing to lock in lower interest rates")
        elif f == "external_debt_gni" and v > 0:
            actions.append("Reduce external debt exposure relative to national income")
        elif f == "traffic_forecast" and v > 0:
            actions.append("Diversify revenue beyond traffic-dependent sources")
        elif f == "stress_dscr" and v > 0:
            actions.append("Strengthen stress resilience through reserves or guarantees")
        elif f == "revenue" and v > 0:
            actions.append("Explore revenue enhancement strategies")
        elif f == "debt_service" and v > 0:
            actions.append("Restructure debt to reduce annual service obligations")

    if not actions:
        actions.append("Continue monitoring key risk indicators")

    # Overall explanation
    top_driver = feature_impacts[0]
    explanation = (
        f"The primary risk driver is '{top_driver[0]}' (value: {top_driver[2]:.2f}, "
        f"SHAP impact: {top_driver[1]:+.4f}). "
        f"{'High' if top_driver[1] > 0 else 'Low'} values of this feature "
        f"{'increase' if top_driver[1] > 0 else 'decrease'} predicted default probability."
    )

    return {
        "positive_contributors": positive[:5],
        "negative_contributors": negative[:5],
        "explanation": explanation,
        "recommended_actions": actions,
        "feature_importance": [{"feature": f, "impact": round(abs(v), 4)} for f, v, _ in feature_impacts],
    }
