import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine

from app import database
from app.main import app

URL = "/api/businesses"
PROFILE = dict(
    name="Synthetic Clinic", industry="Healthcare", country="Ireland",
    employees=20, revenue=5_000_000_000, incidents=3, claims=1,
    incident_notes="Resolved", claim_notes="Paid",
    sensitive_data=[dict(kind="Medical", records=500), dict(kind="Staff", records=20)],
    cloud_providers=["AWS"], dependencies=["Billing"],
    coverage=dict(limit=200000, excess=2500),
)


@pytest.fixture
def client(tmp_path, monkeypatch):
    engine = create_engine(f"sqlite:///{tmp_path / 'profiles.db'}")
    database.Base.metadata.create_all(engine)
    monkeypatch.setattr(database, "engine", engine)
    with TestClient(app) as client:
        yield client
    engine.dispose()


def test_roundtrip_and_isolation(client):
    assert client.get(URL).json() == []
    response = client.post(URL, json=PROFILE)
    assert response.status_code == 201
    first = response.json()
    assert first["synthetic"] is True
    second = client.post(URL, json=PROFILE).json()
    assert second["reference"] != first["reference"]
    path = URL + "/" + first["reference"]
    database.engine.dispose()
    assert client.get(path).json() == first
    updated = dict(PROFILE, coverage=None, claims=0, claim_notes="", name="New name")
    assert client.put(path, json=updated).status_code == 200
    assert client.get(path).json() == dict(updated, reference=first["reference"], synthetic=True)
    assert client.get(URL + "/" + second["reference"]).json() == second
    assert len(client.get(URL).json()) == 2


@pytest.mark.parametrize("invalid", [
    dict(name="  "), dict(employees=0), dict(revenue=-1), dict(incidents=1.3),
    dict(claims=True), dict(coverage=dict(limit=0, excess=0)),
    dict(sensitive_data=[dict(kind="Staff", records=-1)]),
    dict(dependencies=[" "]), dict(revenue=2**53), dict(reference="changed"),
])
def test_invalid_edit_does_not_overwrite(client, invalid):
    original = client.post(URL, json=PROFILE).json()
    path = URL + "/" + original["reference"]
    assert client.put(path, json=PROFILE | invalid).status_code == 422
    assert client.get(path).json() == original


def test_missing_business(client):
    assert client.get(URL + "/absent").status_code == 404
    assert client.put(URL + "/absent", json=PROFILE).status_code == 404


def test_search_paging_and_literal_matches(client):
    for name in ("Alpha Ltd", "Alpha Ltd", "Delta 100%"):
        client.post(URL, json=dict(PROFILE, name=name))
    search = URL + "/search"
    first = client.get(search, params={"q": "ALPHA", "limit": 1}).json()
    second = client.get(search, params={"q": "alpha", "offset": 1}).json()
    assert first["has_more"] and not second["has_more"]
    assert len(second["items"]) == 1
    item = first["items"][0]
    assert set(item) == {"name", "reference"}
    assert item != second["items"][0]
    assert client.get(search, params={"q": item["reference"].lower()}).json()["items"] == [item]
    assert len(client.get(search, params={"q": "%"}).json()["items"]) == 1
    assert client.get(search, params={"q": "absent"}).json()["items"] == []
    assert client.get(search, params={"limit": 51}).status_code == 422
