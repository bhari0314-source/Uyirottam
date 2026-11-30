# AI Doctor endpoint tests (POST /api/ai/doctor)
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
URL = f"{BASE_URL}/api/ai/doctor"
KEYS = ["needs_more_info", "reply_en", "reply_ta", "followup_questions", "home_care",
        "otc_medicines", "warning_signs", "urgency", "clinician"]


def _post(payload):
    return requests.post(URL, json=payload, timeout=90)


def _check_shape(d):
    assert d.get("ok") is True, d
    for k in KEYS:
        assert k in d, f"missing {k}"
    assert d["urgency"] in ("routine", "see_doctor_soon", "emergency")
    for k in ("likely_conditions", "labs", "medications", "notes"):
        assert k in d["clinician"]


# Vague message -> follow-up questions
def test_vague_needs_more_info():
    r = _post({"history": [{"role": "patient", "text": "I have abdominal pain."}],
               "session_id": "TEST_doc1"})
    assert r.status_code == 200
    d = r.json()
    _check_shape(d)
    assert d["needs_more_info"] is True
    assert 1 <= len(d["followup_questions"]) <= 2
    q = d["followup_questions"][0]
    assert q["en"] and q["ta"]
    assert isinstance(d["reply_ta"], str) and d["reply_ta"]


# Enough detail -> advice lists filled
def test_detailed_gives_advice():
    hist = [
        {"role": "patient", "text": "I have abdominal pain."},
        {"role": "ai_doctor", "text": "How long have you had it? Do you have fever?"},
        {"role": "patient", "text": "Stomach pain for two days after eating oily food. No fever, no vomiting, "
                                    "I am 35 years old, male, no other illness, not taking any medicines."},
    ]
    r = _post({"history": hist, "session_id": "TEST_doc2"})
    assert r.status_code == 200
    d = r.json()
    _check_shape(d)
    assert d["needs_more_info"] is False
    assert len(d["home_care"]) > 0
    assert len(d["otc_medicines"]) > 0
    assert len(d["warning_signs"]) > 0
    assert d["otc_medicines"][0]["name"]
    assert len(d["clinician"]["likely_conditions"]) > 0


# Red flag -> emergency
def test_red_flag_emergency():
    hist = [{"role": "patient", "text": "I am 60 years old, severe crushing chest pain spreading to left arm, "
                                        "sweating heavily for 30 minutes, I have diabetes."}]
    d = _post({"history": hist}).json()
    _check_shape(d)
    assert d["urgency"] == "emergency"


def test_empty_history_400():
    r = _post({"history": []})
    assert r.status_code == 400


def test_missing_history_422():
    r = _post({"doctor_language": "English"})
    assert r.status_code == 422
