from pydantic import BaseModel

class AnalysisResponse(BaseModel):
    project_name: str
    dscr: float
    credit_rating: str
    stress_dscr: float