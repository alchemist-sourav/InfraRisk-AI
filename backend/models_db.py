from sqlalchemy import Column, Integer, String, Float, DateTime, Text
from sqlalchemy.orm import declarative_base
from datetime import datetime, timezone

Base = declarative_base()


class Project(Base):
    __tablename__ = "projects"
    id = Column(Integer, primary_key=True, index=True)
    project_name = Column(String)
    revenue = Column(Float)
    operating_cost = Column(Float)
    debt_service = Column(Float)
    dscr = Column(Float)
    rating = Column(String)


class AnalysisHistory(Base):
    __tablename__ = "analysis_history"
    id = Column(Integer, primary_key=True, index=True)
    project_name = Column(String, index=True)
    revenue = Column(Float)
    operating_cost = Column(Float)
    debt_service = Column(Float)
    base_dscr = Column(Float)
    stress_dscr = Column(Float)
    credit_rating = Column(String)
    stress_rating = Column(String)
    risk_score = Column(Float)
    expected_loss = Column(Float)
    scenario = Column(String)
    recommendation = Column(Text)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))