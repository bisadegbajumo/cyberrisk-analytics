"""Local synthetic profiles. Updates replace one complete validated profile."""

from uuid import uuid4

from fastapi import APIRouter, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from . import database
from .database import Business
from .schemas import Profile, Saved

router = APIRouter(prefix="/api/businesses", tags=["Businesses"])


def find_business(session: Session, reference: str) -> Business:
    record = session.get(Business, reference)
    if record is None:
        raise HTTPException(404, "Business not found")
    return record


def to_response(record: Business) -> Saved:
    return Saved.model_validate(record, from_attributes=True)


@router.get("")
def list_profiles() -> list[Saved]:
    with Session(database.engine) as session:
        query = select(Business).order_by(Business.name, Business.reference)
        return [to_response(row) for row in session.scalars(query)]


@router.get("/{reference}")
def get_profile(reference: str) -> Saved:
    with Session(database.engine) as session:
        return to_response(find_business(session, reference))


@router.post("", status_code=201)
def create_profile(profile: Profile) -> Saved:
    with Session(database.engine) as session, session.begin():
        reference = f"CR-{uuid4().hex[:12].upper()}"
        record = Business(reference=reference, **profile.model_dump())
        session.add(record)
        return to_response(record)


@router.put("/{reference}")
def update_profile(reference: str, profile: Profile) -> Saved:
    with Session(database.engine) as session, session.begin():
        record = find_business(session, reference)
        for field, value in profile.model_dump().items():
            setattr(record, field, value)
        return to_response(record)
