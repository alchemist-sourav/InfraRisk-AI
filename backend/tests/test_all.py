"""Tests for InfraRisk AI backend services, API, ML pipeline."""
import json
import pytest
from fastapi.testclient import TestClient

from app import app
from services.finance import calculate_dscr
from services.risk import credit_rating
from services.stress import stress_test
from ml.predict import predict_risk
from ml.feature_engineering import prepare_single_input, engineer_features
from ml.data_loader import load_dataset, FEATURE_COLUMNS


client = TestClient(app)


# === Service Tests ===

class TestFinance:
    def test_dscr_calculation(self):
        assert calculate_dscr(100, 40, 30) == 2.0

    def test_dscr_zero_debt(self):
        assert calculate_dscr(100, 40, 0) == 0.0

    def test_dscr_negative_cfads(self):
        result = calculate_dscr(30, 50, 20)
        assert result == -1.0


class TestRisk:
    def test_rating_aaa(self):
        assert credit_rating(2.5) == "AAA"

    def test_rating_bbb(self):
        assert credit_rating(1.3) == "BBB"

    def test_rating_ccc(self):
        assert credit_rating(0.8) == "CCC"


class TestStress:
    def test_stress_test(self):
        result = stress_test(100, 40, 30)
        assert result > 0
        assert result < calculate_dscr(100, 40, 30)

    def test_stress_zero_debt(self):
        assert stress_test(100, 40, 0) == 0.0


# === API Tests ===

class TestHealthEndpoint:
    def test_health(self):
        resp = client.get("/health")
        assert resp.status_code == 200
        assert resp.json()["status"] == "healthy"

    def test_root(self):
        resp = client.get("/")
        assert resp.status_code == 200


class TestAnalyzeEndpoint:
    def test_analyze_success(self):
        resp = client.post("/analyze", json={
            "project_name": "Test Project",
            "annual_revenue": 50000000,
            "operating_cost": 20000000,
            "annual_debt_service": 15000000,
        })
        assert resp.status_code == 200
        data = resp.json()
        assert "dscr" in data
        assert "credit_rating" in data
        assert data["dscr"] == 2.0


class TestStressTestEndpoint:
    def test_stress_test_success(self):
        resp = client.post("/stress-test", json={
            "project_name": "Stress Test",
            "annual_revenue": 50000000,
            "operating_cost": 20000000,
            "annual_debt_service": 15000000,
            "traffic_change": -20,
            "revenue_change": -10,
            "operating_cost_change": 10,
            "interest_rate_change": 5,
        })
        assert resp.status_code == 200
        data = resp.json()
        assert "base_dscr" in data
        assert "stress_dscr" in data
        assert "risk_score" in data
        assert "recommendation" in data
        assert data["stress_dscr"] < data["base_dscr"]

    def test_stress_test_zero_debt(self):
        resp = client.post("/stress-test", json={
            "project_name": "Test",
            "annual_revenue": 50000000,
            "operating_cost": 20000000,
            "annual_debt_service": 0,
        })
        assert resp.status_code == 400


class TestPredictRiskEndpoint:
    def test_predict_risk(self):
        resp = client.post("/predict-risk", json={
            "revenue": 50000000,
            "operating_cost": 20000000,
            "debt_service": 15000000,
            "traffic_forecast": 25000,
            "gdp_growth": 3.5,
            "inflation": 5.0,
            "lending_rate": 10.0,
            "external_debt_gni": 40.0,
        })
        assert resp.status_code == 200
        data = resp.json()
        assert "default_probability" in data
        assert "expected_loss" in data
        assert "risk_category" in data
        assert "confidence" in data
        assert "feature_importance" in data
        assert 0 <= data["default_probability"] <= 1


class TestModelInfo:
    def test_model_info(self):
        resp = client.get("/model-info")
        assert resp.status_code == 200
        data = resp.json()
        assert "algorithm" in data
        assert "version" in data
        assert "features" in data


class TestAnalysisHistory:
    def test_list_history(self):
        resp = client.get("/analysis-history")
        assert resp.status_code == 200
        data = resp.json()
        assert "items" in data
        assert "total" in data
        assert "pages" in data


# === ML Tests ===

class TestMLPipeline:
    def test_load_dataset(self):
        df = load_dataset()
        assert len(df) > 0
        for col in FEATURE_COLUMNS:
            assert col in df.columns

    def test_feature_engineering(self):
        df = load_dataset()
        X = engineer_features(df)
        assert list(X.columns) == FEATURE_COLUMNS
        assert len(X) == len(df)

    def test_prepare_single_input(self):
        result = prepare_single_input({
            "revenue": 50000000,
            "operating_cost": 20000000,
            "debt_service": 15000000,
            "traffic_forecast": 25000,
            "gdp_growth": 3.5,
            "inflation": 5.0,
            "lending_rate": 10.0,
            "external_debt_gni": 40.0,
        })
        assert list(result.columns) == FEATURE_COLUMNS
        assert len(result) == 1

    def test_predict_risk_output(self):
        result = predict_risk({
            "revenue": 50000000,
            "operating_cost": 20000000,
            "debt_service": 15000000,
            "traffic_forecast": 25000,
            "gdp_growth": 3.5,
            "inflation": 5.0,
            "lending_rate": 10.0,
            "external_debt_gni": 40.0,
        })
        assert "default_probability" in result
        assert 0 <= result["default_probability"] <= 1
        assert result["risk_category"] in ["Low Risk", "Moderate Risk", "Elevated Risk", "High Risk"]
        assert "model_version" in result
