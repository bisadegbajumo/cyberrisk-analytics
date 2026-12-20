"""Receive a frontend test payload on stdin and return the persisted profile."""

import json
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

from fastapi.testclient import TestClient
from sqlalchemy import create_engine

from app import database
from app.main import app


def roundtrip():
    with TemporaryDirectory() as tmp:
        database.engine = create_engine(f"sqlite:///{Path(tmp) / 'test.db'}")
        database.Base.metadata.create_all(database.engine)
        with TestClient(app) as client:
            payload = json.load(sys.stdin)
            saved = client.post("/api/businesses", json=payload["profile"])
            assert saved.status_code == 201, saved.text
            database.engine.dispose()
            path = "/api/businesses/" + saved.json()["reference"]
            result = client.post(path + "/assessment", json=payload["answers"])
            assert result.status_code == 200, result.text
            print(json.dumps({"profile": client.get(path).json(), "assessment": result.json()}))
        database.engine.dispose()


if __name__ == "__main__":
    roundtrip()
