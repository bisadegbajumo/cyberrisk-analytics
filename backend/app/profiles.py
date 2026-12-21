"""Local synthetic profiles. Updates replace one complete validated profile."""

from uuid import uuid4

from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from . import database
from .assessment import assess
from .questionnaire import Answers, Draft
from .database import Business
from .schemas import BusinessOption, Profile, Saved, SearchPage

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


@router.get("/search")
def search_profiles(
    q: str = Query("", max_length=160),
    offset: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=50),
) -> SearchPage:
    """Fetch only picker labels. One extra row tells us whether to offer more."""
    query = select(Business.name, Business.reference)
    for term in q.split():
        query = query.where(
            Business.name.icontains(term, autoescape=True)
            | Business.reference.icontains(term, autoescape=True)
        )
    query = query.order_by(Business.name, Business.reference).offset(offset).limit(limit + 1)
    with Session(database.engine) as session:
        rows = session.execute(query).all()
        return SearchPage(
            items=[BusinessOption(name=name, reference=ref) for name, ref in rows[:limit]],
            has_more=len(rows) > limit,
        )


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


@router.post("/{reference}/assessment")
def assess_business(reference: str, answers: Answers) -> dict:
    """Recalculate the selected saved business without creating a history record."""
    with Session(database.engine) as session:
        profile = to_response(find_business(session, reference))
    return assess(profile, answers)


@router.get("/{reference}/questionnaire")
def read_questionnaire(reference: str) -> Draft | None:
    with Session(database.engine) as session:
        data = find_business(session, reference).questionnaire
        return Draft.model_validate(data) if data is not None else None


@router.put("/{reference}/questionnaire")
def save_questionnaire(reference: str, draft: Draft) -> Draft:
    with Session(database.engine) as session, session.begin():
        find_business(session, reference).questionnaire = draft.model_dump()
    return draft
