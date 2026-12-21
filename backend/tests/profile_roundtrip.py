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
            url = path + "/questionnaire"
            draft = {"answers": payload["answers"], "evidence": payload["evidence"]}
            assert client.put(url, json=draft).status_code == 200
            database.engine.dispose()
            saved_draft = client.get(url).json()
            assert saved_draft == draft
            result = client.post(path + "/assessment", json=saved_draft["answers"])
            assert result.status_code == 200, result.text
            archive = path + "/assessments"
            review = dict(**saved_draft, profile=saved.json(), version=result.json()["version"])
            for mfa in ("Partial", "Implemented"):
                review["answers"]["mfa"] = mfa
                response = client.post(archive, json=review)
                assert response.status_code == 201, response.text
            history = client.get(archive).json()
            snapshots = [client.get(archive + "/" + row["id"]).json() for row in history]
            print(json.dumps({
                "evidence": saved_draft["evidence"],
                "profile": client.get(path).json(),
                "assessment": result.json(),
                "history": history,
                "snapshots": snapshots,
            }))
        database.engine.dispose()


if __name__ == "__main__":
    roundtrip()
