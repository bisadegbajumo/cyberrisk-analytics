import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine

from app import main
from app.database import Base, DemoCase


@pytest.fixture
def client(tmp_path, monkeypatch):
    db = create_engine(f"sqlite:///{tmp_path / 'test.sqlite'}")
    monkeypatch.setattr(main, "engine", db)
    with TestClient(main.app) as client:
        yield client
    db.dispose()


def test_missing_schema(client):
    assert client.get("/api/demo").status_code == 503


def test_empty_database_and_sample(client):
    Base.metadata.create_all(main.engine)
    assert client.get("/api/demo").status_code == 404
    with main.engine.begin() as conn:
        conn.execute(DemoCase.__table__.insert(), dict(
            reference="TEST", name="Synthetic", industry="Retail",
            revenue=1000000, employees=25, incidents=0, cover=500000,
        ))
    response = client.get("/api/demo")
    assert response.status_code == 200
    assert response.json()["synthetic"] is True
    assert response.json()["reference"] == "TEST"
