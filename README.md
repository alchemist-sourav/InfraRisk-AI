<div align="center">

# InfraRisk AI

### AI-Powered Infrastructure Risk Intelligence Platform

Institutional-grade credit risk analysis for infrastructure project finance — combining macroeconomic modeling, machine learning, and SHAP explainability to predict default probability.

[![Python 3.13](https://img.shields.io/badge/Python-3.13-3776AB?logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://typescriptlang.org)
[![CatBoost](https://img.shields.io/badge/ML-CatBoost-FFCC00?logo=catboost)](https://catboost.ai)
[![Prophet](https://img.shields.io/badge/Forecast-Prophet-4267B2)](https://facebook.github.io/prophet/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://docker.com)
[![CI](https://img.shields.io/badge/CI-GitHub_Actions-2088FF?logo=githubactions&logoColor=white)](../../actions)
[![Tests](https://img.shields.io/badge/Tests-20_passing-brightgreen)](backend/tests/)

</div>

---

## Overview

Infrastructure project finance involves long-term capital-intensive investments in roads, bridges, energy systems, and public utilities. Evaluating credit risk for these assets requires analyzing macroeconomic conditions, traffic demand, financial structure, and stress scenarios — a process traditionally dominated by manual underwriting.

**InfraRisk AI** automates this analysis by:

- Ingesting real macroeconomic data from the World Bank and traffic demand data from UCI
- Engineering domain-specific features (DSCR, leverage, macro stress indices)
- Training ensemble ML models to predict default probability
- Providing SHAP-based explainability for every prediction
- Forecasting traffic demand using Facebook Prophet
- Delivering results through a modern analytics dashboard

> **Context:** Built as a demonstration of production-grade ML applied to infrastructure credit risk. Uses proxy data from public APIs since real infrastructure default datasets (e.g., IFC GEM) are not publicly available.

---

## Features

### 🤖 Machine Learning

| Feature | Description |
|---------|-------------|
| **Default Probability Prediction** | CatBoost model trained on 720 samples with R² = 0.94 |
| **Traffic Forecasting** | Prophet time-series model for 30-day traffic predictions |
| **SHAP Explainability** | TreeExplainer with per-prediction feature contributions |
| **Multi-Model Comparison** | CatBoost vs. XGBoost vs. Random Forest benchmarking |
| **Automated Feature Engineering** | 10 domain features derived from raw macro + financial data |

### 📊 Financial Analytics

| Feature | Description |
|---------|-------------|
| **DSCR Calculation** | Cash Flow Available for Debt Service / Annual Debt Service |
| **Credit Rating** | 7-tier scale from AAA to CCC based on DSCR thresholds |
| **Stress Testing** | 8 scenario presets with full financial impact modeling |
| **Portfolio Intelligence** | Aggregated KPIs, health scores, risk distribution |
| **Expected Loss Estimation** | Risk-weighted loss computation per project |

### 🏗️ Data Engineering

| Feature | Description |
|---------|-------------|
| **ETL Pipeline** | Automated data fetching from World Bank WDI API |
| **30 Countries, 24 Years** | GDP growth, inflation, lending rate, external debt (2000–2023) |
| **UCI Traffic Integration** | Metro interstate traffic volume with weather features |
| **Data Validation** | Missing value handling, normalization, temporal alignment |

### 📈 Dashboard

| Page | Purpose |
|------|---------|
| Dashboard | KPI cards, forecast chart, portfolio summary |
| Analysis | DSCR calculation and credit rating |
| AI Risk | ML-based default probability with SHAP explanations |
| Stress Test | Multi-scenario stress analysis |
| Portfolio | Aggregated project health monitoring |
| Forecast | Prophet traffic predictions |
| Trends | DSCR, risk, and revenue time-series analytics |
| History | Persistent analysis records with search/filter |
| Compare | Side-by-side analysis comparison |

---

## System Architecture

```mermaid
graph TB
    subgraph Client["Browser"]
        FE[Next.js 16 Frontend]
    end
    
    subgraph API["FastAPI Backend"]
        EP[REST Endpoints]
        SVC[Business Services]
        ML[ML Pipeline]
    end
    
    subgraph Storage["Data Layer"]
        DB[(SQLite / PostgreSQL)]
        FS[Model Files .pkl]
    end
    
    subgraph External["External Data"]
        WB[World Bank WDI API]
        UCI[UCI Traffic Dataset]
    end
    
    FE -->|HTTP/JSON| EP
    EP --> SVC
    EP --> ML
    SVC --> DB
    ML --> FS
    ML --> DB
    WB -->|ETL| ML
    UCI -->|ETL| ML
```

**Request Flow:**

```
Browser → Next.js (TypeScript/React) → Axios → FastAPI → Service Layer → ML Model → JSON Response
```

---

## Project Structure

```
InfraRisk-AI/
├── backend/
│   ├── app.py                    # FastAPI application with all endpoints
│   ├── database.py               # SQLAlchemy connection and session
│   ├── models_db.py              # ORM models (AnalysisHistory)
│   ├── schemas/
│   │   ├── project.py            # Pydantic input schemas
│   │   └── response.py           # Pydantic response schemas
│   ├── services/
│   │   ├── finance.py            # DSCR calculation
│   │   ├── risk.py               # Credit rating assignment
│   │   ├── stress.py             # Stress test computation
│   │   ├── forecasting.py        # Prophet traffic forecasting
│   │   └── revenue.py            # Revenue projection from traffic
│   ├── ml/
│   │   ├── etl.py                # Data extraction from World Bank + UCI
│   │   ├── data_loader.py        # Dataset loading and validation
│   │   ├── feature_engineering.py # Feature derivation pipeline
│   │   ├── train.py              # Multi-model training and selection
│   │   ├── predict.py            # Inference with risk categorization
│   │   ├── explain.py            # SHAP explanations
│   │   └── metrics.py            # Evaluation utilities
│   ├── notebooks/
│   │   ├── EDA.ipynb             # Exploratory Data Analysis
│   │   └── Reproduce_Model.ipynb # Reproducible training walkthrough
│   ├── tests/
│   │   └── test_all.py           # 20 test cases
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── app/                      # Next.js 16 App Router (11 pages)
│   ├── components/               # 10 components + 5 UI primitives
│   ├── lib/
│   │   ├── api.ts                # Axios client configuration
│   │   ├── dashboard-data.ts     # TypeScript interfaces
│   │   └── utils.ts              # Utility functions
│   ├── package.json
│   └── Dockerfile
├── models/
│   ├── risk_model.pkl            # Trained CatBoost model
│   ├── risk_model_meta.json      # Training metadata and metrics
│   └── traffic_forecast_model.pkl # Trained Prophet model
├── data/
│   ├── raw/                      # Source data from APIs
│   └── processed/
│       └── training_data.csv     # 720 engineered samples
├── docs/                         # 11 documentation files
├── docker-compose.yml
└── .github/workflows/ci.yml      # CI pipeline
```

---

## Technology Stack

| Layer | Technologies |
|-------|-------------|
| **Frontend** | Next.js 16, React 19, TypeScript 5, Tailwind CSS v4, Recharts, Framer Motion |
| **Backend** | FastAPI 0.115, Python 3.13, Pydantic v2, SQLAlchemy 2.0, Uvicorn |
| **Machine Learning** | CatBoost 1.2, XGBoost 3.2, scikit-learn 1.6, SHAP 0.52 |
| **Forecasting** | Prophet 1.1.7 |
| **Data Sources** | World Bank WDI API, UCI Machine Learning Repository |
| **Database** | SQLite (development), PostgreSQL (production) |
| **Infrastructure** | Docker, Docker Compose, GitHub Actions |
| **Validation** | pytest, ruff, ESLint, TypeScript strict mode |

---

## Machine Learning Pipeline

```mermaid
flowchart LR
    A[World Bank API] --> B[ETL Pipeline]
    C[UCI Traffic] --> B
    B --> D[Feature Engineering]
    D --> E[Model Training]
    E --> F{Model Selection}
    F --> G[CatBoost ✓]
    F --> H[XGBoost]
    F --> I[Random Forest]
    G --> J[SHAP Explainability]
    J --> K[Prediction API]
```

### Pipeline Stages

| Stage | Command | Description |
|-------|---------|-------------|
| **1. ETL** | `python -m ml.etl` | Fetch data from World Bank WDI API + UCI repository |
| **2. Training** | `python -m ml.train` | Train all models, evaluate, select best |
| **3. Prediction** | via `/predict-risk` | Load model, engineer features, predict, explain |

### Training Configuration

```python
# CatBoost (selected model)
iterations = 200
depth = 6
learning_rate = 0.05
random_seed = 42

# Train/Test Split
test_size = 0.2
n_samples = 720
```

---

## Dataset

### Sources

| Source | Indicators | Coverage |
|--------|-----------|----------|
| **World Bank WDI** | GDP Growth (`NY.GDP.MKTP.KD.ZG`) | 30 countries, 2000–2023 |
| **World Bank WDI** | Inflation (`FP.CPI.TOTL.ZG`) | 30 countries, 2000–2023 |
| **World Bank WDI** | Lending Rate (`FR.INR.RINR`) | 30 countries, 2000–2023 |
| **World Bank WDI** | External Debt/GNI (`GC.DOD.TOTL.GD.ZS`) | 30 countries, 2000–2023 |
| **UCI ML Repository** | Metro Interstate Traffic Volume | Hourly, with weather features |

### Engineered Features

| # | Feature | Description |
|---|---------|-------------|
| 1 | `gdp_growth` | Annual GDP growth rate of host country |
| 2 | `inflation` | Consumer price inflation rate |
| 3 | `lending_rate` | Real interest rate environment |
| 4 | `external_debt_gni` | Sovereign debt burden (% of GNI) |
| 5 | `revenue` | Project annual revenue |
| 6 | `operating_cost` | Project annual operating cost |
| 7 | `debt_service` | Annual debt service obligation |
| 8 | `traffic_forecast` | Infrastructure utilization proxy |
| 9 | `dscr` | Debt Service Coverage Ratio (CFADS / Debt Service) |
| 10 | `stress_dscr` | DSCR under 20% revenue stress |

### Target Variable

**`default_probability`** — Continuous value [0, 1] derived via logistic function from DSCR, macroeconomic stress, and traffic demand. Values closer to 1 indicate higher likelihood of debt service default.

---

## Model Evaluation

### Performance Comparison

| Model | R² | MAE | RMSE | CV R² (5-fold) | Selected |
|-------|-----|------|------|----------------|----------|
| **CatBoost** | **0.9382** | 0.0027 | 0.0048 | 0.80 ± 0.15 | ✓ |
| XGBoost | 0.9096 | 0.0026 | 0.0058 | 0.78 ± 0.12 | |
| Random Forest | 0.8800 | 0.0034 | 0.0067 | 0.75 ± 0.14 | |

### Selection Rationale

CatBoost was selected based on:
- **Highest R²** (0.9382) — best variance explanation on test set
- **Lowest RMSE** (0.0048) — smallest prediction errors
- **Best cross-validated R²** (0.80 ± 0.15) — strongest generalization
- **Native categorical support** — handles mixed feature types without preprocessing

### Cross-Validation Fold Breakdown (CatBoost)

| Fold | R² Score |
|------|----------|
| 1 | 0.4977 |
| 2 | 0.8598 |
| 3 | 0.9059 |
| 4 | 0.8366 |
| 5 | 0.9096 |

---

## Explainability

Every prediction from the `/predict-risk` endpoint includes SHAP (SHapley Additive exPlanations) analysis:

```
Prediction Request → CatBoost Model → SHAP TreeExplainer → Feature Contributions
```

**Output includes:**
- Per-feature SHAP values (positive = increases risk, negative = decreases risk)
- Top positive and negative contributors
- Human-readable explanation text
- Recommended risk mitigation actions
- Global feature importance ranking

This enables analysts to understand *why* a project received its risk score and audit the model's reasoning.

---

## API Documentation

### Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | Service information |
| `GET` | `/health` | Health check |
| `POST` | `/analyze` | DSCR + credit rating calculation |
| `POST` | `/stress-test` | Scenario stress analysis (persisted) |
| `POST` | `/predict-risk` | ML default probability + SHAP |
| `POST` | `/projects` | Add project |
| `GET` | `/forecast` | 30-day Prophet traffic forecast |
| `GET` | `/revenue` | Revenue projection from forecast |
| `GET` | `/portfolio` | Portfolio summary |
| `GET` | `/model-info` | Model metadata and metrics |
| `GET` | `/analysis-history` | History with search/filter/pagination |
| `GET` | `/analysis-history/{id}` | Single analysis record |
| `DELETE` | `/analysis-history/{id}` | Delete analysis record |
| `GET` | `/portfolio-intelligence` | Aggregated portfolio KPIs |
| `GET` | `/analysis-compare` | Side-by-side comparison |
| `GET` | `/analytics/trends` | Time-series trend data |

### Example: Predict Risk

```bash
curl -X POST http://localhost:8000/predict-risk \
  -H "Content-Type: application/json" \
  -d '{
    "revenue": 50000000,
    "operating_cost": 20000000,
    "debt_service": 15000000,
    "traffic_forecast": 20000,
    "gdp_growth": 3.5,
    "inflation": 5.0,
    "lending_rate": 10.0,
    "external_debt_gni": 40.0
  }'
```

**Response:**
```json
{
  "default_probability": 0.023,
  "risk_category": "Low",
  "expected_loss": 1150000,
  "confidence": 0.94,
  "shap_values": { ... },
  "positive_contributors": ["leverage_ratio", "macro_stress_index"],
  "negative_contributors": ["dscr", "operating_margin"],
  "explanation": "...",
  "recommended_actions": ["..."]
}
```

Full API documentation: [docs/API_REFERENCE.md](docs/API_REFERENCE.md)

---

## Screenshots

> Screenshots placeholder — run the application to see the dashboard in action.

| View | Description |
|------|-------------|
| **Dashboard** | KPI cards, forecast chart, portfolio table |
| **AI Risk Intelligence** | ML prediction with SHAP feature breakdown |
| **Stress Testing** | Scenario configuration and impact analysis |
| **Traffic Forecast** | Prophet 30-day predictions chart |
| **Portfolio** | Health scores, risk distribution, comparisons |
| **History** | Searchable analysis history with filters |
| **Comparison** | Side-by-side analysis comparison view |
| **Trends** | DSCR, risk, and revenue time-series |

---

## Installation

### Prerequisites

- Python 3.13+
- Node.js 22+
- Docker & Docker Compose (optional)

### Backend Setup

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
```

### Frontend Setup

```bash
cd frontend
npm install
```

### Environment Variables

Copy the example environment file:

```bash
cp .env.example .env
```

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `sqlite:///infrarisk.db` | Database connection string |
| `CORS_ORIGINS` | `http://localhost:3000` | Allowed CORS origins |
| `MODEL_PATH` | `../models/risk_model.pkl` | Path to trained ML model |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Backend URL for frontend |

---

## Running the Project

### Option 1: Docker Compose (Recommended)

```bash
docker compose up --build
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend | http://localhost:8000 |
| API Docs | http://localhost:8000/docs |

### Option 2: Manual

**Terminal 1 — Backend:**
```bash
cd backend
python -m ml.etl          # Fetch real data from World Bank + UCI
python -m ml.train        # Train ML models
uvicorn app:app --reload  # Start API server
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
```

### ML Pipeline Commands

| Command | Purpose |
|---------|---------|
| `python -m ml.etl` | Run ETL pipeline (fetches external data) |
| `python -m ml.train` | Train and evaluate all models |
| `uvicorn app:app --reload` | Start backend with auto-reload |
| `npm run dev` | Start frontend dev server |
| `npm run build` | Production frontend build |

---

## Project Workflow

```mermaid
flowchart TD
    A[Data Collection] --> B[ETL Pipeline]
    B --> C[Feature Engineering]
    C --> D[Model Training]
    D --> E[Model Evaluation]
    E --> F[Model Selection]
    F --> G[API Deployment]
    G --> H[Frontend Dashboard]
    
    I[User Input] --> J[FastAPI Endpoint]
    J --> K[Feature Preparation]
    K --> L[Model Inference]
    L --> M[SHAP Explanation]
    M --> N[JSON Response]
    N --> O[Chart Visualization]
    
    subgraph Training Phase
        A; B; C; D; E; F
    end
    
    subgraph Inference Phase
        I; J; K; L; M; N; O
    end
```

---

## Testing

### Backend Tests

```bash
cd backend
pytest tests/ -v
```

**20 test cases** covering:
- Financial service calculations (DSCR, ratings, stress)
- API endpoint responses (health, analyze, stress-test, predict-risk)
- ML pipeline integrity (data loading, feature engineering, prediction output)
- Model metadata endpoint

### CI Pipeline

The GitHub Actions workflow runs on every push/PR to `main`:

| Job | Steps |
|-----|-------|
| **Backend** | Install → Lint (ruff) → Format check → pytest |
| **Frontend** | Install → TypeScript check → ESLint → Build |
| **Docker** | Build backend image → Build frontend image → Compose validation |

---

## Documentation

| Document | Description |
|----------|-------------|
| [System Architecture](docs/SYSTEM_ARCHITECTURE.md) | Component design and data flow |
| [API Reference](docs/API_REFERENCE.md) | Endpoint documentation with examples |
| [Model Report](docs/model_report.md) | Training report and final metrics |
| [Model Evaluation](docs/MODEL_EVALUATION.md) | Model comparison methodology |
| [Feature Engineering](docs/FEATURE_ENGINEERING.md) | Feature derivation and statistical properties |
| [Explainability](docs/EXPLAINABILITY.md) | SHAP methodology and interpretation |
| [Data Pipeline](docs/DATA_PIPELINE.md) | ETL pipeline documentation |
| [Statistical Validation](docs/STATISTICAL_VALIDATION.md) | Statistical tests and validation |
| [Business Insights](docs/BUSINESS_INSIGHTS.md) | Actionable findings from analysis |
| [Deployment](docs/DEPLOYMENT.md) | Production deployment guide |
| [Limitations](docs/LIMITATIONS.md) | Known limitations and assumptions |

---

## Notebooks

| Notebook | Purpose |
|----------|---------|
| [`EDA.ipynb`](backend/notebooks/EDA.ipynb) | Exploratory data analysis — distributions, correlations, outlier detection, feature visualization |
| [`Reproduce_Model.ipynb`](backend/notebooks/Reproduce_Model.ipynb) | Step-by-step model training reproduction with fixed random seeds |

---

## Results

### Risk Prediction
- **Best model R²:** 0.9382 (CatBoost)
- **Cross-validated R²:** 0.80 ± 0.15
- **Risk categories:** Low (<10%), Moderate (<30%), Elevated (<60%), High (≥60%)
- **Full SHAP explanations** with per-feature contribution attribution

### Traffic Forecasting
- **30-day forecast** using Facebook Prophet
- Trained on UCI Metro Interstate Traffic dataset
- Revenue projection derived from traffic × toll rate

### Financial Analysis
- **DSCR-based credit ratings** (7-tier: AAA to CCC)
- **Stress testing** with 8 scenario presets
- **Portfolio health scoring** aggregating across projects

---

## Limitations

> Documented transparently — see [docs/LIMITATIONS.md](docs/LIMITATIONS.md) for full discussion.

- **Proxy data:** Uses World Bank macroeconomic indicators as proxies for actual project-level financial data. Real infrastructure default data (e.g., IFC GEM database) is not publicly available.
- **Target variable:** Default probability is synthetically derived using a logistic function, not observed from real defaults.
- **Sample size:** 720 training samples — sufficient for demonstration but below production-grade requirements.
- **Traffic data:** UCI metro traffic serves as a demand proxy; may not generalize across infrastructure sectors.
- **Cross-validation variance:** CV R² shows fold-to-fold variation (0.50 – 0.91) indicating sensitivity to data splits.

---

## Future Improvements

- 📡 **Real IFC GEM data** — Retrain with actual infrastructure default observations
- 🏗️ **Sector-specific models** — Separate models for energy, transport, telecom, water
- 📊 **Model drift monitoring** — Automated performance tracking and retraining triggers
- 🌱 **ESG risk indicators** — Environmental, Social, Governance scoring integration
- 🔐 **Authentication** — JWT-based access control with role permissions
- 🎲 **Monte Carlo simulation** — Probabilistic stress testing with distribution sampling
- ⚡ **Real-time data feeds** — Live macro data integration for continuous monitoring
- 🧪 **A/B model versioning** — Canary deployment for model updates

---

## Contributing

Contributions are welcome. Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/your-feature`)
3. Make your changes with tests
4. Ensure CI passes (`pytest`, `ruff`, `tsc --noEmit`, `npm run lint`)
5. Submit a pull request

---

## License

This project is available for educational and research purposes. No LICENSE file is currently included — contact the repository owner for usage terms.

---

## Acknowledgements

| Resource | Usage |
|----------|-------|
| [World Bank Open Data](https://data.worldbank.org/) | Macroeconomic indicators (WDI) |
| [UCI Machine Learning Repository](https://archive.ics.uci.edu/) | Metro Interstate Traffic Volume dataset |
| [FastAPI](https://fastapi.tiangolo.com/) | Backend framework |
| [Next.js](https://nextjs.org/) | Frontend framework |
| [CatBoost](https://catboost.ai/) | Gradient boosting ML model |
| [Prophet](https://facebook.github.io/prophet/) | Time-series forecasting |
| [SHAP](https://shap.readthedocs.io/) | Model explainability |
| [Recharts](https://recharts.org/) | Data visualization |

---

<div align="center">

**Built with data science, financial engineering, and modern web development.**

</div>
