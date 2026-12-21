"""Archive the current review explicitly. Drafts and what-if previews never write history."""
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from . import database
from .assessment import assess
from .database import Snapshot
from .profiles import find_business, to_response
from .questionnaire import Draft
from .report import render_pdf
from .rules import RULES
from .schemas import Saved

router = APIRouter(prefix="/api/businesses/{reference}", tags=["Assessments"])


class Review(Draft):
    profile: Saved
    version: str


def capture(session: Session, reference: str, review: Review) -> dict:
    profile = to_response(find_business(session, reference))
    if profile != review.profile or review.version != RULES.version:
        raise HTTPException(409, "Profile or model changed. Reload before continuing.")
    return {
        "created_at": datetime.now(timezone.utc).isoformat(timespec="microseconds"),
        "profile": profile.model_dump(mode="json"),
        "answers": review.answers.model_dump(),
        "evidence": review.evidence,
        "rules": RULES.model_dump(mode="json"),
        "result": assess(profile, review.answers),
    }


def download(data: bytes, filename: str) -> Response:
    return Response(data, media_type="application/pdf", headers={
        "Content-Disposition": f'attachment; filename="{filename}.pdf"',
        "Cache-Control": "no-store",
    })


@router.post("/assessment/pdf")
def draft_pdf(reference: str, review: Review):
    with Session(database.engine) as session:
        payload = capture(session, reference, review)
    return download(render_pdf(payload), "CyberRisk-draft")


@router.post("/assessments", status_code=201)
def archive(reference: str, review: Review):
    with Session(database.engine) as session, session.begin():
        payload = capture(session, reference, review)
        result = payload["result"]
        identifier = uuid4().hex
        summary = dict(id=identifier, reference=reference, created_at=payload["created_at"],
                       version=result["version"], score=result["score"],
                       level=result["level"], decision=result["decision"])
        session.add(Snapshot(**summary, payload=payload, pdf=render_pdf(payload, identifier)))
    return summary


@router.get("/assessments")
def history(reference: str):
    # Keep large documents and evidence out of the trend query.
    query = select(Snapshot.id, Snapshot.reference, Snapshot.created_at, Snapshot.version,
                   Snapshot.score, Snapshot.level, Snapshot.decision).where(
        Snapshot.reference == reference
    ).order_by(Snapshot.created_at.desc(), Snapshot.id.desc())
    with Session(database.engine) as session:
        find_business(session, reference)
        return [dict(row) for row in session.execute(query).mappings()]


def archived_field(reference, identifier, field):
    with Session(database.engine) as session:
        value = session.scalar(select(field).where(Snapshot.reference == reference,
                                                   Snapshot.id == identifier))
    if value is None:
        raise HTTPException(404, "Assessment not found for this business")
    return value


@router.get("/assessments/{identifier}")
def archived_review(reference: str, identifier: str):
    return {"id": identifier, **archived_field(reference, identifier, Snapshot.payload)}


@router.get("/assessments/{identifier}/pdf")
def archived_pdf(reference: str, identifier: str):
    data = archived_field(reference, identifier, Snapshot.pdf)
    return download(data, f"CyberRisk-{identifier}")
