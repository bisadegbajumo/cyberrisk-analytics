from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, NonNegativeInt, PositiveInt
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from .database import DemoCase, engine
from .profiles import router
from .history import router as history_router

app = FastAPI(title="CyberRisk Analytics")


class Sample(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    reference: str
    name: str
    industry: str
    revenue: NonNegativeInt
    employees: PositiveInt
    incidents: NonNegativeInt
    cover: NonNegativeInt
    synthetic: bool = True


@app.get("/api/demo")
def demo() -> Sample:
    try:
        with Session(engine) as session:
            case = session.scalar(select(DemoCase).order_by(DemoCase.reference))
            if case is None:
                raise HTTPException(404, "No synthetic case available")
            return Sample.model_validate(case)
    except SQLAlchemyError as exc:
        raise HTTPException(503, "Sample database unavailable") from exc


app.include_router(router)
app.include_router(history_router)


@app.exception_handler(SQLAlchemyError)
async def database_error(request, exc):
    return JSONResponse(status_code=503, content={"detail": "Database unavailable"})
