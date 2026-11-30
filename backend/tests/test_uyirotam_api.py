# Uyirotam backend regression tests: AI status, AI process, consultations CRUD
import os
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')


@pytest.fixture(scope="module")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    return sess


@pytest.fixture(scope="module")
def created_ids():
    ids = []
    yield ids
    for i in ids:
        requests.delete(f"{BASE_URL}/api/consultations/{i}")


# Health / AI status
def test_root(s):
    r = s.get(f"{BASE_URL}/api/")
    assert r.status_code == 200
    assert "message" in r.json()


def test_ai_status(s):
    r = s.get(f"{BASE_URL}/api/ai/status")
    assert r.status_code == 200
    assert r.json()["available"] is True


# Consultations CRUD
def test_create_get_consultation(s, created_ids):
    r = s.post(f"{BASE_URL}/api/consultations", json={"title": "TEST_consult"})
    assert r.status_code == 200
    d = r.json()
    assert "_id" not in d
    assert d["title"] == "TEST_consult"
    assert d["messages"] == []
    assert d["ticket"] == {"labs": [], "medications": [], "symptoms": []}
    created_ids.append(d["id"])
    g = s.get(f"{BASE_URL}/api/consultations/{d['id']}")
    assert g.status_code == 200
    assert g.json()["title"] == "TEST_consult"


def test_create_default_title(s, created_ids):
    r = s.post(f"{BASE_URL}/api/consultations", json={})
    assert r.status_code == 200
    d = r.json()
    created_ids.append(d["id"])
    assert d["title"].startswith("Consultation ")


def test_update_consultation_persist(s, created_ids):
    cid = created_ids[0]
    payload = {
        "emergency": True,
        "doctor_language": "Hindi",
        "messages": [{"id": "m1", "role": "patient", "originalText": "வயிறு வலி"}],
        "ticket": {"labs": ["CBC"], "medications": [{"name": "Pantoprazole", "dose": "40mg", "timing_code": "1-0-0"}], "symptoms": []},
    }
    r = s.put(f"{BASE_URL}/api/consultations/{cid}", json=payload)
    assert r.status_code == 200
    assert r.json()["emergency"] is True
    g = s.get(f"{BASE_URL}/api/consultations/{cid}").json()
    assert g["doctor_language"] == "Hindi"
    assert g["messages"][0]["originalText"] == "வயிறு வலி"
    assert g["ticket"]["labs"] == ["CBC"]
    assert g["title"] == "TEST_consult"


def test_list_consultations(s, created_ids):
    r = s.get(f"{BASE_URL}/api/consultations")
    assert r.status_code == 200
    items = r.json()
    ids = [i["id"] for i in items]
    assert created_ids[0] in ids
    item = next(i for i in items if i["id"] == created_ids[0])
    assert item["message_count"] == 1
    assert item["emergency"] is True


def test_get_404(s):
    r = s.get(f"{BASE_URL}/api/consultations/does-not-exist-xyz")
    assert r.status_code == 404


def test_put_404(s):
    r = s.put(f"{BASE_URL}/api/consultations/does-not-exist-xyz", json={"title": "x"})
    assert r.status_code == 404


def test_delete_then_404(s):
    c = s.post(f"{BASE_URL}/api/consultations", json={"title": "TEST_del"}).json()
    d = s.delete(f"{BASE_URL}/api/consultations/{c['id']}")
    assert d.status_code == 200
    assert s.get(f"{BASE_URL}/api/consultations/{c['id']}").status_code == 404


# AI process (live LLM)
def test_ai_process_tanglish_patient(s):
    r = s.post(f"{BASE_URL}/api/ai/process", json={
        "text": "Doctor, enakku stomach la romba pain, BP um high ah irukku",
        "role": "patient",
    }, timeout=90)
    assert r.status_code == 200
    d = r.json()
    assert d["ok"] is True, d
    assert isinstance(d["clinical_english"], str) and d["clinical_english"]
    assert isinstance(d["patient_tamil"], str) and d["patient_tamil"]
    assert isinstance(d["symptoms"], list) and len(d["symptoms"]) >= 1


def test_ai_process_staff_rx(s):
    r = s.post(f"{BASE_URL}/api/ai/process", json={
        "text": "Order CBC. Start Pantoprazole 40mg once daily morning before food for 5 days.",
        "role": "staff",
    }, timeout=90)
    assert r.status_code == 200
    d = r.json()
    assert d["ok"] is True, d
    assert any("CBC" in l.upper() for l in d.get("lab_orders", []))
    assert any("pantoprazole" in m["name"].lower() for m in d.get("medications", []))


def test_ai_process_validation(s):
    r = s.post(f"{BASE_URL}/api/ai/process", json={"role": "patient"})
    assert r.status_code == 422
