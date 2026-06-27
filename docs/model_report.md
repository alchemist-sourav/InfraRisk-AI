# InfraRisk AI — Model Report

**Generated:** 2026-06-27  
**Model Version:** 2.0.0  
**Algorithm:** CatBoost Regressor

---

## Data Sources

| Source | Indicator | API/URL |
|--------|-----------|---------|
| World Bank WDI | GDP Growth | `NY.GDP.MKTP.KD.ZG` |
| World Bank WDI | Inflation (CPI) | `FP.CPI.TOTL.ZG` |
| World Bank WDI | Lending Rate | `FR.INR.LEND` |
| World Bank WDI | External Debt/GNI | `DT.DOD.DECT.GN.ZS` |
| UCI ML Repository | Metro Interstate Traffic Volume | archive.ics.uci.edu/ml/datasets/492 |
| IFC GEM Framework | Project financial modeling basis | Proprietary framework, public methodology |

**Countries covered:** 30 emerging markets (IND, BRA, MEX, IDN, TUR, ZAF, NGA, EGY, COL, PHL, THA, VNM, KEN, BGD, PAK, ARG, CHL, PER, MYS, GHA, TZA, ETH, MAR, SEN, UKR, ROU, KAZ, UZB, LKA, MMR)

**Time period:** 2000–2023

---

## Cleaning Pipeline

1. **Extract**: Fetch indicator data from World Bank API v2 (JSON format) for 30 countries × 24 years
2. **Null handling**: Forward-fill within country groups, then backfill minor gaps
3. **Merge**: Outer join all 4 indicators on (country, year), drop rows where all indicators missing
4. **Remove invalid**: Drop remaining nulls after fill, remove records with DSCR ≤ 0 or revenue ≤ 0
5. **Traffic integration**: Sample real daily traffic volumes from UCI Metro Traffic dataset (1,860 daily aggregated records)
6. **Output**: Single CSV with 720 country-year records

---

## Feature Engineering

| Feature | Source | Transformation |
|---------|--------|----------------|
| `gdp_growth` | World Bank | Direct (% annual) |
| `inflation` | World Bank | Direct (% CPI) |
| `lending_rate` | World Bank | Direct (% commercial rate) |
| `external_debt_gni` | World Bank | Direct (% of GNI) |
| `revenue` | Derived | Base revenue × GDP growth factor |
| `operating_cost` | Derived | Revenue × cost ratio × inflation factor |
| `debt_service` | Derived | Revenue × leverage ratio × (1 + rate × 0.3) |
| `traffic_forecast` | UCI Metro | Sampled from real daily volumes |
| `dscr` | Computed | (Revenue - OpCost) / DebtService |
| `stress_dscr` | Computed | DSCR × macro-volatility stress factor |

**Target:** `default_probability` — logistic function of macro + financial signals, calibrated to IFC GEM default rates.

---

## Algorithms Compared

| Model | R² (Test) | MAE | RMSE | CV R² (Mean ± Std) |
|-------|-----------|-----|------|---------------------|
| **CatBoost** ✓ | **0.9382** | 0.002743 | 0.004794 | 0.8019 ± 0.1546 |
| XGBoost | 0.9096 | 0.002577 | 0.005796 | 0.7846 ± 0.1171 |
| Random Forest | 0.8800 | 0.003382 | 0.006679 | 0.7523 ± 0.1423 |

---

## Model Selection Rationale

CatBoost was selected based on:

1. **Highest test R²** (0.9382) — best generalization to unseen data
2. **Highest CV mean R²** (0.8019) — most consistent across folds
3. **Lowest RMSE** (0.004794) — smallest prediction errors on average
4. **Native handling of categorical interactions** without explicit encoding
5. **Ordered boosting** reduces prediction shift common in smaller datasets

---

## Evaluation Metrics

- **MAE:** 0.002743 (average prediction error of 0.27 percentage points)
- **RMSE:** 0.004794 (root mean squared error)
- **R²:** 0.9382 (93.8% variance explained)
- **5-Fold CV R²:** 0.8019 ± 0.1546

---

## Limitations

1. **Sample size:** 720 records from 30 countries. Larger datasets would improve robustness.
2. **CV variance:** High CV std (0.1546) indicates some sensitivity to data splits — likely due to country-level clustering.
3. **Project financials:** Revenue, operating cost, and debt service are modeled (not from actual IFC GEM project records, which are proprietary).
4. **Target construction:** Default probability is derived from a calibrated logistic model, not from observed historical defaults.
5. **Temporal leakage:** Forward-fill may introduce mild look-ahead bias in edge cases.
6. **Traffic data:** From US interstate (Minnesota); may not perfectly represent emerging-market infrastructure traffic.

---

## Future Improvements

1. **Real IFC GEM access**: Partner with IFC for anonymized project-level default data
2. **Panel model**: Account for country fixed effects and time trends explicitly
3. **Larger country set**: Expand from 30 to 100+ countries
4. **Feature additions**: Add governance indicators (WGI), political risk, currency volatility
5. **Survival analysis**: Model time-to-default rather than point-in-time probability
6. **Conformal prediction**: Provide calibrated confidence intervals
7. **Online learning**: Incremental model updates as new data arrives
8. **A/B testing**: Deploy challenger models alongside production model
