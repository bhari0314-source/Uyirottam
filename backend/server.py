import asyncio
import json
import re
import uuid
from contextlib import suppress
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, List, Optional

import os
import logging

from fastapi import FastAPI, APIRouter, HTTPException, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING, DESCENDING, IndexModel
from pydantic import BaseModel, Field, ConfigDict

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '').strip()
GEMINI_API_KEY = os.environ.get('GEMINI_API_KEY', '').strip()
HAS_AI_KEY = bool(GEMINI_API_KEY or EMERGENT_LLM_KEY)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

INDEXES: dict[str, list[IndexModel]] = {
    "consultations": [
        IndexModel([("id", ASCENDING)], name="id", unique=True),
        IndexModel([("updated_at", DESCENDING)], name="updated_at_desc"),
    ],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:
                logger.error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)


app = FastAPI(title="Uyirotam API")
api_router = APIRouter(prefix="/api")


# ----------------------------- Models -----------------------------
class ConsultationCreate(BaseModel):
    title: Optional[str] = None


class ConsultationUpdate(BaseModel):
    model_config = ConfigDict(extra="ignore")
    title: Optional[str] = None
    doctor_language: Optional[str] = None
    patient_dialect: Optional[str] = None
    emergency: Optional[bool] = None
    messages: Optional[List[dict]] = None
    ticket: Optional[dict] = None


class AIProcessRequest(BaseModel):
    text: str
    role: str = "patient"              # 'patient' or 'staff'
    doctor_language: str = "English"
    patient_dialect: str = "Tamil (Regional)"
    session_id: Optional[str] = None


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# ----------------------------- Health -----------------------------
@api_router.get("/")
async def root():
    return {"message": "Uyirotam API running", "ai_available": HAS_AI_KEY}


@api_router.get("/ai/status")
async def ai_status():
    return {"available": HAS_AI_KEY}

# ----------------------------- Consultations -----------------------------
@api_router.post("/consultations")
async def create_consultation(payload: ConsultationCreate):
    doc = {
        "id": str(uuid.uuid4()),
        "title": payload.title or f"Consultation {datetime.now(timezone.utc).strftime('%d %b %H:%M')}",
        "doctor_language": "English",
        "patient_dialect": "Tamil (Regional)",
        "emergency": False,
        "messages": [],
        "ticket": {"labs": [], "medications": [], "symptoms": []},
        "created_at": now_iso(),
        "updated_at": now_iso(),
    }
    await db.consultations.insert_one(dict(doc))
    doc.pop("_id", None)
    return doc


@api_router.get("/consultations")
async def list_consultations(limit: int = Query(50, ge=1, le=200)):
    cursor = db.consultations.find(
        {},
        {"_id": 0, "id": 1, "title": 1, "emergency": 1, "updated_at": 1, "created_at": 1, "messages": 1},
    ).sort("updated_at", -1).limit(limit)
    items = await cursor.to_list(limit)
    summaries = []
    for it in items:
        msgs = it.get("messages", []) or []
        summaries.append({
            "id": it["id"],
            "title": it.get("title"),
            "emergency": it.get("emergency", False),
            "message_count": len(msgs),
            "updated_at": it.get("updated_at"),
            "created_at": it.get("created_at"),
        })
    return summaries


@api_router.get("/consultations/{consult_id}")
async def get_consultation(consult_id: str):
    doc = await db.consultations.find_one({"id": consult_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Consultation not found")
    return doc


@api_router.put("/consultations/{consult_id}")
async def update_consultation(consult_id: str, payload: ConsultationUpdate):
    update = {k: v for k, v in payload.model_dump(exclude_none=True).items()}
    if not update:
        update = {}
    update["updated_at"] = now_iso()
    result = await db.consultations.update_one({"id": consult_id}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Consultation not found")
    doc = await db.consultations.find_one({"id": consult_id}, {"_id": 0})
    return doc


@api_router.delete("/consultations/{consult_id}")
async def delete_consultation(consult_id: str):
    await db.consultations.delete_one({"id": consult_id})
    return {"ok": True}


# ----------------------------- AI translation / extraction -----------------------------
LANG_CODE = {"English": "English", "Hindi": "Hindi", "Malayalam": "Malayalam"}

SYSTEM_PROMPT = (
    "You are Uyirotam, a clinical voice translation and extraction engine for a Tamil hospital. "
    "You bridge rural Tamil-speaking patients and urban clinicians. You understand Tamil regional "
    "dialects (Madurai, Kongu/Coimbatore, Tirunelveli, Chennai), rural idioms, and Tanglish "
    "(English medical words inside Tamil grammar). Return STRICT JSON only, no markdown, no prose."
)


def build_prompt(req: AIProcessRequest) -> str:
    doc_lang = LANG_CODE.get(req.doctor_language, "English")
    return (
        f"The speaker role is: {req.role}.\n"
        f"Doctor's language: {doc_lang}. Patient dialect: {req.patient_dialect}.\n"
        f"Utterance: \"\"\"{req.text}\"\"\"\n\n"
        "Produce a JSON object with EXACTLY these keys:\n"
        "{\n"
        '  "clinical_english": string,   // clean clinical English of the utterance\n'
        f'  "doctor_language_text": string, // utterance rendered in {doc_lang}\n'
        '  "patient_tamil": string,      // simple spoken Tamil for a rural patient to hear\n'
        '  "symptoms": [ {"label_en": string, "label_ta": string, "icon": string} ],\n'
        '  "lab_orders": [ string ],\n'
        '  "medications": [ {"name": string, "dose": string, "timing_code": string, "food": string, "note_ta": string} ],\n'
        '  "alerts": [ {"text": string, "severity": "warning"|"critical"} ],\n'
        '  "low_confidence": [ {"word": string, "options": [string], "question_ta": string} ],\n'
        '  "emergency": boolean,\n'
        '  "confidence": number,         // 0..1 recognition confidence\n'
        '  "dialect": string             // detected dialect if patient, else ""\n'
        "}\n"
        "icon must be one of: stomach, fever, dizziness, chest, breath, headache, diabetes, "
        "bloodpressure, cough, pain, general.\n"
        "timing_code uses morning-afternoon-night pattern like '1-0-0' or 'SOS'. "
        "food is 'Before Food', 'After Food' or ''.\n"
        "If the speaker is the patient, lab_orders and medications are usually empty. "
        "If the speaker is staff/doctor, extract any labs and medications dictated. "
        "Flag low_confidence only for genuinely ambiguous dosages, body parts or durations. "
        "Return only the JSON."
    )


def extract_json(raw: str) -> dict:
    raw = raw.strip()
    # Strip code fences if present
    fence = re.search(r"```(?:json)?\s*(.*?)```", raw, re.DOTALL)
    if fence:
        raw = fence.group(1).strip()
    start = raw.find("{")
    end = raw.rfind("}")
    if start != -1 and end != -1:
        raw = raw[start:end + 1]
    return json.loads(raw)

async def call_llm(system_message: str, user_prompt: str, session_id: str) -> str:
    if GEMINI_API_KEY:
        import litellm
        resp = await litellm.acompletion(
            model="gemini/gemini-2.5-flash",
            api_key=GEMINI_API_KEY,
            messages=[
                {"role": "system", "content": system_message},
                {"role": "user", "content": user_prompt},
            ],
        )
        return resp.choices[0].message.content

    from emergentintegrations.llm.chat import LlmChat, UserMessage
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message=system_message,
    ).with_model("openai", "gpt-5.4")
    resp = await chat.send_message(UserMessage(text=user_prompt))
    return resp if isinstance(resp, str) else str(resp)


@api_router.post("/ai/process")
async def ai_process(req: AIProcessRequest):
    if not HAS_AI_KEY:
        return {"ok": False, "reason": "ai_key_not_set",
                "message": "AI key not set — live translation is unavailable. Use the Demo Simulator."}
    try:
        raw = await call_llm(SYSTEM_PROMPT, build_prompt(req), req.session_id or str(uuid.uuid4()))
        data = extract_json(raw)
        data["ok"] = True
        return data
    except Exception as exc:
        logger.exception("ai_process failed")
        return {"ok": False, "reason": "ai_error", "message": f"AI processing failed: {exc}"}



class DoctorTurn(BaseModel):
    role: str
    text: str


class AIDoctorRequest(BaseModel):
    history: List[DoctorTurn]
    doctor_language: str = "English"
    patient_dialect: str = "Tamil (Regional)"
    session_id: Optional[str] = None


DOCTOR_SYSTEM = (
    "You are the AI Doctor inside Uyirotam, an assistive triage helper for rural Tamil-speaking "
    "patients in a Tamil Nadu hospital. Speak kindly and simply, like a village doctor. You are not a "
    "replacement for a licensed clinician. Return STRICT JSON only, no markdown, no prose."
)


def build_doctor_prompt(req: AIDoctorRequest) -> str:
    convo = "\n".join(f"{t.role.upper()}: {t.text}" for t in req.history[-14:])
    return (
        f"Patient dialect: {req.patient_dialect}. Clinician language: {req.doctor_language}.\n"
        f"Conversation so far (PATIENT = patient, STAFF = human clinician, AI_DOCTOR = you):\n{convo}\n\n"
        "Respond to the patient's latest message. If key details needed for safe advice are missing "
        "(duration, fever, severity, age, pregnancy, existing illness/medicines) and you have NOT already "
        "asked about them, set needs_more_info=true and ask at most 2 short questions; leave advice lists empty. "
        "Otherwise give advice. Patient-facing medicines must be common over-the-counter only "
        "(e.g. paracetamol, ORS, antacid) with standard adult doses. Prescription medicines and lab tests go "
        "ONLY in the clinician section. If any red-flag sign is present set urgency='emergency'.\n"
        "Return JSON with EXACTLY these keys:\n"
        "{\n"
        '  "needs_more_info": boolean,\n'
        '  "reply_en": string,  // what the AI doctor says to the patient, in plain English (2-4 sentences)\n'
        '  "reply_ta": string,  // same reply in simple spoken Tamil for a rural patient\n'
        '  "followup_questions": [ {"en": string, "ta": string} ],\n'
        '  "home_care": [ {"en": string, "ta": string} ],\n'
        '  "otc_medicines": [ {"name": string, "dose": string, "timing_code": string, "food": string, "note_ta": string} ],\n'
        '  "warning_signs": [ {"en": string, "ta": string} ],  // when to go to hospital immediately\n'
        '  "urgency": "routine"|"see_doctor_soon"|"emergency",\n'
        '  "clinician": {\n'
        '     "likely_conditions": [ string ],\n'
        '     "labs": [ string ],\n'
        '     "medications": [ {"name": string, "dose": string, "timing_code": string, "food": string, "note_ta": string} ],\n'
        '     "notes": string\n'
        "  }\n"
        "}\n"
        "timing_code uses morning-afternoon-night like '1-0-1' or 'SOS'. food is 'Before Food', 'After Food' or ''. "
        "When needs_more_info is true, the clinician section may still list likely conditions. Return only the JSON."
    )


@api_router.post("/ai/doctor")
async def ai_doctor(req: AIDoctorRequest):
    if not HAS_AI_KEY:
        return {"ok": False, "reason": "ai_key_not_set", "message": "AI key not set — AI doctor is unavailable."}
    if not req.history:
        raise HTTPException(status_code=400, detail="history is required")
    try:
        sid = f"doctor-{req.session_id or uuid.uuid4()}-{uuid.uuid4()}"
        raw = await call_llm(DOCTOR_SYSTEM, build_doctor_prompt(req), sid)
        data = extract_json(raw)
        data["ok"] = True
        return data
    except Exception as exc:
        logger.exception("ai_doctor failed")
        return {"ok": False, "reason": "ai_error", "message": f"AI doctor failed: {exc}"}



app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def start_index_build():
    app.state.index_task = asyncio.create_task(ensure_indexes())


@app.on_event("shutdown")
async def shutdown_db_client():
    app.state.index_task.cancel()
    with suppress(asyncio.CancelledError):
        await app.state.index_task
    client.close()
