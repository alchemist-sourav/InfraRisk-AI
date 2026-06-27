from pydantic import BaseModel

class ProjectInput(BaseModel):
    project_name: str
    annual_revenue: float
    operating_cost: float
    annual_debt_service: float