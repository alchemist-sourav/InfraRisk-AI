# Data Pipeline Documentation 🔄

> ETL pipeline architecture, data flow, and execution guide for InfraRisk AI

---

## Table of Contents

1. [Overview](#overview)
2. [Architecture Diagram](#architecture-diagram)
3. [Data Sources](#data-sources)
4. [Extraction Phase](#extraction-phase)
5. [Transformation Phase](#transformation-phase)
6. [Loading Phase](#loading-phase)
7. [Data Quality Checks](#data-quality-checks)
8. [Pipeline Execution](#pipeline-execution)
9. [File Locations](#file-locations)
10. [Monitoring & Logging](#monitoring--logging)
11. [Prediction Pipeline](#prediction-pipeline)
12. [Traffic Forecasting Pipeline](#traffic-forecasting-pipeline)

---

## Overview

The InfraRisk AI data pipeline is a multi-stage ETL process that extracts macroeconomic indicators and real-world traffic data, transforms them into infrastructure project features, and produces a training dataset for ML-based default probability prediction.

**Pipeline Summary:**

| Attribute | Value |
|-----------|-------|
| Output Records | 720 |
| Output Columns | 11 |
| Countries Covered | 30 emerging markets |
| Time Range | 2000–2023 |
| Primary Model | CatBoost |
| Forecasting Model | Prophet |
| Execution Command | `python -m ml.etl` |

---

## Architecture Diagram

### Training Pipeline

```mermaid
flowchart TD
    A[World Bank WDI API] --> B[Raw Data Extraction]
    C[UCI Metro Traffic] --> B
    B --> D[Data Cleaning]
    D --> E[Feature Merging]
    E --> F[Feature Engineering]
    F --> G[Training Dataset]
    G --> H[Model Training]
    H --> I[CatBoost Model]
    I --> J[Prediction API]
    J --> K[SHAP Explanation]
```

### Detailed ETL Flow

```mermaid
flowchart LR
    subgraph Extract
        WB[World Bank WDI API<br/>4 indicators × 30 countries]
        UCI[UCI Metro Traffic<br/>Hourly → Daily Aggregation]
    end

    subgraph Transform
        CL[Data Cleaning<br/>Forward-fill, Backfill]
        MG[Outer Join Merge<br/>Country + Year]
        FE[Feature Engineering<br/>Revenue, OpCost, Debt Service]
        DSCR[DSCR Computation]
        STRESS[Stress DSCR]
        TF[Traffic Sampling]
        DP[Default Probability<br/>Calibrated Logistic]
    end

    subgraph Load
        CSV[training_data.csv<br/>720 records, 11 columns]
        MDL[Trained Models<br/>models/]
    end

    WB --> CL
    UCI --> TF
    CL --> MG
    MG --> FE
    FE --> DSCR
    DSCR --> STRESS
    STRESS --> TF
    TF --> DP
    DP --> CSV
    CSV --> MDL
```

---

## Data Sources

| Source | Type | Indicators / Content | Records | Frequency | URL |
|--------|------|---------------------|---------|-----------|-----|
| World Bank WDI API | REST API | GDP Growth, Inflation, Lending Rate, External Debt | ~2,880 raw | Annual | `api.worldbank.org/v2/` |
| UCI Metro Interstate Traffic | CSV Dataset | Hourly traffic volume, weather, holidays | ~48,204 raw | Hourly | UCI ML Repository |

### World Bank Indicators

| Indicator Code | Name | Unit | Description |
|---------------|------|------|-------------|
| `NY.GDP.MKTP.KD.ZG` | GDP Growth | % annual | Real GDP growth rate |
| `FP.CPI.TOTL.ZG` | Inflation | % annual | Consumer price inflation |
| `FR.INR.LEND` | Lending Rate | % | Commercial bank lending interest rate |
| `DT.DOD.DECT.GN.ZS` | External Debt | % of GNI | Total external debt stock |

### Coverage Countries (30 Emerging Markets)

Includes: Brazil, India, China, Mexico, Indonesia, Turkey, South Africa, Thailand, Colombia, Philippines, Malaysia, Peru, Chile, Egypt, Pakistan, Nigeria, Bangladesh, Vietnam, Argentina, Kenya, Morocco, Ghana, Sri Lanka, Tunisia, Jordan, Costa Rica, Uruguay, Panama, Dominican Republic, Guatemala.

---

## Extraction Phase

### World Bank WDI Extraction

**API Endpoint:**
```
https://api.worldbank.org/v2/country/{country_code}/indicator/{indicator}?date=2000:2023&format=json&per_page=500
```

**Parameters:**

| Parameter | Value | Description |
|-----------|-------|-------------|
| `country` | ISO 3166-1 alpha-3 codes | 30 emerging market countries |
| `indicator` | 4 WDI codes | Macro indicators |
| `date` | `2000:2023` | 24-year time range |
| `format` | `json` | Response format |
| `per_page` | `500` | Max results per page |

**Error Handling:**

| Scenario | Strategy |
|----------|----------|
| API timeout | Retry with exponential backoff (3 attempts) |
| Rate limiting (429) | Wait and retry after delay |
| Missing indicator data | Log warning, continue with available data |
| Network failure | Fallback to cached data if available |
| Malformed response | Skip record, log error with country/indicator |

**Fallback Strategy:**
- If API is unreachable, check for previously cached raw data in `data/raw/`
- If no cache exists, raise an error with descriptive message

### UCI Metro Traffic Extraction

**Process:**
1. Download dataset from UCI ML Repository
2. Parse CSV with datetime index
3. Aggregate hourly records to daily averages

```mermaid
flowchart LR
    RAW[Hourly Records<br/>~48,204 rows] --> AGG[Daily Aggregation<br/>mean traffic volume]
    AGG --> DAILY[Daily Traffic<br/>~1,368 days]
```

**Aggregation Logic:**
- Group by date (truncate hourly timestamp)
- Compute mean traffic volume per day
- Retain weather mode and holiday flag per day

---

## Transformation Phase

### Step 1: Data Cleaning

**Rules applied within country groups:**

| Operation | Scope | Description |
|-----------|-------|-------------|
| Forward-fill | Per country group | Fill NaN with most recent prior value |
| Backfill | Per country group | Fill remaining leading NaN with next valid value |
| Drop nulls | Global | Remove any rows still containing NaN after fill operations |

```mermaid
flowchart LR
    RAW[Raw Data<br/>with gaps] --> FF[Forward Fill<br/>within country]
    FF --> BF[Backfill<br/>within country]
    BF --> DROP[Drop Remaining<br/>NaN rows]
    DROP --> CLEAN[Clean Dataset]
```

### Step 2: Feature Merging

**Strategy:** Outer join all World Bank indicators on composite key `(country, year)`

```sql
-- Conceptual merge logic
SELECT *
FROM gdp_growth g
FULL OUTER JOIN inflation i ON g.country = i.country AND g.year = i.year
FULL OUTER JOIN lending_rate l ON g.country = l.country AND g.year = l.year
FULL OUTER JOIN external_debt d ON g.country = d.country AND g.year = d.year
```

**Result:** Single wide DataFrame with columns: `country`, `year`, `gdp_growth`, `inflation`, `lending_rate`, `external_debt`

### Step 3: Feature Engineering

**Project Financial Generation:**

Revenue, operating costs, and debt service are synthetically generated with correlations to macro indicators:

| Feature | Formula | Correlation |
|---------|---------|-------------|
| `revenue` | Base × (1 + GDP_factor + noise) | Positive with GDP growth |
| `operating_cost` | Revenue × cost_ratio × (1 + inflation_factor) | Positive with inflation |
| `debt_service` | Principal × (lending_rate / 100 + spread) | Positive with lending rate |

### Step 4: DSCR Computation

**Debt Service Coverage Ratio:**

```
DSCR = (Revenue - Operating_Cost) / Debt_Service
```

Where:
- **CFADS** (Cash Flow Available for Debt Service) = Revenue − Operating Cost
- Values typically range from 0.5× to 3.0×
- DSCR < 1.0× indicates insufficient cash flow to cover debt obligations

### Step 5: Stress DSCR Computation

**Stress factors derived from macro-volatility:**

```
stress_factor = 1 - (inflation_volatility × weight_i + rate_volatility × weight_r)
stress_dscr = DSCR × stress_factor
```

| Volatility Input | Weight | Source |
|-----------------|--------|--------|
| Inflation volatility | 0.3 | Std dev of inflation within country |
| Lending rate volatility | 0.2 | Std dev of lending rate within country |
| GDP volatility | 0.2 | Std dev of GDP growth within country |
| External debt level | 0.3 | Normalized debt-to-GNI ratio |

### Step 6: Traffic Sampling

- Sample daily traffic values from the aggregated UCI Metro Traffic dataset
- Assign one daily traffic value per record (720 records)
- Traffic represents infrastructure utilization proxy

### Step 7: Default Probability (Target Variable)

**Calibrated logistic function:**

```
z = β₀ + β₁×(1/DSCR) + β₂×leverage + β₃×macro_risk
default_probability = 1 / (1 + exp(-z))
```

| Parameter | Role | Effect |
|-----------|------|--------|
| `1/DSCR` | Coverage risk | Lower DSCR → higher default probability |
| `leverage` | Debt burden | Higher external debt → higher risk |
| `macro_risk` | Economic stress | Combined inflation + rate risk |

Output range: [0.0, 1.0] — continuous probability of default

---

## Loading Phase

### Output Format

| Attribute | Value |
|-----------|-------|
| Format | CSV (UTF-8) |
| Records | 720 |
| Columns | 11 |
| File | `data/training_data.csv` |

### Output Schema

| Column | Type | Description | Range |
|--------|------|-------------|-------|
| `country` | string | Country name | 30 countries |
| `year` | int | Observation year | 2000–2023 |
| `gdp_growth` | float | GDP growth rate (%) | -15 to +15 |
| `inflation` | float | CPI inflation (%) | -5 to +50 |
| `lending_rate` | float | Bank lending rate (%) | 2 to +40 |
| `external_debt` | float | External debt (% GNI) | 10 to +200 |
| `revenue` | float | Project revenue (M USD) | 50 to 500 |
| `operating_cost` | float | Operating cost (M USD) | 20 to 350 |
| `debt_service` | float | Debt service (M USD) | 10 to 150 |
| `traffic_volume` | float | Daily traffic volume | 1,000 to 8,000 |
| `default_probability` | float | Target variable | 0.0 to 1.0 |

### Storage Locations

| Artifact | Path | Purpose |
|----------|------|---------|
| Training data | `data/training_data.csv` | ML model training input |
| CatBoost model | `models/catboost_model.cbm` | Trained classifier |
| XGBoost model | `models/xgboost_model.json` | Alternative model |
| Feature names | `models/feature_names.json` | Feature ordering |
| Model metadata | `models/model_metadata.json` | Training metrics |
| Traffic model | `models/prophet_traffic.json` | Forecast model |

---

## Data Quality Checks

### Validation Rules

| Check | Stage | Action on Failure |
|-------|-------|-------------------|
| API response non-empty | Extraction | Retry / fallback |
| No duplicate (country, year) pairs | Post-merge | Deduplicate, keep latest |
| DSCR > 0 | Feature engineering | Cap at minimum 0.01 |
| Revenue > Operating Cost feasibility | Feature engineering | Adjust with floor |
| Default probability ∈ [0, 1] | Target computation | Clip to valid range |
| No NaN in final output | Pre-save | Assert, raise if violated |
| Column count = 11 | Pre-save | Assert schema compliance |
| Record count ≥ 700 | Pre-save | Warn if below threshold |

### Data Integrity Assertions

```python
assert df.shape[1] == 11, "Schema violation: expected 11 columns"
assert df.isna().sum().sum() == 0, "Null values in final dataset"
assert (df['default_probability'] >= 0).all(), "Negative default probability"
assert (df['default_probability'] <= 1).all(), "Default probability > 1"
assert (df['debt_service'] > 0).all(), "Non-positive debt service"
```

---

## Pipeline Execution

### Run ETL Pipeline

```bash
cd backend
python -m ml.etl
```

### Run Model Training (after ETL)

```bash
python -m ml.train
```

### Full Pipeline (ETL + Train)

```bash
python -m ml.etl && python -m ml.train
```

### Docker Execution

```bash
docker compose up --build
# ETL runs automatically during container initialization
```

### Environment Requirements

| Dependency | Version | Purpose |
|------------|---------|---------|
| Python | 3.13+ | Runtime |
| pandas | ≥2.0 | Data manipulation |
| numpy | ≥1.24 | Numerical operations |
| requests | ≥2.31 | API calls |
| catboost | ≥1.2 | Model training |
| scikit-learn | ≥1.3 | Preprocessing, metrics |
| prophet | ≥1.1 | Traffic forecasting |
| shap | ≥0.42 | Model explainability |

### Expected Execution Time

| Stage | Duration | Notes |
|-------|----------|-------|
| World Bank extraction | 30–90 seconds | Network-dependent, 120 API calls |
| UCI Traffic extraction | 5–15 seconds | File download + parse |
| Transformation | < 2 seconds | In-memory operations |
| Model training | 10–30 seconds | CatBoost + XGBoost |
| Total | ~1–2 minutes | First run; cached runs faster |

---

## File Locations

| File | Path | Size (approx.) | Generated By |
|------|------|-----------------|--------------|
| Training dataset | `data/training_data.csv` | ~85 KB | `ml.etl` |
| Raw WB cache | `data/raw/wb_*.json` | ~200 KB | `ml.etl` |
| Traffic raw | `data/raw/metro_traffic.csv` | ~3 MB | `ml.etl` |
| CatBoost model | `models/catboost_model.cbm` | ~500 KB | `ml.train` |
| XGBoost model | `models/xgboost_model.json` | ~300 KB | `ml.train` |
| Feature names | `models/feature_names.json` | ~1 KB | `ml.train` |
| Model metadata | `models/model_metadata.json` | ~2 KB | `ml.train` |
| Prophet model | `models/prophet_traffic.json` | ~50 KB | `ml.train` |
| ETL log | `logs/etl_pipeline.log` | Variable | `ml.etl` |

---

## Monitoring & Logging

### Log Events

The pipeline logs the following events during execution:

| Event | Level | Message Pattern |
|-------|-------|-----------------|
| Pipeline start | INFO | `ETL pipeline started` |
| API call initiated | INFO | `Fetching {indicator} for {country}` |
| API call success | DEBUG | `Retrieved {n} records for {country}/{indicator}` |
| API call failure | WARNING | `Failed to fetch {indicator} for {country}: {error}` |
| Retry attempt | WARNING | `Retrying {indicator} for {country} (attempt {n})` |
| Data cleaning | INFO | `Cleaning: filled {n} nulls, dropped {m} rows` |
| Merge complete | INFO | `Merged dataset: {rows} rows × {cols} columns` |
| Feature engineering | INFO | `Generated features: DSCR range [{min}, {max}]` |
| Quality check pass | INFO | `All quality checks passed` |
| Quality check fail | ERROR | `Quality check failed: {reason}` |
| Output saved | INFO | `Saved training_data.csv: {rows} records` |
| Pipeline complete | INFO | `ETL pipeline completed in {duration}s` |

### Log Configuration

```
Location: logs/etl_pipeline.log
Format: %(asctime)s - %(name)s - %(levelname)s - %(message)s
Level: INFO (default), DEBUG (verbose mode)
Rotation: 5 MB max, 3 backups
```

### Health Indicators

| Metric | Healthy Range | Alert Threshold |
|--------|--------------|-----------------|
| Records produced | 700–750 | < 700 |
| Null ratio (final) | 0% | > 0% |
| API success rate | > 95% | < 80% |
| DSCR mean | 1.2–2.0 | < 0.8 or > 3.0 |
| Pipeline duration | < 3 minutes | > 5 minutes |

---

## Prediction Pipeline

The inference pipeline serves real-time predictions via the `/predict-risk` API endpoint.

```mermaid
flowchart LR
    subgraph Input
        REQ[API Request<br/>Project Parameters]
    end

    subgraph Processing
        VAL[Input Validation<br/>Pydantic Schema]
        FE[Feature Engineering<br/>Construct Feature Vector]
        INF[Model Inference<br/>CatBoost predict_proba]
        SHAP[SHAP Explanation<br/>TreeExplainer]
    end

    subgraph Output
        RES[API Response<br/>Probability + Explanations]
    end

    REQ --> VAL --> FE --> INF --> SHAP --> RES
```

### Prediction Flow

| Step | Component | Description |
|------|-----------|-------------|
| 1 | Input Validation | Pydantic v2 schema validates request body |
| 2 | Feature Engineering | Constructs feature vector matching training schema |
| 3 | Model Inference | CatBoost `predict_proba()` returns default probability |
| 4 | SHAP Explanation | TreeExplainer computes feature contributions |
| 5 | Response Assembly | JSON response with probability, risk level, SHAP values |

### Request/Response Example

**Input:**
```json
{
  "revenue": 150.0,
  "operating_cost": 80.0,
  "debt_service": 45.0,
  "gdp_growth": 3.5,
  "inflation": 6.2,
  "lending_rate": 12.0,
  "external_debt": 55.0,
  "traffic_volume": 4500
}
```

**Output:**
```json
{
  "default_probability": 0.12,
  "risk_level": "Low",
  "confidence": 0.88,
  "shap_values": {
    "dscr": -0.15,
    "inflation": 0.08,
    "lending_rate": 0.05,
    "external_debt": 0.03,
    "traffic_volume": -0.02
  },
  "top_risk_factors": ["inflation", "lending_rate"]
}
```

---

## Traffic Forecasting Pipeline

Prophet-based time-series forecasting for infrastructure traffic prediction.

```mermaid
flowchart TD
    subgraph Training
        TD[Daily Traffic Data<br/>UCI Metro Dataset] --> PP[Prophet Model<br/>Fit on historical]
        PP --> SM[Serialized Model<br/>prophet_traffic.json]
    end

    subgraph Inference
        REQ[/forecast API Request] --> LM[Load Model]
        LM --> FC[Generate Forecast<br/>30-day horizon]
        FC --> RES[Response<br/>Dates + Predictions + Bounds]
    end

    SM --> LM
```

### Forecasting Configuration

| Parameter | Value | Description |
|-----------|-------|-------------|
| Model | Prophet | Facebook's time-series model |
| Training data | Daily aggregated traffic | ~1,368 days |
| Forecast horizon | 30 days | Default prediction window |
| Seasonality | Weekly + yearly | Captures recurring patterns |
| Confidence interval | 80% | Upper/lower bounds |
| Changepoint prior | 0.05 | Trend flexibility |

### Forecast Output

| Field | Type | Description |
|-------|------|-------------|
| `ds` | date | Forecast date |
| `yhat` | float | Predicted traffic volume |
| `yhat_lower` | float | Lower confidence bound (80%) |
| `yhat_upper` | float | Upper confidence bound (80%) |
| `trend` | float | Long-term trend component |

---

## Appendix: Pipeline Idempotency

The ETL pipeline is designed to be **idempotent** — running it multiple times produces the same output given the same API data. Key design decisions:

- Fixed random seeds for reproducible synthetic generation
- Deterministic merge operations (sorted by country + year)
- Overwrite-on-save strategy for output files
- No incremental state — full rebuild each execution

---

*Last updated: 2026-06-30*
