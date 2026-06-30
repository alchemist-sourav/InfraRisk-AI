import json
import logging
import os
import sys
import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy import desc

from database import SessionLocal, engine
from models_db import Base, AnalysisHistory
from schemas.project import ProjectInput
from schemas.response import AnalysisResponse
from services.finance import calculate_dscr
from services.forecasting import forecast_traffic
from services.revenue import forecast_revenue
from services.risk import credit_rating
from services.stress import stress_test

# ML imports
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ml.predict import predict_risk
from ml.explain import explain_prediction

# Logging setup
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("infrarisk")

Base.metadata.create_all(bind=engine)

app = FastAPI(title="InfraRisk AI", version="2.0.0")

ALLOWED_ORIGINS = os.environ.get("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def log_requests(request: Request, call_next):
    request_id = str(uuid.uuid4())[:8]
    logger.info("%s %s %s", request_id, request.method, request.url.path)
    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    return response


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error("Unhandled error on %s: %s", request.url.path, exc)
    return JSONResponse(status_code=500, content={"error": "Internal server error", "detail": str(exc)})


# --- Models ---

class StressTestInput(BaseModel):
    project_name: str
    annual_revenue: float
    operating_cost: float
    annual_debt_service: float
    traffic_change: float = 0.0
    revenue_change: float = 0.0
    operating_cost_change: float = 0.0
    interest_rate_change: float = 0.0


# --- Existing Endpoints ---

@app.get("/")
def home():
    return {"message": "InfraRisk AI Running"}


@app.get("/health")
def health():
    return {"status": "healthy", "service": "InfraRisk AI"}


@app.post("/analyze", response_model=AnalysisResponse)
def analyze(project: ProjectInput):
    try:
        dscr = calculate_dscr(project.annual_revenue, project.operating_cost, project.annual_debt_service)
        rating = credit_rating(dscr)
        stressed = stress_test(project.annual_revenue, project.operating_cost, project.annual_debt_service)
        return AnalysisResponse(
            project_name=project.project_name,
            dscr=round(dscr, 2),
            credit_rating=rating,
            stress_dscr=round(stressed, 2),
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/revenue")
def revenue():
    try:
        forecast = forecast_traffic(30)
        return {"revenue_forecast": forecast_revenue(forecast)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/forecast")
def forecast():
    """Return 30-day traffic forecast from the trained Prophet model."""
    try:
        data = forecast_traffic(30)
        logger.info("GET /forecast returning %d data points", len(data))
        return {"forecast": data}
    except FileNotFoundError as e:
        logger.error("GET /forecast — model not found: %s", e)
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        logger.error("GET /forecast failed: %s", e)
        raise HTTPException(status_code=500, detail=f"Forecast generation failed: {e}")


@app.get("/portfolio")
def portfolio():
    return {
        "portfolio": [
            {"id": "r1", "project": "Coastal Expressway", "revenue": 48200000, "dscr": 1.92, "rating": "A", "risk": 24, "status": "Healthy"}
        ]
    }


@app.post("/projects")
def add_project(project: ProjectInput):
    return {"message": f"Project {project.project_name} added successfully."}


# --- Stress Test (with persistence) ---

def _determine_scenario(data: StressTestInput) -> str:
    if abs(data.traffic_change) >= 30:
        return "Traffic Shock"
    if abs(data.interest_rate_change) >= 20:
        return "Interest Shock"
    if abs(data.operating_cost_change) >= 25:
        return "Inflation Shock"
    if abs(data.traffic_change) >= 20 and abs(data.revenue_change) >= 15:
        return "Combined Crisis"
    if abs(data.traffic_change) >= 10 or abs(data.revenue_change) >= 10:
        return "Moderate Stress"
    if abs(data.traffic_change) >= 3 or abs(data.revenue_change) >= 3:
        return "Mild Stress"
    if data.traffic_change == 0 and data.revenue_change == 0 and data.operating_cost_change == 0 and data.interest_rate_change == 0:
        return "Base Case"
    return "Custom"


@app.post("/stress-test")
def run_stress_test(data: StressTestInput):
    if data.annual_debt_service == 0:
        raise HTTPException(status_code=400, detail="Annual debt service cannot be zero")

    base_cfads = data.annual_revenue - data.operating_cost
    base_dscr = round(base_cfads / data.annual_debt_service, 4)
    base_rating = credit_rating(base_dscr)

    stressed_revenue = data.annual_revenue * (1 + data.revenue_change / 100) * (1 + data.traffic_change / 100)
    stressed_cost = data.operating_cost * (1 + data.operating_cost_change / 100)
    stressed_debt = data.annual_debt_service * (1 + data.interest_rate_change / 100)

    stressed_cfads = stressed_revenue - stressed_cost
    stress_dscr = round(stressed_cfads / stressed_debt, 4) if stressed_debt != 0 else 0.0
    stress_rating_val = credit_rating(stress_dscr)

    dscr_change = base_dscr - stress_dscr
    risk_score = min(100, max(0, round(dscr_change * 40 + abs(data.traffic_change) * 0.5 + abs(data.revenue_change) * 0.3, 1)))
    expected_loss = round(risk_score * data.annual_revenue / 10000, 0)
    traffic_impact = round(data.annual_revenue * abs(data.traffic_change) / 100, 0)

    risk_factors: List[str] = []
    actions: List[str] = []
    if abs(data.traffic_change) > 10:
        risk_factors.append(f"Traffic volume change of {data.traffic_change}%")
        actions.append("Diversify revenue sources to reduce traffic dependency")
    if abs(data.revenue_change) > 10:
        risk_factors.append(f"Revenue change of {data.revenue_change}%")
        actions.append("Implement revenue protection mechanisms")
    if abs(data.operating_cost_change) > 10:
        risk_factors.append(f"Operating cost change of {data.operating_cost_change}%")
        actions.append("Review cost optimization strategies")
    if abs(data.interest_rate_change) > 5:
        risk_factors.append(f"Interest rate change of {data.interest_rate_change}%")
        actions.append("Consider interest rate hedging instruments")
    if not risk_factors:
        risk_factors.append("Minimal stress factors identified")
        actions.append("Continue monitoring key performance indicators")

    if risk_score < 25:
        assessment = "Low Risk - Project demonstrates strong resilience under stress conditions"
    elif risk_score < 50:
        assessment = "Moderate Risk - Project shows acceptable performance with some vulnerability"
    elif risk_score < 75:
        assessment = "Elevated Risk - Project requires attention to maintain financial stability"
    else:
        assessment = "High Risk - Immediate action required to address financial vulnerabilities"

    recommendation = {
        "assessment": assessment,
        "risk_factors": risk_factors,
        "actions": actions,
        "summary": f"Under the applied stress scenario, DSCR moves from {base_dscr:.2f} to {stress_dscr:.2f} ({stress_rating_val} rating). Risk score: {risk_score}/100.",
    }

    # Persist to database
    scenario = _determine_scenario(data)
    db = SessionLocal()
    try:
        record = AnalysisHistory(
            project_name=data.project_name,
            revenue=data.annual_revenue,
            operating_cost=data.operating_cost,
            debt_service=data.annual_debt_service,
            base_dscr=base_dscr,
            stress_dscr=stress_dscr,
            credit_rating=base_rating,
            stress_rating=stress_rating_val,
            risk_score=risk_score,
            expected_loss=expected_loss,
            scenario=scenario,
            recommendation=json.dumps(recommendation),
        )
        db.add(record)
        db.commit()
        db.refresh(record)
    finally:
        db.close()

    return {
        "id": record.id,
        "project_name": data.project_name,
        "base_dscr": base_dscr,
        "stress_dscr": stress_dscr,
        "base_rating": base_rating,
        "stress_rating": stress_rating_val,
        "risk_score": risk_score,
        "expected_loss": expected_loss,
        "traffic_impact": traffic_impact,
        "recommendation": recommendation,
        "stressed_revenue": round(stressed_revenue, 0),
        "stressed_cost": round(stressed_cost, 0),
        "base_revenue": data.annual_revenue,
        "base_cost": data.operating_cost,
    }


# --- Analysis History CRUD ---

@app.get("/analysis-history")
def get_analysis_history(
    search: Optional[str] = None,
    rating: Optional[str] = None,
    scenario: Optional[str] = None,
    risk_level: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    sort_by: str = Query("timestamp", pattern="^(timestamp|revenue|base_dscr|risk_score|project_name)$"),
    order: str = Query("desc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
):
    db = SessionLocal()
    try:
        q = db.query(AnalysisHistory)

        if search:
            q = q.filter(AnalysisHistory.project_name.ilike(f"%{search}%"))
        if rating:
            q = q.filter(AnalysisHistory.credit_rating == rating)
        if scenario:
            q = q.filter(AnalysisHistory.scenario == scenario)
        if risk_level:
            if risk_level == "low":
                q = q.filter(AnalysisHistory.risk_score < 25)
            elif risk_level == "moderate":
                q = q.filter(AnalysisHistory.risk_score >= 25, AnalysisHistory.risk_score < 50)
            elif risk_level == "elevated":
                q = q.filter(AnalysisHistory.risk_score >= 50, AnalysisHistory.risk_score < 75)
            elif risk_level == "high":
                q = q.filter(AnalysisHistory.risk_score >= 75)
        if date_from:
            q = q.filter(AnalysisHistory.timestamp >= datetime.fromisoformat(date_from))
        if date_to:
            q = q.filter(AnalysisHistory.timestamp <= datetime.fromisoformat(date_to))

        total = q.count()
        col = getattr(AnalysisHistory, sort_by)
        q = q.order_by(desc(col) if order == "desc" else col)
        items = q.offset((page - 1) * limit).limit(limit).all()

        return {
            "items": [_serialize_history(item) for item in items],
            "total": total,
            "page": page,
            "limit": limit,
            "pages": (total + limit - 1) // limit,
        }
    finally:
        db.close()


@app.get("/analysis-history/{analysis_id}")
def get_analysis_by_id(analysis_id: int):
    db = SessionLocal()
    try:
        item = db.query(AnalysisHistory).filter(AnalysisHistory.id == analysis_id).first()
        if not item:
            raise HTTPException(status_code=404, detail="Analysis not found")
        return _serialize_history(item)
    finally:
        db.close()


@app.delete("/analysis-history/{analysis_id}")
def delete_analysis(analysis_id: int):
    db = SessionLocal()
    try:
        item = db.query(AnalysisHistory).filter(AnalysisHistory.id == analysis_id).first()
        if not item:
            raise HTTPException(status_code=404, detail="Analysis not found")
        db.delete(item)
        db.commit()
        return {"message": "Analysis deleted", "id": analysis_id}
    finally:
        db.close()


# --- Portfolio Intelligence ---

@app.get("/portfolio-intelligence")
def portfolio_intelligence():
    db = SessionLocal()
    try:
        items = db.query(AnalysisHistory).all()
        if not items:
            return {
                "total_analyses": 0,
                "avg_dscr": 0,
                "avg_risk_score": 0,
                "total_revenue": 0,
                "highest_risk": None,
                "lowest_risk": None,
                "health_score": 0,
            }

        revenues = [i.revenue for i in items]
        dscrs = [i.base_dscr for i in items]
        risks = [i.risk_score for i in items]

        highest_risk = max(items, key=lambda x: x.risk_score)
        lowest_risk = min(items, key=lambda x: x.risk_score)

        health_score = round(100 - (sum(risks) / len(risks)), 1)

        return {
            "total_analyses": len(items),
            "avg_dscr": round(sum(dscrs) / len(dscrs), 2),
            "avg_risk_score": round(sum(risks) / len(risks), 1),
            "total_revenue": sum(revenues),
            "highest_risk": {"project": highest_risk.project_name, "risk_score": highest_risk.risk_score},
            "lowest_risk": {"project": lowest_risk.project_name, "risk_score": lowest_risk.risk_score},
            "health_score": max(0, health_score),
        }
    finally:
        db.close()


# --- Comparison ---

@app.get("/analysis-compare")
def compare_analyses(ids: str = Query(..., description="Comma-separated analysis IDs")):
    id_list = [int(x.strip()) for x in ids.split(",") if x.strip()]
    if len(id_list) < 2:
        raise HTTPException(status_code=400, detail="At least 2 IDs required")

    db = SessionLocal()
    try:
        items = db.query(AnalysisHistory).filter(AnalysisHistory.id.in_(id_list)).all()
        if len(items) < 2:
            raise HTTPException(status_code=404, detail="Some analyses not found")
        return {"analyses": [_serialize_history(i) for i in items]}
    finally:
        db.close()


# --- Trend Analytics ---

@app.get("/analytics/trends")
def trend_analytics():
    db = SessionLocal()
    try:
        items = db.query(AnalysisHistory).order_by(AnalysisHistory.timestamp).all()

        dscr_over_time = [{"date": i.timestamp.isoformat(), "value": i.base_dscr} for i in items]
        risk_over_time = [{"date": i.timestamp.isoformat(), "value": i.risk_score} for i in items]
        revenue_trend = [{"date": i.timestamp.isoformat(), "value": i.revenue} for i in items]

        scenario_freq: dict = {}
        rating_dist: dict = {}
        loss_dist: list = []

        for i in items:
            scenario_freq[i.scenario] = scenario_freq.get(i.scenario, 0) + 1
            rating_dist[i.credit_rating] = rating_dist.get(i.credit_rating, 0) + 1
            loss_dist.append({"project": i.project_name, "value": i.expected_loss})

        return {
            "dscr_over_time": dscr_over_time,
            "risk_over_time": risk_over_time,
            "revenue_trend": revenue_trend,
            "scenario_frequency": [{"name": k, "count": v} for k, v in scenario_freq.items()],
            "rating_distribution": [{"rating": k, "count": v} for k, v in rating_dist.items()],
            "expected_loss_distribution": loss_dist,
        }
    finally:
        db.close()


# --- Helpers ---

def _serialize_history(item: AnalysisHistory) -> dict:
    rec = item.recommendation
    try:
        rec = json.loads(rec) if isinstance(rec, str) else rec
    except (json.JSONDecodeError, TypeError):
        rec = {"assessment": str(rec), "risk_factors": [], "actions": [], "summary": ""}

    return {
        "id": item.id,
        "project_name": item.project_name,
        "revenue": item.revenue,
        "operating_cost": item.operating_cost,
        "debt_service": item.debt_service,
        "base_dscr": item.base_dscr,
        "stress_dscr": item.stress_dscr,
        "credit_rating": item.credit_rating,
        "stress_rating": item.stress_rating,
        "risk_score": item.risk_score,
        "expected_loss": item.expected_loss,
        "scenario": item.scenario,
        "recommendation": rec,
        "timestamp": item.timestamp.isoformat() if item.timestamp else None,
    }



# --- ML Risk Intelligence ---

class PredictRiskInput(BaseModel):
    revenue: float
    operating_cost: float
    debt_service: float
    traffic_forecast: float = 20000
    gdp_growth: float = 3.5
    inflation: float = 5.0
    lending_rate: float = 10.0
    external_debt_gni: float = 40.0


@app.post("/predict-risk")
def predict_risk_endpoint(data: PredictRiskInput):
    input_dict = data.model_dump()
    prediction = predict_risk(input_dict)
    explanation = explain_prediction(input_dict)
    logger.info("Risk prediction: %s -> %s", data.revenue, prediction.get("risk_category"))
    return {**prediction, **explanation}


@app.get("/model-info")
def model_info():
    meta_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "models", "risk_model_meta.json")
    if not os.path.exists(meta_path):
        raise HTTPException(status_code=404, detail="Model not trained yet")
    with open(meta_path) as f:
        return json.load(f)
