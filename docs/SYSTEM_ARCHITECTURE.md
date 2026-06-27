# System Architecture

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client Browser                            │
└──────────────────────────────┬──────────────────────────────────┘
                               │ HTTPS
┌──────────────────────────────▼──────────────────────────────────┐
│                     Next.js Frontend (Port 3000)                  │
│  ┌──────────┐ ┌──────────┐ ┌────────────┐ ┌─────────────────┐  │
│  │Dashboard │ │ Analysis │ │Stress Test │ │  AI Intelligence│  │
│  │  Page    │ │   Page   │ │   Page     │ │      Page       │  │
│  └──────────┘ └──────────┘ └────────────┘ └─────────────────┘  │
│  ┌──────────┐ ┌──────────┐ ┌────────────┐ ┌─────────────────┐  │
│  │Portfolio │ │ History  │ │  Compare   │ │   Trends        │  │
│  └──────────┘ └──────────┘ └────────────┘ └─────────────────┘  │
└──────────────────────────────┬──────────────────────────────────┘
                               │ REST API (axios)
┌──────────────────────────────▼──────────────────────────────────┐
│                    FastAPI Backend (Port 8000)                    │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ API Layer: /analyze, /stress-test, /predict-risk, etc.   │   │
│  └──────────────────────────┬───────────────────────────────┘   │
│                             │                                    │
│  ┌────────────┐ ┌──────────▼──────────┐ ┌──────────────────┐   │
│  │  Services  │ │    ML Pipeline      │ │    Database       │   │
│  │  finance   │ │  ETL → Train →      │ │    SQLAlchemy     │   │
│  │  risk      │ │  Predict → Explain  │ │    SQLite/PG      │   │
│  │  stress    │ │  (CatBoost + SHAP)  │ │                   │   │
│  │  forecast  │ │                     │ │                   │   │
│  └────────────┘ └─────────────────────┘ └──────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                               │
          ┌────────────────────┼────────────────────┐
          │                    │                    │
┌─────────▼────────┐ ┌────────▼───────┐ ┌─────────▼──────┐
│  World Bank API  │ │  UCI Dataset   │ │  Prophet Model │
│  (4 indicators)  │ │  (Traffic)     │ │  (Forecast)    │
└──────────────────┘ └────────────────┘ └────────────────┘
```

## Component Architecture

### Frontend Stack
- **Framework:** Next.js 16.2.9 (App Router, Turbopack)
- **Language:** TypeScript 5
- **Styling:** Tailwind CSS v4
- **UI Components:** shadcn/ui-style primitives (Card, Button, Input)
- **Animation:** Framer Motion
- **Charts:** Recharts
- **Forms:** React Hook Form + Zod
- **HTTP:** Axios
- **Notifications:** Sonner

### Backend Stack
- **Framework:** FastAPI 0.115
- **Language:** Python 3.13
- **Database:** SQLAlchemy 2.0 (SQLite dev / PostgreSQL prod)
- **ML:** CatBoost, XGBoost, scikit-learn, SHAP
- **Forecasting:** Prophet
- **Validation:** Pydantic v2

### ML Pipeline
```
ETL (World Bank API + UCI)
  → data/raw/*.csv
  → data/processed/training_data.csv (720 records)
  → Feature Engineering (10 features)
  → Model Training (CatBoost/XGBoost/RF comparison)
  → models/risk_model.pkl + risk_model_meta.json
  → Prediction API with SHAP explanations
```

## Data Flow

1. **User Input** → Frontend form (validated by Zod)
2. **API Call** → Axios POST to FastAPI endpoint
3. **Processing** → Business logic in services/ or ml/ modules
4. **Persistence** → SQLAlchemy writes to analysis_history table
5. **Response** → JSON response with predictions + explanations
6. **Rendering** → KPI cards, Recharts visualizations, recommendation panels

## Database Schema

```sql
-- Projects (legacy)
CREATE TABLE projects (
  id INTEGER PRIMARY KEY,
  project_name TEXT,
  revenue REAL,
  operating_cost REAL,
  debt_service REAL,
  dscr REAL,
  rating TEXT
);

-- Analysis History
CREATE TABLE analysis_history (
  id INTEGER PRIMARY KEY,
  project_name TEXT,
  revenue REAL,
  operating_cost REAL,
  debt_service REAL,
  base_dscr REAL,
  stress_dscr REAL,
  credit_rating TEXT,
  stress_rating TEXT,
  risk_score REAL,
  expected_loss REAL,
  scenario TEXT,
  recommendation TEXT,  -- JSON
  timestamp DATETIME DEFAULT NOW
);
```

## Security Model

- CORS restricted to configured origins (env: `CORS_ORIGINS`)
- Input validation via Pydantic on all endpoints
- Parameterized SQLAlchemy queries (no raw SQL)
- No secrets in code (env variables only)
- Request ID tracking for audit trail
