# Feature Engineering Documentation 🔧

## InfraRisk AI — ML Feature Pipeline

---

## Table of Contents

1. [Overview](#overview)
2. [Original Features (Raw Data)](#original-features-raw-data)
3. [Engineered / Derived Features](#engineered--derived-features)
4. [Target Variable Engineering](#target-variable-engineering)
5. [Feature Transformations](#feature-transformations)
6. [Missing Value Handling Strategy](#missing-value-handling-strategy)
7. [Feature Importance & Financial Interpretation](#feature-importance--financial-interpretation)
8. [Detailed Feature Descriptions](#detailed-feature-descriptions)
9. [Summary Table](#summary-table)

---

## Overview

The InfraRisk AI feature engineering pipeline transforms raw macroeconomic indicators and traffic data into a structured feature set optimized for predicting infrastructure project default probability. The pipeline draws from two primary data sources:

- **World Bank World Development Indicators (WDI)** — Macroeconomic fundamentals for 30 countries (2000–2023)
- **UCI Metro Interstate Traffic Volume Dataset** — Real-world traffic volume data for infrastructure demand modeling

The engineered feature set captures the key financial dynamics of infrastructure project finance: revenue generation capacity, cost pressure, debt burden, and coverage adequacy under both base-case and stressed conditions.

### Pipeline Architecture

```
┌─────────────────────┐     ┌──────────────────────┐     ┌─────────────────────┐
│  World Bank WDI API │────▶│  ETL & Cleaning      │────▶│  Feature Store      │
│  (4 indicators)     │     │  (ml/etl.py)         │     │  (data/*.csv)       │
└─────────────────────┘     └──────────────────────┘     └─────────────────────┘
                                      │
┌─────────────────────┐               ▼
│  UCI Traffic Data   │────▶┌──────────────────────┐     ┌─────────────────────┐
│  (hourly volumes)   │     │  Feature Engineering │────▶│  Training Matrix    │
└─────────────────────┘     │  (ml/feature_eng.py) │     │  (720 records)      │
                            └──────────────────────┘     └─────────────────────┘
```

---

## Original Features (Raw Data)

These features are sourced directly from external datasets with minimal transformation beyond cleaning and temporal alignment.

| # | Feature | Source | Indicator Code | Unit | Granularity |
|---|---------|--------|---------------|------|-------------|
| 1 | `gdp_growth` | World Bank WDI | NY.GDP.MKTP.KD.ZG | % (annual) | Country × Year |
| 2 | `inflation` | World Bank WDI | FP.CPI.TOTL.ZG | % (annual) | Country × Year |
| 3 | `lending_rate` | World Bank WDI | FR.INR.LEND | % (annual) | Country × Year |
| 4 | `external_debt_gni` | World Bank WDI | DT.DOD.DECT.GN.ZS | % of GNI | Country × Year |
| 5 | `traffic_forecast` | UCI Metro Traffic | — | vehicles/day | Daily (aggregated) |

### Data Coverage

- **Countries:** 30 emerging and developed economies
- **Time Span:** 2000–2023 (24 years)
- **Records:** 720 country-year observations
- **Traffic Data:** Hourly readings aggregated to daily averages

---

## Engineered / Derived Features

These features are constructed from the raw indicators to represent project-level financial metrics critical to infrastructure credit analysis.

### 1. Revenue (`revenue`)

**Formula:**
```
revenue = base_revenue × (1 + gdp_growth / 100) × traffic_scaling_factor
```

- **Base Revenue:** Sector-specific baseline revenue calibrated to project type
- **GDP Factor:** Growth-adjusted demand multiplier reflecting economic expansion/contraction
- **Traffic Scaling:** Demand-side adjustment based on observed traffic volumes

**Rationale:** Infrastructure project revenues are fundamentally linked to economic activity (GDP) and physical usage (traffic). This derived feature captures both macroeconomic demand drivers and real utilization patterns.

---

### 2. Operating Cost (`operating_cost`)

**Formula:**
```
operating_cost = revenue × cost_ratio × (1 + inflation / 100)
```

Where:
- `cost_ratio` ∈ [0.45, 0.70] — Sector-specific operating cost ratio
- `inflation` — Consumer price inflation eroding purchasing power

**Rationale:** Operating costs are modeled as a function of revenue scale (larger projects have proportionally higher costs) and inflation (which directly impacts maintenance, labor, and materials costs in infrastructure).

---

### 3. Debt Service (`debt_service`)

**Formula:**
```
debt_service = revenue × leverage_ratio × (1 + lending_rate × 0.3)
```

Where:
- `leverage_ratio` ∈ [0.30, 0.60] — Project debt-to-revenue ratio
- `lending_rate` — Commercial interest rate with 30% pass-through coefficient

**Rationale:** Debt service obligations are driven by the project's leverage (how much debt relative to revenue capacity) and the cost of that debt (lending rates). The 0.3 coefficient reflects that not all debt reprices immediately with benchmark rates (mix of fixed/floating).

---

### 4. DSCR (`dscr`)

**Formula:**
```
dscr = (revenue - operating_cost) / debt_service
```

Equivalently:
```
dscr = CFADS / debt_service
```

Where CFADS = Cash Flow Available for Debt Service = Revenue − Operating Costs

**Rationale:** The Debt Service Coverage Ratio is the single most important metric in infrastructure project finance. It measures the project's ability to meet debt obligations from operating cash flows. A DSCR < 1.0 indicates the project cannot cover its debt payments from operations.

| DSCR Range | Interpretation |
|-----------|----------------|
| > 1.50 | Strong coverage — investment grade territory |
| 1.20 – 1.50 | Adequate coverage — typical project finance threshold |
| 1.00 – 1.20 | Thin coverage — elevated risk |
| < 1.00 | Cash flow deficit — debt service shortfall |

---

### 5. Stressed DSCR (`stress_dscr`)

**Formula:**
```
stress_dscr = dscr × stress_factor

stress_factor = 1 / (1 + macro_volatility)

macro_volatility = σ(gdp_growth) + σ(inflation) + σ(lending_rate)
```

Where σ represents the rolling standard deviation of each macro indicator within the country group.

**Rationale:** The stressed DSCR applies a downside adjustment to the base-case DSCR, reflecting the historical volatility of the operating environment. Countries with more volatile macro conditions receive larger haircuts, producing a more conservative coverage estimate aligned with rating agency stress methodologies.

---

## Target Variable Engineering

### Default Probability (`default_probability`)

The target variable is synthetically calibrated using a logistic function anchored to IFC Global Emerging Markets (GEM) empirical default rate data.

**Formula:**
```python
default_probability = 1 / (1 + exp(k × (dscr - threshold)))
```

Where:
- `k` = steepness parameter (calibrated to IFC GEM curves, typically 5–8)
- `threshold` = DSCR level at 50% default probability (typically ~0.85)

**Calibration Logic:**
```python
# Logistic calibration based on IFC GEM default rate models
k = 6.5  # Steepness — controls transition sharpness
threshold = 0.85  # DSCR midpoint for 50% PD

# Additional macro adjustment
macro_penalty = (inflation / 100) * 0.1 + max(0, external_debt_gni - 50) * 0.002

default_probability = 1 / (1 + exp(k * (stress_dscr - threshold))) + macro_penalty
default_probability = clip(default_probability, 0.001, 0.999)
```

**Design Decisions:**
- Uses `stress_dscr` (not base DSCR) as the primary input for conservative calibration
- Adds macro penalty for high-inflation or heavily-indebted environments
- Clipped to [0.1%, 99.9%] to avoid boundary estimation issues
- Calibrated against IFC GEM observed default rates by DSCR bucket

**Resulting Distribution:**
| DSCR Range | Mean Default Probability | Comparable Rating |
|-----------|--------------------------|-------------------|
| > 1.80 | ~1–3% | A / BBB+ |
| 1.40 – 1.80 | ~3–8% | BBB / BBB− |
| 1.10 – 1.40 | ~8–20% | BB+ / BB |
| 0.85 – 1.10 | ~20–50% | BB− / B+ |
| < 0.85 | ~50–95% | B / CCC |

---

## Feature Transformations

### Clipping (Outlier Control)

Extreme values are clipped to domain-specific bounds to prevent outlier-driven distortion:

| Feature | Lower Bound | Upper Bound | Rationale |
|---------|-------------|-------------|-----------|
| `gdp_growth` | −15.0% | +25.0% | Historical extremes (e.g., COVID, post-war recoveries) |
| `inflation` | −5.0% | +100.0% | Captures deflation to hyperinflation |
| `lending_rate` | 0.5% | 60.0% | Near-ZIRP to distressed-market rates |
| `external_debt_gni` | 0.0% | 300.0% | Heavily indebted poor countries cap |
| `dscr` | 0.0 | 5.0 | Prevents extreme ratios from skewing |
| `default_probability` | 0.001 | 0.999 | Avoids degenerate probabilities |

### Log Transformation

Applied selectively to right-skewed financial features:

```python
# Applied to revenue, operating_cost, debt_service for model stability
revenue_log = log1p(revenue)
operating_cost_log = log1p(operating_cost)
debt_service_log = log1p(debt_service)
```

**Note:** Log-transformed versions are used internally by the model; raw values are retained for interpretability in reporting.

### Scaling

- **CatBoost:** No explicit scaling required (tree-based, invariant to monotonic transforms)
- **Comparison models (XGBoost, Random Forest):** StandardScaler applied to numeric features during cross-validation

---

## Missing Value Handling Strategy

Infrastructure macro datasets are inherently sparse — not all countries report all indicators for all years. The pipeline uses a hierarchical imputation strategy:

### Step 1: Forward-Fill Within Country Groups

```python
df = df.sort_values(['country', 'year'])
df = df.groupby('country').apply(lambda g: g.ffill())
```

**Rationale:** Macroeconomic indicators exhibit strong temporal autocorrelation. The most recent known value is the best estimate for a missing year within the same country.

### Step 2: Backward-Fill Residual Gaps

```python
df = df.groupby('country').apply(lambda g: g.bfill())
```

**Rationale:** For early-period gaps (e.g., a country's first available data is 2005), backward-fill uses the earliest known value as a proxy.

### Step 3: Drop Remaining Incomplete Records

```python
df = df.dropna(subset=feature_columns)
```

**Rationale:** Records still missing after forward/backward fill indicate structural data gaps (e.g., country never reported that indicator). These are dropped rather than imputed with global averages to avoid introducing cross-country bias.

### Missing Data Summary

| Indicator | Raw Missing (%) | After Imputation (%) | Records Dropped |
|-----------|----------------|---------------------|-----------------|
| `gdp_growth` | ~5% | <1% | Minimal |
| `inflation` | ~4% | <1% | Minimal |
| `lending_rate` | ~12% | ~3% | ~20 records |
| `external_debt_gni` | ~15% | ~5% | ~30 records |
| `traffic_forecast` | 0% | 0% | None |

---

## Feature Importance & Financial Interpretation

Based on SHAP TreeExplainer analysis of the trained CatBoost model:

| Rank | Feature | SHAP Importance | Financial Interpretation |
|------|---------|-----------------|--------------------------|
| 1 | `dscr` | 0.312 | Primary creditworthiness metric — directly measures ability to pay |
| 2 | `stress_dscr` | 0.241 | Downside resilience — how coverage holds under adverse conditions |
| 3 | `lending_rate` | 0.138 | Cost of capital — higher rates compress margins and increase default risk |
| 4 | `external_debt_gni` | 0.102 | Sovereign/systemic risk — over-indebted environments have contagion risk |
| 5 | `inflation` | 0.078 | Cost pressure — erodes real cash flows and project economics |
| 6 | `gdp_growth` | 0.054 | Demand driver — economic growth supports revenue generation |
| 7 | `revenue` | 0.031 | Scale/capacity — absolute revenue level indicating project viability |
| 8 | `traffic_forecast` | 0.022 | Utilization proxy — physical demand validation |
| 9 | `operating_cost` | 0.013 | Cost efficiency — operational burden on cash flows |
| 10 | `debt_service` | 0.009 | Debt burden — absolute obligation level |

**Key Insight:** The model learns that *ratios* (DSCR, stress_dscr) matter more than *levels* (revenue, costs). This aligns with project finance fundamentals where relative coverage determines creditworthiness, not absolute size.

---

## Detailed Feature Descriptions

### 1. GDP Growth (`gdp_growth`)

| Attribute | Description |
|-----------|-------------|
| **What it measures** | Annual percentage change in a country's real Gross Domestic Product |
| **Why it matters** | GDP growth directly drives infrastructure demand — higher growth means more economic activity, more traffic, and more revenue for toll roads, ports, and utilities |
| **Expected relationship** | **Negative** correlation with default probability. Higher GDP growth → stronger revenues → better DSCR → lower default risk |
| **Example interpretation** | A country with 6% GDP growth vs. 1% GDP growth would see ~5% higher revenue generation, translating to stronger debt coverage |
| **Source** | World Bank WDI — `NY.GDP.MKTP.KD.ZG` |
| **Typical range** | −10% to +12% |

---

### 2. Inflation (`inflation`)

| Attribute | Description |
|-----------|-------------|
| **What it measures** | Annual percentage change in the Consumer Price Index (CPI) |
| **Why it matters** | Inflation is a double-edged sword: moderate inflation may boost nominal revenues, but high inflation aggressively erodes real cash flows, increases operating costs, and creates macroeconomic instability |
| **Expected relationship** | **Positive** correlation with default probability (especially above ~10%). High inflation → cost overruns → margin compression → coverage deterioration |
| **Example interpretation** | A project in a 25% inflation environment faces operating cost escalation of ~25% annually while revenues may only partially adjust, compressing DSCR by 0.2–0.4x |
| **Source** | World Bank WDI — `FP.CPI.TOTL.ZG` |
| **Typical range** | 1% to 30% (emerging markets) |

---

### 3. Lending Rate (`lending_rate`)

| Attribute | Description |
|-----------|-------------|
| **What it measures** | Commercial bank lending interest rate — the rate at which banks lend to the private sector |
| **Why it matters** | Directly determines the cost of project debt. Higher lending rates increase debt service obligations, compress coverage ratios, and raise the breakeven revenue threshold |
| **Expected relationship** | **Strong positive** correlation with default probability. Each 1% rate increase raises debt service, directly reducing DSCR |
| **Example interpretation** | A project with $100M debt at 8% vs. 15% lending rate faces ~$7M additional annual debt service, potentially reducing DSCR from 1.4x to 1.1x |
| **Source** | World Bank WDI — `FR.INR.LEND` |
| **Typical range** | 3% to 30% |

---

### 4. External Debt to GNI (`external_debt_gni`)

| Attribute | Description |
|-----------|-------------|
| **What it measures** | Total external debt stock as a percentage of Gross National Income — a sovereign leverage indicator |
| **Why it matters** | High sovereign indebtedness signals systemic risk: currency devaluation risk, capital controls, reduced fiscal support for infrastructure, and potential contagion to project-level financing |
| **Expected relationship** | **Positive** correlation with default probability. Countries above 60% debt/GNI face elevated sovereign risk that spills over into infrastructure project credit quality |
| **Example interpretation** | A project in a country with 80% external debt/GNI operates in an environment where government support is unlikely during stress, currency risk is high, and refinancing risk is elevated |
| **Source** | World Bank WDI — `DT.DOD.DECT.GN.ZS` |
| **Typical range** | 15% to 120% |

---

### 5. Revenue (`revenue`)

| Attribute | Description |
|-----------|-------------|
| **What it measures** | Estimated annual project revenue in USD, derived from macroeconomic conditions and traffic demand |
| **Why it matters** | Revenue is the top-line driver of all coverage metrics. Without sufficient revenue, no amount of cost optimization can prevent default |
| **Expected relationship** | **Negative** correlation with default probability (through DSCR). Higher revenue supports stronger coverage |
| **Example interpretation** | A toll road generating $50M/year has significantly more headroom to absorb cost shocks than one generating $20M/year with similar debt levels |
| **Derivation** | `base_revenue × (1 + gdp_growth/100) × traffic_factor` |
| **Typical range** | $10M – $500M (varies by project type and country) |

---

### 6. Operating Cost (`operating_cost`)

| Attribute | Description |
|-----------|-------------|
| **What it measures** | Estimated annual project operating expenditure, including maintenance, labor, materials, and administrative costs |
| **Why it matters** | Operating costs directly reduce cash flow available for debt service (CFADS). Inflation-driven cost escalation is a primary risk factor in emerging market infrastructure |
| **Expected relationship** | **Positive** correlation with default probability (through DSCR compression). Higher costs reduce coverage |
| **Example interpretation** | If inflation pushes operating costs from 55% to 70% of revenue, DSCR drops from 1.5x to 1.0x — a shift from adequate to critical |
| **Derivation** | `revenue × cost_ratio × (1 + inflation/100)` |
| **Typical range** | 45%–70% of revenue |

---

### 7. Debt Service (`debt_service`)

| Attribute | Description |
|-----------|-------------|
| **What it measures** | Total annual debt service obligation (principal + interest payments) |
| **Why it matters** | The denominator of DSCR — this is the fixed obligation the project must meet. Higher debt service directly lowers coverage and increases default risk |
| **Expected relationship** | **Positive** correlation with default probability. Higher debt service → lower DSCR → higher default risk |
| **Example interpretation** | A project with $30M annual debt service needs at least $30M CFADS to avoid technical default. At $36M CFADS, DSCR = 1.2x (minimum threshold) |
| **Derivation** | `revenue × leverage_ratio × (1 + lending_rate × 0.3)` |
| **Typical range** | 30%–60% of revenue |

---

### 8. Traffic Forecast (`traffic_forecast`)

| Attribute | Description |
|-----------|-------------|
| **What it measures** | Average daily traffic volume (vehicles/day) as a proxy for infrastructure utilization and demand |
| **Why it matters** | Physical traffic is the real-world demand signal for transportation infrastructure. It validates revenue assumptions and provides an independent check on economic conditions |
| **Expected relationship** | **Negative** correlation with default probability. Higher traffic → higher utilization → revenue support → lower default risk |
| **Example interpretation** | A highway averaging 45,000 vehicles/day vs. 20,000 vehicles/day has over 2x the revenue base, providing substantial buffer against traffic downside scenarios |
| **Source** | UCI Metro Interstate Traffic Volume Dataset (aggregated to daily) |
| **Typical range** | 10,000 – 80,000 vehicles/day |

---

### 9. DSCR (`dscr`)

| Attribute | Description |
|-----------|-------------|
| **What it measures** | Debt Service Coverage Ratio — the ratio of net operating cash flow to debt service obligations |
| **Why it matters** | The **single most important metric** in project finance credit analysis. DSCR > 1.0 means the project generates enough cash to pay its debt. Below 1.0, default is mechanistically inevitable without external support |
| **Expected relationship** | **Strong negative** correlation with default probability. This is the primary determinant of creditworthiness |
| **Example interpretation** | DSCR = 1.35x means the project generates 35% more cash than needed to pay debt — adequate but not exceptional. A revenue decline of >26% would trigger default |
| **Computation** | `(revenue - operating_cost) / debt_service` |
| **Typical range** | 0.5x – 3.0x |

---

### 10. Stressed DSCR (`stress_dscr`)

| Attribute | Description |
|-----------|-------------|
| **What it measures** | DSCR under a conservative downside scenario, incorporating historical macroeconomic volatility |
| **Why it matters** | Base-case DSCR may look healthy, but the project must also survive adverse conditions. Stressed DSCR reveals the true risk buffer under realistic downside scenarios |
| **Expected relationship** | **Strong negative** correlation with default probability. Low stressed DSCR signals vulnerability to macro shocks |
| **Example interpretation** | A project with base DSCR = 1.4x but stress DSCR = 0.95x is vulnerable — it cannot survive a moderate macro downturn without breaching coverage covenants |
| **Computation** | `dscr × (1 / (1 + macro_volatility))` |
| **Typical range** | 0.3x – 2.5x (always ≤ base DSCR) |

---

## Summary Table

| # | Feature | Type | Source | Engineering | Correlation w/ Default | SHAP Rank |
|---|---------|------|--------|-------------|------------------------|-----------|
| 1 | `gdp_growth` | Original | World Bank (NY.GDP.MKTP.KD.ZG) | Clipped [−15%, +25%] | Negative | 6 |
| 2 | `inflation` | Original | World Bank (FP.CPI.TOTL.ZG) | Clipped [−5%, +100%] | Positive | 5 |
| 3 | `lending_rate` | Original | World Bank (FR.INR.LEND) | Clipped [0.5%, 60%] | Strong Positive | 3 |
| 4 | `external_debt_gni` | Original | World Bank (DT.DOD.DECT.GN.ZS) | Clipped [0%, 300%] | Positive | 4 |
| 5 | `revenue` | Derived | GDP + Traffic + Base | Log-transform for model | Negative | 7 |
| 6 | `operating_cost` | Derived | Revenue × CostRatio × Inflation | Log-transform for model | Positive | 9 |
| 7 | `debt_service` | Derived | Revenue × Leverage × Rate | Log-transform for model | Positive | 10 |
| 8 | `traffic_forecast` | Original | UCI Metro Traffic | Daily aggregation | Negative | 8 |
| 9 | `dscr` | Derived | (Rev − OpCost) / DebtService | Clipped [0, 5] | Strong Negative | 1 |
| 10 | `stress_dscr` | Derived | DSCR × Stress Factor | Clipped [0, 5] | Strong Negative | 2 |
| **Target** | `default_probability` | Target | Logistic calibration (IFC GEM) | Clipped [0.001, 0.999] | — | — |

---

## References

- **IFC GEM Default Rates:** International Finance Corporation, Global Emerging Markets database — empirical default rate calibration by DSCR bucket
- **World Bank WDI:** https://databank.worldbank.org/source/world-development-indicators
- **UCI Metro Traffic:** https://archive.ics.uci.edu/dataset/492/metro+interstate+traffic+volume
- **SHAP:** Lundberg & Lee (2017) — "A Unified Approach to Interpreting Model Predictions"

---

*Last Updated: 2026-06-30 | InfraRisk AI v1.0*
