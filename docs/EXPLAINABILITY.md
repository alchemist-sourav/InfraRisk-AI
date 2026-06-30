# SHAP Explainability Analysis 🔍

## InfraRisk AI — Default Probability Model

---

## 1. Overview

### What is SHAP?

**SHAP (SHapley Additive exPlanations)** is a unified framework for interpreting machine learning predictions. It assigns each feature an importance value (Shapley value) for a particular prediction, grounded in cooperative game theory.

For any single prediction, SHAP decomposes the output as:

```
f(x) = base_value + SHAP₁ + SHAP₂ + ... + SHAPₙ
```

Where:
- `base_value` = expected model output across the training set (mean default probability)
- `SHAPᵢ` = contribution of feature `i` to pushing the prediction away from the base value

### Why Explainability Matters for Financial Risk

| Requirement | How SHAP Addresses It |
|-------------|----------------------|
| **Regulatory compliance** | Provides auditable feature-level explanations for each risk assessment |
| **Stakeholder trust** | Translates ML outputs into business-interpretable reasoning |
| **Model validation** | Verifies learned relationships align with financial domain knowledge |
| **Risk governance** | Identifies which factors drive elevated default probability |
| **Fair lending** | Ensures no single opaque factor dominates decisions without justification |

In infrastructure finance, lenders and credit committees require transparency into *why* a project receives a given risk score — not just the score itself. SHAP provides this at both the global (model-wide) and local (single-prediction) level.

---

## 2. Methodology

### SHAP TreeExplainer

InfraRisk AI uses **SHAP TreeExplainer**, an exact and fast algorithm designed specifically for tree-based ensemble models (CatBoost, XGBoost, LightGBM, Random Forest).

```python
import shap

explainer = shap.TreeExplainer(model)
shap_values = explainer.shap_values(X)
```

**Key properties:**

- **Exact computation** — Unlike approximate methods (e.g., permutation importance), TreeExplainer computes exact Shapley values by exploiting the tree structure
- **Polynomial time** — Runs in O(TLD²) where T = trees, L = leaves, D = depth
- **Consistency** — If a feature's contribution increases, its SHAP value never decreases
- **Local accuracy** — SHAP values for a prediction sum exactly to the difference between the prediction and the base value

### Shapley Values from Game Theory

Shapley values originate from cooperative game theory (Lloyd Shapley, 1953). The analogy:

| Game Theory | ML Interpretation |
|-------------|-------------------|
| Players | Features |
| Coalition | Subset of features |
| Payout | Model prediction |
| Shapley value | Fair contribution of each feature |

The Shapley value for feature `i` is the weighted average of its marginal contribution across all possible feature coalitions:

```
φᵢ = Σ [|S|!(n-|S|-1)! / n!] × [f(S ∪ {i}) - f(S)]
```

This guarantees:
- **Efficiency** — Contributions sum to the total prediction
- **Symmetry** — Equal contributors get equal attribution
- **Null player** — Irrelevant features get zero attribution
- **Additivity** — Combined model explanations are additive

### Model Configuration

| Parameter | Value |
|-----------|-------|
| Model | CatBoost Regressor |
| Target | `default_probability` (continuous, 0–1) |
| Features | 10 |
| Training samples | 720 |
| Explainer | `shap.TreeExplainer` |
| Output | Per-sample SHAP values matrix (n_samples × 10) |

---

## 3. SHAP Plot Types Generated

### 3.1 Summary Plot (Global Feature Importance)

A horizontal bar chart showing the **mean absolute SHAP value** for each feature, ranked by importance.

```python
shap.summary_plot(shap_values, X, plot_type="bar")
```

**Interpretation:** Features with larger bars have greater average impact on the model's default probability predictions. This is the primary global importance ranking.

**Use case:** Quickly identify which features matter most across the entire portfolio.

---

### 3.2 Beeswarm Plot (Feature Value Distribution)

A dot plot where each dot represents one sample. The x-axis shows the SHAP value (impact on prediction), and color indicates the feature value (red = high, blue = low).

```python
shap.summary_plot(shap_values, X)
```

**Interpretation:**
- A cluster of red dots on the right = high feature values increase default probability
- A cluster of blue dots on the right = low feature values increase default probability
- Wide spread = high variability in impact across samples

**Use case:** Understand the *direction* of each feature's effect — not just magnitude.

---

### 3.3 Waterfall Plot (Single Prediction Breakdown)

Shows how each feature pushes a single prediction from the base value to the final output.

```python
shap.waterfall_plot(shap_values[i])
```

**Interpretation:** Starting from `E[f(x)]` (base value), each bar shows a feature's positive (red) or negative (blue) push toward the final prediction.

**Use case:** Explain to a credit committee *exactly* why a specific project received its risk score.

**Example output:**
```
Base value (mean default prob):     0.142
+ lending_rate = 12.5%:            +0.038
+ dscr = 0.95:                     +0.051
- gdp_growth = 4.2%:              -0.018
- traffic_forecast = 85000:       -0.009
...
─────────────────────────────────
Final prediction:                   0.204
```

---

### 3.4 Force Plot (Interactive Single Prediction)

A compact horizontal visualization of the same single-prediction breakdown, suitable for dashboards and interactive UIs.

```python
shap.force_plot(explainer.expected_value, shap_values[i], X.iloc[i])
```

**Interpretation:** Red segments push the prediction higher (toward default); blue segments push it lower (toward safety). Width indicates magnitude.

**Use case:** Embed in the InfraRisk AI frontend for real-time per-analysis explanation.

---

### 3.5 Dependence Plots (Feature Interaction)

Scatter plots showing the relationship between a single feature's value (x-axis) and its SHAP value (y-axis), colored by an interacting feature.

```python
shap.dependence_plot("dscr", shap_values, X, interaction_index="lending_rate")
```

**Interpretation:**
- The main trend reveals the feature's marginal effect curve
- Color variation reveals interaction effects (e.g., DSCR's impact changes depending on lending rate)

**Use case:** Identify non-linear thresholds and feature interactions that matter for risk assessment.

---

## 4. Feature Importance Ranking

Based on mean |SHAP| values from the trained CatBoost model:

| Rank | Feature | Mean |SHAP| | Role | Direction |
|------|---------|-------------|------|-----------|
| 1 | `dscr` | Highest | Debt service coverage ratio | ↑ DSCR → ↓ Default |
| 2 | `stress_dscr` | Very High | DSCR under stressed scenario | ↑ Stress DSCR → ↓ Default |
| 3 | `lending_rate` | High | Cost of financing | ↑ Rate → ↑ Default |
| 4 | `inflation` | High | Operating cost pressure | ↑ Inflation → ↑ Default |
| 5 | `gdp_growth` | Moderate | Economic environment | ↑ GDP → ↓ Default |
| 6 | `external_debt_gni` | Moderate | Sovereign risk proxy | ↑ Debt/GNI → ↑ Default |
| 7 | `debt_service` | Moderate | Absolute debt burden | ↑ Debt service → ↑ Default |
| 8 | `revenue` | Low-Moderate | Cash flow capacity | ↑ Revenue → ↓ Default |
| 9 | `operating_cost` | Low | Cost pressure | ↑ OpCost → ↑ Default |
| 10 | `traffic_forecast` | Lowest | Demand/usage proxy | ↑ Traffic → ↓ Default |

### Why DSCR Dominates

The target variable `default_probability` is derived from a logistic transformation heavily weighted by DSCR:

```python
default_probability = 1 / (1 + exp(k * (dscr - threshold)))
```

DSCR directly encodes the project's ability to service debt from cash flows — the single most critical metric in infrastructure project finance. The model correctly identifies this as the primary driver.

---

## 5. Top Positive Contributors (Increase Default Probability)

Features and conditions that **push predictions toward higher default risk**:

| Condition | Mechanism | SHAP Direction |
|-----------|-----------|----------------|
| Low DSCR (< 1.2) | Insufficient cash flow coverage | Strong positive (+) |
| Low Stress DSCR (< 1.0) | Fails under adverse conditions | Strong positive (+) |
| High Inflation (> 8%) | Erodes real cash flows, increases costs | Moderate positive (+) |
| High Lending Rate (> 10%) | Elevated financing costs squeeze margins | Moderate positive (+) |
| High External Debt/GNI (> 60%) | Sovereign risk spills into project risk | Moderate positive (+) |
| Low Traffic Forecast | Reduced demand undermines revenue | Weak positive (+) |
| High Debt Service | Absolute repayment burden | Moderate positive (+) |

**Interpretation example:**
```
Project X:
  dscr = 0.85          → SHAP = +0.065 (strong push toward default)
  lending_rate = 14%   → SHAP = +0.032 (financing stress)
  inflation = 11%      → SHAP = +0.028 (cost pressure)
  
  Combined effect: High default probability prediction
```

---

## 6. Top Negative Contributors (Decrease Default Probability)

Features and conditions that **push predictions toward lower default risk**:

| Condition | Mechanism | SHAP Direction |
|-----------|-----------|----------------|
| High DSCR (> 1.5) | Strong debt service coverage | Strong negative (−) |
| High Stress DSCR (> 1.3) | Resilient under adverse scenarios | Strong negative (−) |
| High GDP Growth (> 4%) | Favorable economic tailwinds | Moderate negative (−) |
| Low Inflation (< 3%) | Stable operating cost environment | Moderate negative (−) |
| Low Lending Rate (< 5%) | Affordable financing | Moderate negative (−) |
| High Traffic Forecast | Strong demand fundamentals | Weak negative (−) |
| High Revenue | Robust cash generation | Weak negative (−) |

**Interpretation example:**
```
Project Y:
  dscr = 2.10          → SHAP = -0.072 (strong push away from default)
  gdp_growth = 5.8%    → SHAP = -0.025 (economic support)
  lending_rate = 3.5%  → SHAP = -0.019 (low financing cost)
  
  Combined effect: Low default probability prediction
```

---

## 7. Business Interpretation — Causal Chains

### 7.1 Lending Rate → Default Probability

```
Higher Lending Rate
    → Higher financing cost (debt service increases)
        → Lower CFADS available for debt coverage
            → Lower DSCR
                → Higher default probability
```

**SHAP insight:** The model captures both the direct effect of lending rate *and* its indirect compression of DSCR. Projects in high-rate environments show elevated SHAP values for `lending_rate` even when DSCR appears adequate — reflecting residual refinancing risk.

---

### 7.2 GDP Growth → Default Probability

```
Higher GDP Growth
    → Better economic environment
        → Higher infrastructure demand & utilization
            → Higher revenue generation
                → Improved DSCR
                    → Lower default probability
```

**SHAP insight:** GDP growth's negative SHAP contribution is strongest for projects in the 1.0–1.3 DSCR range — where marginal revenue improvements can shift a project from borderline to safe.

---

### 7.3 Inflation → Default Probability

```
Higher Inflation
    → Higher operating costs (materials, labor, energy)
        → Lower CFADS (Cash Flow Available for Debt Service)
            → Compressed DSCR
                → Higher default probability
```

**SHAP insight:** Inflation shows non-linear SHAP behavior — moderate inflation (2–4%) has minimal impact, but above 7%, SHAP values spike sharply, reflecting the threshold at which cost pass-through mechanisms fail.

---

### 7.4 Traffic Forecast → Default Probability

```
Higher Traffic / Usage
    → Higher toll/fee/usage revenue
        → Stronger cash flows
            → Better DSCR
                → Lower default probability
```

**SHAP insight:** Traffic forecast has the lowest individual SHAP magnitude but interacts strongly with `revenue` — its effect is amplified in toll-road and transport infrastructure contexts where volume directly drives income.

---

### 7.5 External Debt/GNI → Default Probability

```
Higher Sovereign Debt Burden
    → Country-level fiscal stress
        → Currency risk, regulatory uncertainty
            → Higher project financing costs
                → Higher default probability
```

---

## 8. Actionable Insights for Risk Mitigation

Based on SHAP analysis, the following risk mitigation strategies are prioritized by feature importance:

### Priority 1: DSCR Management (Highest Impact)

| Action | Expected Effect |
|--------|----------------|
| Negotiate longer loan tenors to reduce annual debt service | ↑ DSCR, ↓ SHAP contribution |
| Establish cash reserve accounts (6+ months debt service) | ↑ Effective stress DSCR |
| Implement revenue enhancement mechanisms (tariff escalation clauses) | ↑ CFADS, ↑ DSCR |
| Target minimum DSCR of 1.3x for investment grade | Moves into negative SHAP territory |

### Priority 2: Interest Rate Risk (High Impact)

| Action | Expected Effect |
|--------|----------------|
| Lock in fixed-rate financing or interest rate swaps | Neutralizes lending_rate SHAP |
| Diversify funding sources (bonds, DFI, commercial) | Reduces effective rate |
| Time market entry for favorable rate environments | Lower base financing cost |

### Priority 3: Macroeconomic Hedging (Moderate Impact)

| Action | Expected Effect |
|--------|----------------|
| Include inflation-indexed revenue contracts | Neutralizes inflation SHAP |
| Diversify across geographies with varied GDP cycles | Reduces GDP dependence |
| Assess sovereign risk ceiling before country entry | Caps external_debt_gni exposure |

### Priority 4: Demand Risk (Lower but Meaningful Impact)

| Action | Expected Effect |
|--------|----------------|
| Secure minimum revenue guarantees or availability payments | Floors traffic_forecast effect |
| Conduct independent traffic studies with conservative assumptions | Reduces forecast variance |
| Structure take-or-pay contracts where applicable | Decouples revenue from volume risk |

### Monitoring Dashboard Recommendations

```python
# Flag projects where top SHAP contributors exceed thresholds
alert_conditions = {
    "dscr_shap > 0.04": "DSCR driving elevated risk",
    "lending_rate_shap > 0.03": "Financing cost stress",
    "inflation_shap > 0.025": "Inflation pressure alert",
    "stress_dscr_shap > 0.035": "Stress scenario vulnerability",
}
```

---

## 9. Limitations of SHAP in This Context

### Methodological Limitations

| Limitation | Impact | Mitigation |
|------------|--------|------------|
| **Correlation ≠ Causation** | SHAP shows statistical contribution, not causal mechanisms | Supplement with domain expert review of causal chains |
| **Feature correlation** | Correlated features (e.g., `dscr` and `revenue`) may share SHAP values unpredictably | Use SHAP interaction values; interpret groups of related features together |
| **Training distribution** | SHAP values are unreliable for out-of-distribution inputs | Flag predictions where input values exceed training range |
| **Additivity assumption** | Linear decomposition may miss complex feature interactions | Review dependence plots for non-additive patterns |

### Data Limitations

| Limitation | Impact | Mitigation |
|------------|--------|------------|
| **Synthetic target** | `default_probability` is derived via formula, not observed defaults | Validate against actual default histories when available |
| **Sample size** | 720 records limits the resolution of SHAP estimates | Bootstrap confidence intervals on SHAP values |
| **Geographic bias** | 30-country sample may not represent all infrastructure markets | Weight SHAP analysis by portfolio-relevant geographies |
| **Temporal coverage** | 2000–2023 may not capture future macroeconomic regimes | Re-train and re-explain periodically as new data arrives |

### Interpretation Caveats

- **SHAP values are model-specific** — they explain what the model learned, not necessarily ground truth. If the model has biases, SHAP faithfully reflects those biases.
- **Base value shifts** — The base value (expected prediction) changes with the training set. Retraining on new data changes all SHAP explanations.
- **Feature engineering dependency** — SHAP explains engineered features (`dscr`, `stress_dscr`), not the raw inputs that compose them. Upstream changes to feature computation alter SHAP interpretation.
- **Not a decision system** — SHAP provides transparency into model reasoning but should not replace expert judgment in credit decisions. It is an input to, not a substitute for, human underwriting.

---

## Usage in InfraRisk AI

### API Integration

The `/predict-risk` endpoint returns SHAP-based explanations alongside predictions:

```json
{
  "default_probability": 0.18,
  "risk_category": "Medium",
  "confidence": 0.85,
  "shap_explanation": {
    "base_value": 0.142,
    "features": {
      "dscr": {"value": 1.05, "shap_value": 0.031},
      "stress_dscr": {"value": 0.92, "shap_value": 0.024},
      "lending_rate": {"value": 9.5, "shap_value": 0.018},
      "inflation": {"value": 6.2, "shap_value": 0.012},
      "gdp_growth": {"value": 3.1, "shap_value": -0.008},
      "external_debt_gni": {"value": 45.0, "shap_value": 0.005},
      "debt_service": {"value": 500000, "shap_value": 0.004},
      "revenue": {"value": 1200000, "shap_value": -0.003},
      "operating_cost": {"value": 800000, "shap_value": 0.002},
      "traffic_forecast": {"value": 72000, "shap_value": -0.001}
    },
    "top_risk_drivers": ["dscr", "stress_dscr", "lending_rate"],
    "top_protective_factors": ["gdp_growth", "revenue", "traffic_forecast"]
  }
}
```

### Generating SHAP Plots

```python
from ml.explain import generate_shap_explanation

# Full SHAP analysis
explanation = generate_shap_explanation(model, X_test)

# Access values
shap_values = explanation["shap_values"]        # (n_samples, 10) array
base_value = explanation["base_value"]          # scalar
feature_names = explanation["feature_names"]    # list of 10 names
```

---

## References

- Lundberg, S.M. & Lee, S.I. (2017). *A Unified Approach to Interpreting Model Predictions.* NeurIPS.
- Lundberg, S.M. et al. (2020). *From local explanations to global understanding with explainable AI for trees.* Nature Machine Intelligence.
- Shapley, L.S. (1953). *A Value for n-Person Games.* Contributions to the Theory of Games.
- SHAP Documentation: https://shap.readthedocs.io/

---

*Generated for InfraRisk AI v1.0 — CatBoost Default Probability Model*
*Last updated: June 2026*
