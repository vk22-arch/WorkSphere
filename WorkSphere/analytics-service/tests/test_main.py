from fastapi.testclient import TestClient
from app.main import app, API_KEY

client = TestClient(app)

def test_health():
    assert client.get("/health").json()["status"] == "ok"

def test_summary_requires_key():
    response = client.post("/analytics/summary", json=[{"status":"DONE"}])
    assert response.status_code == 401

def test_summary():
    response = client.post("/analytics/summary", headers={"x-internal-api-key": API_KEY},
                           json=[{"status":"DONE"}, {"status":"TODO"}])
    assert response.status_code == 200
    assert response.json()["total"] == 2
