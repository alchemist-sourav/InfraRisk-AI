# API Reference

Base URL: `http://localhost:8000`

---

## Health & Status

### GET /health
Returns service health status.
```json
{"status": "healthy", "service": "InfraRisk AI"}
```

### GET /model-info
Returns ML model metadata, training metrics, and feature documentation.

---

## Project Analysis

### POST /analyze
Calculates DSCR, credit rating, and stress DSCR.

**Request:**
```json
{
  "project_name": "Coastal Expressway",
  "annual_revenue": 50000000,
  "operating_cost": 20000000,
  "annual_debt_service": 15000000
}
```

**Response:**
```json
{
  "project_name": "Coastal Expressway",
  "dscr": 2.0,
  "credit_rating": "AAA",
  "stress_dscr": 1.07
}
```

---

## Stress Testing

### POST /stress-test
Full scenario stress analysis with persistence.

**Request:**
```json
{
  "project_name": "Test Project",
  "annual_revenue": 50000000,
  "operating_cost": 20000000,
  "annual_debt_service": 15000000,
  "traffic_change": -20,
  "revenue_change": -10,
  "operating_cost_change": 10,
  "interest_rate_change": 5
}
```

**Response:**
```json
{
  "id": 1,
  "project_name": "Test Project",
  "base_dscr": 2.0,
  "stress_dscr": 1.44,
  "base_rating": "AAA",
  "stress_rating": "A",
  "risk_score": 34.6,
  "expected_loss": 173000,
  "traffic_impact": 10000000,
  "recommendation": {
    "assessment": "Moderate Risk - ...",
    "risk_factors": ["Traffic volume change of -20%"],
    "actions": ["Diversify revenue sources..."],
    "summary": "Under the applied stress scenario..."
  },
  "stressed_revenue": 36000000,
  "stressed_cost": 22000000,
  "base_revenue": 50000000,
  "base_cost": 20000000
}
```

---

## AI Risk Prediction

### POST /predict-risk
ML-powered default probability prediction with SHAP explanations.

**Request:**
```json
{
  "revenue": 50000000,
  "operating_cost": 20000000,
  "debt_service": 15000000,
  "traffic_forecast": 25000,
  "gdp_growth": 3.5,
  "inflation": 5.0,
  "lending_rate": 10.0,
  "external_debt_gni": 40.0
}
```

**Response:**
```json
{
  "default_probability": 0.0153,
  "expected_loss": 765000,
  "risk_category": "Low Risk",
  "confidence": 1.0,
  "model_version": "2.0.0",
  "prediction_timestamp": "2026-06-27T16:51:42Z",
  "positive_contributors": [{"feature": "lending_rate", "impact": 0.0021, "value": 10.0}],
  "negative_contributors": [{"feature": "dscr", "impact": -0.0045, "value": 2.0}],
  "explanation": "The primary risk driver is...",
  "recommended_actions": ["Continue monitoring key risk indicators"],
  "feature_importance": [{"feature": "dscr", "impact": 0.0045}, ...]
}
```

---

## Analysis History

### GET /analysis-history
List analyses with filtering, sorting, and pagination.

**Query Parameters:**
| Param | Type | Description |
|-------|------|-------------|
| search | string | Filter by project name |
| rating | string | Filter by credit rating (AAA, AA, A, BBB, BB, B, CCC) |
| scenario | string | Filter by scenario type |
| risk_level | string | low, moderate, elevated, high |
| sort_by | string | timestamp, revenue, base_dscr, risk_score |
| order | string | asc, desc |
| page | int | Page number (default: 1) |
| limit | int | Results per page (default: 20, max: 100) |

### GET /analysis-history/{id}
Get single analysis by ID.

### DELETE /analysis-history/{id}
Delete analysis. Returns `{"message": "Analysis deleted", "id": 1}`.

---

## Portfolio Intelligence

### GET /portfolio-intelligence
Aggregated portfolio metrics from analysis history.

**Response:**
```json
{
  "total_analyses": 42,
  "avg_dscr": 1.65,
  "avg_risk_score": 38.2,
  "total_revenue": 850000000,
  "highest_risk": {"project": "Industrial Park", "risk_score": 82},
  "lowest_risk": {"project": "Coastal Expressway", "risk_score": 4},
  "health_score": 61.8
}
```

---

## Comparison

### GET /analysis-compare?ids=1,2,3
Compare multiple analyses side-by-side.

---

## Trend Analytics

### GET /analytics/trends
Historical trend data for charts.

**Response:** DSCR over time, risk over time, revenue trend, scenario frequency, rating distribution, expected loss distribution.

---

## Forecasting

### GET /forecast
30-day traffic forecast from Prophet model.

### GET /revenue
Revenue projections based on traffic forecast.
