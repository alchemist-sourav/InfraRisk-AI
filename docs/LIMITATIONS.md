# Known Limitations & Caveats ⚠️

## Overview

Transparency about model limitations is essential for responsible AI deployment. This document provides an honest assessment of the constraints, assumptions, and caveats of the InfraRisk AI platform's ML pipeline.

Understanding these limitations is critical for:
- Correctly interpreting model outputs
- Avoiding overconfidence in predictions
- Identifying pathways for future improvement
- Maintaining academic and professional integrity

**This model is a prototype demonstrating ML pipeline design for infrastructure risk assessment. It should not be used for actual investment or underwriting decisions.**

---

## Data Limitations

### Proprietary Data Unavailability

The gold standard for infrastructure project finance modeling is the **IFC GEM (Global Emerging Markets) database**, which contains project-level financial data, default events, and recovery rates for emerging market infrastructure assets. This dataset is **proprietary** and not publicly available to researchers or students.

**Consequence:** We cannot train on actual project-level financials or observed default outcomes.

### Derived / Simulated Project Financials

Since real project data is inaccessible, the financial features used in training are **derived from macroeconomic indicators** sourced from the World Bank WDI (World Development Indicators) API:

| Feature | Source | Method |
|---------|--------|--------|
| `revenue` | GDP per capita, trade openness | Scaled with random variance (±15-25%) |
| `operating_cost` | Inflation, GDP growth | Derived ratio with stochastic noise |
| `debt_service` | Interest rates, external debt | Calculated from macro indicators |
| `DSCR` | Computed | revenue − operating_cost / debt_service |

These are **plausible approximations**, not actual project cash flows.

### Proxy Target Variable

The target variable (`default_probability`) is **not derived from observed defaults**. It is a calibrated proxy calculated using a logistic function:

```
default_probability = 1 / (1 + exp(-z))
```

where `z` is a weighted combination of macroeconomic risk factors, calibrated to match aggregate default rates reported in IFC GEM research publications (typically 3-8% for infrastructure in emerging markets).

**This means the model learns a known mathematical relationship, not empirical default behavior.**

### Traffic Data Mismatch

The traffic forecasting component uses the **UCI Metro Interstate Traffic Volume Dataset**, which contains hourly traffic counts from a station on I-94 in Minnesota, USA.

This is:
- ❌ Not emerging market data
- ❌ Not infrastructure project traffic (toll roads, ports, airports)
- ❌ Not representative of demand risk in project finance contexts
- ✅ A valid demonstration of time-series forecasting methodology

### Limited Training Data

- **720 records** (30 countries × ~24 years of annual data)
- Some countries have missing indicator years, handled via interpolation
- No sub-national or project-level granularity
- Annual frequency limits the model's ability to capture intra-year dynamics

---

## Methodological Limitations

### Synthetic Feature Generation

Revenue, operating costs, and debt service are generated with **random variance** applied to macroeconomic base values. This means:

1. Feature distributions are controlled by the generation process, not market forces
2. Correlations between features are partially artificial
3. Tail risks and extreme events are underrepresented
4. The variance structure may not reflect real-world project finance volatility

### Circular Target Construction

The logistic target formula creates a **deterministic mathematical relationship** between inputs and the target variable. The ML model essentially learns to approximate this function, which explains:

- **High R² (0.9382):** The model successfully recovers the generating function
- **Low MAE (0.0027):** Predictions closely match the formula's output
- This is **not equivalent** to predicting real-world defaults

### Cross-Validation Instability

- **CV R²: 0.80 ± 0.15** — the ±0.15 standard deviation indicates meaningful instability across folds
- With only 720 samples divided into folds, individual fold composition significantly affects performance
- No stratification by country or time period in cross-validation

### Temporal Leakage Risk

- Standard k-fold cross-validation is used, **not time-series cross-validation**
- This means future data points may appear in training when predicting past observations
- In a real deployment, expanding window or walk-forward validation would be required

---

## Model Limitations

### Prototype Status

This model should be considered a **proof-of-concept** demonstrating:
- End-to-end ML pipeline design (ETL → training → inference → explainability)
- Integration with a full-stack application
- SHAP-based model interpretability
- API-served predictions

It is **not** a validated risk model.

### Validation Gap

- ❌ Not validated against actual default or restructuring events
- ❌ Not benchmarked against industry models (Moody's RiskCalc, S&P Credit Analytics)
- ❌ No out-of-time validation on held-out years
- ❌ No external dataset validation

### Modeling Simplifications

| Limitation | Impact |
|-----------|--------|
| No sector-specific modeling | Power, transport, telecom, and water projects have fundamentally different risk profiles |
| No currency risk | FX volatility is a primary risk in EM infrastructure |
| No political/governance factors | Regulatory risk, expropriation, and corruption significantly affect defaults |
| Uniform treatment | All infrastructure treated as a single asset class |
| No project lifecycle modeling | Construction vs. operations phase risks are not distinguished |
| No sponsor/counterparty risk | Creditworthiness of project parties not considered |

### Feature Interactions

All feature interactions learned by the model are **synthetic** — they reflect the data generation process, not real economic relationships. Transfer to real-world data would require retraining.

---

## Deployment Considerations

### Not Suitable for Production Use

⚠️ **This model should NOT be used for actual investment, lending, or underwriting decisions.**

Reasons:
1. Training data is simulated, not empirical
2. No regulatory validation or audit trail
3. No bias testing across geographies or sectors
4. Predictions have not been calibrated against real outcomes

### Missing Production Infrastructure

| Component | Status |
|-----------|--------|
| Model drift monitoring | ❌ Not implemented |
| A/B testing framework | ❌ Not implemented |
| Prediction logging & auditing | ⚠️ Basic history only |
| Automated retraining pipeline | ❌ Not implemented |
| Data quality monitoring | ❌ Not implemented |
| Confidence intervals on predictions | ❌ Not provided |
| Fallback/circuit-breaker logic | ❌ Not implemented |

### Required Before Production

Before any real-world deployment, this system would need:
1. Training on proprietary project finance data with observed outcomes
2. Regulatory review and model validation (SR 11-7 / SS1/23 standards)
3. Bias and fairness testing
4. Stress testing against historical crises
5. Independent model validation by a qualified third party

---

## What Would Improve This

### Data Improvements

- **Access to IFC GEM** or equivalent proprietary project finance databases (Moody's Project Finance Bank Consortium, Enerdata)
- **Actual default/restructuring event labels** — binary or multi-state outcomes
- **Project-level financials** — audited revenue, EBITDA, debt service coverage from real projects
- **Longer time series** with more countries (100+ markets, quarterly data)

### Feature Improvements

- **Sector-specific features:** capacity factors (power), traffic volumes (transport), subscriber counts (telecom), connection rates (water/sanitation)
- **ESG indicators:** environmental risk scores, social license metrics, governance indices
- **Currency and political risk:** FX volatility, sovereign CDS spreads, political stability indices (WGI)
- **Project structure features:** tenor, leverage, contract type (availability vs. demand), offtaker creditworthiness

### Methodological Improvements

- Time-series cross-validation (expanding window)
- Survival analysis for time-to-default modeling
- Multi-task learning across sectors
- Bayesian approaches for uncertainty quantification
- Ensemble methods combining macro and project-level models

---

## Academic Context

This project was developed as an **internship/educational project** to demonstrate:

1. **ML Pipeline Design** — End-to-end workflow from data acquisition to deployed predictions
2. **Full-Stack Integration** — ML model serving through FastAPI, consumed by a Next.js frontend
3. **Explainable AI** — SHAP-based feature importance and decision explanations
4. **Software Engineering Practices** — Testing, CI/CD, containerization, documentation
5. **Domain Knowledge Application** — Applying ML to infrastructure project finance concepts

The value of this project lies in the **engineering and design decisions**, not in the predictive accuracy of the model on real-world data. It demonstrates the ability to build a complete, well-architected system that could be adapted for production use with appropriate data.

---

## Summary

| Aspect | Reality |
|--------|---------|
| Data | Derived from public macroeconomic data, not real project financials |
| Target | Calibrated proxy via logistic function, not observed defaults |
| Model | Prototype learning a synthetic relationship |
| R² = 0.94 | Reflects structured target generation, not real-world predictive power |
| Traffic forecast | Based on U.S. highway data, not EM infrastructure |
| Production readiness | No — requires real data, validation, and regulatory compliance |
| Value | Demonstrates ML pipeline engineering and full-stack integration |

---

*This document reflects our commitment to transparency and intellectual honesty. Acknowledging limitations is a strength, not a weakness — it demonstrates understanding of what a production risk model actually requires.*
