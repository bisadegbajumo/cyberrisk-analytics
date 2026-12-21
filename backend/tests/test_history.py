from datetime import datetime
from io import BytesIO

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from pypdf import PdfReader
from sqlalchemy import create_engine, text
from sqlalchemy.exc import IntegrityError

from app import database
from app.main import app
from app.rules import RULES


@pytest.fixture
def client(tmp_path, monkeypatch):
    url = f"sqlite:///{tmp_path / 'archive.db'}"
    monkeypatch.setattr(database, "DATABASE_URL", url)
    engine = create_engine(url)
    monkeypatch.setattr(database, "engine", engine)
    command.upgrade(Config("alembic.ini"), "head")
    with TestClient(app) as session:
        yield session
    engine.dispose()


BASE = "/api/businesses/CR-2026-0142"
HISTORY = BASE + "/assessments"


def request_body(client):
    return dict(profile=client.get(BASE).json(), version=RULES.version,
                answers={"mfa": "Absent", "backups": "Partial"},
                evidence={"mfa": "Sample <review> & checks"})


def test_history_is_frozen_and_scoped(client, monkeypatch):
    request = request_body(client)
    assert client.get(HISTORY).json() == []
    first = client.post(HISTORY, json=request)
    assert first.status_code == 201
    summary = first.json()
    assert datetime.fromisoformat(summary["created_at"]).utcoffset().total_seconds() == 0
    path = HISTORY + "/" + summary["id"]
    original = client.get(path).json()
    pdf = client.get(path + "/pdf")
    assert pdf.headers["content-type"] == "application/pdf"
    assert "attachment" in pdf.headers["content-disposition"]
    pages = PdfReader(BytesIO(pdf.content)).pages
    report = " ".join(page.extract_text() for page in pages)
    assert "SAVED" in report and summary["id"][:10].upper() in report
    assert "Sample <review> & checks" in report
    assert original["result"]["score"] == summary["score"]
    assert original["rules"] == RULES.model_dump(mode="json")
    assert original["profile"] == request["profile"]
    assert client.get(BASE + "/questionnaire").json() is None

    updated = {k: v for k, v in request["profile"].items() if k not in ("reference", "synthetic")}
    updated["name"] = "Renamed business"
    assert client.put(BASE, json=updated).status_code == 200
    assert client.post(HISTORY, json=request).status_code == 409
    new = request_body(client)
    new["answers"]["mfa"] = "Implemented"
    assert client.put(BASE + "/questionnaire", json={"answers":new["answers"]}).status_code == 200
    second = client.post(HISTORY, json=new).json()
    assert second["score"] < summary["score"]
    database.engine.dispose()
    assert client.get(HISTORY).json() == [second, summary]
    monkeypatch.setattr(RULES, "version", "future")
    assert client.get(path).json() == original
    assert client.get(path + "/pdf").content == pdf.content
    other = path.replace("0142", "0143")
    assert client.get(other).status_code == client.get(other + "/pdf").status_code == 404
    assert client.delete(path).status_code == client.put(path, json={}).status_code == 405
    for query in ("UPDATE assessments SET score=0", "DELETE FROM assessments"):
        with pytest.raises(IntegrityError, match="immutable"), database.engine.begin() as connection:
            connection.execute(text(query))


def test_draft_pdf_is_read_only_and_handles_long_notes(client):
    body = request_body(client)
    body["evidence"]["training"] = "Z" * 1990 + " end note"
    response = client.post(BASE + "/assessment/pdf", json=body)
    assert response.status_code == 200
    pages = PdfReader(BytesIO(response.content)).pages
    assert len(pages) >= 3
    content = " ".join(page.extract_text() for page in pages)
    assert "DRAFT" in content and "end note" in content and "£5,000,000" in content
    assert client.get(HISTORY).json() == []


def test_no_client_score_or_stale_version(client):
    body = request_body(client)
    for path in (HISTORY, BASE + "/assessment/pdf"):
        assert client.post(path, json=body | {"score": 1}).status_code == 422
        assert client.post(path, json=body | {"version": "outdated"}).status_code == 409
        assert client.post(path, json=body | {"answers":{"mfa":"Invalid"}}).status_code == 422
    assert client.get(HISTORY).json() == []
    assert client.get("/api/businesses/nonexistent/assessments").status_code == 404
