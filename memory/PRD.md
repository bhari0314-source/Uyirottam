# Uyirotam (உயிரோட்டம்) — Product Requirements & Build Log

## Original problem statement
A responsive, voice-first web app: a real-time clinical voice translator & prescription assistant
bridging rural Tamil-speaking patients and urban multispecialty hospital staff. Dual-view
(Patient / Clinician), bilingual live chat with replay audio, mic bar with waveform, clinical &
prescription drawer (hospital ticket), dosage verification with sun/moon icons, demo simulator bar,
edge cases (noise banner, low-confidence amber clarify, Tanglish), emergency triage. Palette: teal
#0D9488, white, slate #0F172A, amber #F59E0B, red for emergencies. Built for the Wispr HackOS
hackathon (Round 2 = GitHub + Docker handoff).

## Architecture
- **Frontend**: React 19 (CRA/craco), Tailwind + shadcn/ui, lucide-react, sonner. Browser
  SpeechSynthesis (TTS) + SpeechRecognition (STT). Fonts: Sora (display), Figtree (body),
  Noto Sans Tamil (Tamil).
- **Backend**: FastAPI + Motor (MongoDB). Endpoints under `/api`.
- **AI**: Emergent LLM (`EMERGENT_LLM_KEY`, model `openai/gpt-5.4`) for translation, Tanglish
  parsing, symptom/lab/medication extraction, clinical alerts, low-confidence flagging. Degrades
  gracefully to "AI key not set" when absent; scripted demo works keyless.
- **Round 2**: `docker-compose.yml` (frontend + backend + mongo), `.env.example`. App starts and
  shows its main screen with no secret keys.

## User personas
- Rural Tamil patient (regional dialects, rural idioms) — oversized, icon-led, audio-first UI.
- Urban clinician / lab tech / pharmacist (English/Hindi/Malayalam, clinical terms, Tanglish) —
  dense EHR-grade UI.

## Core requirements (static)
- Dual-view toggle; header language dropdowns + emergency triage toggle.
- Live bilingual chat feed, replay audio on every bubble.
- Bottom mic bar (waveform + push-to-talk + manual text fallback).
- Clinical & Prescription drawer → hospital portal ticket (labs + Rx timing codes).
- Dosage verification (sun/moon/food icons, Tamil playback).
- Demo simulator: Normal Consult, Tanglish, Noisy OPD, Low-Confidence, Emergency Triage.
- Edge cases: noise banner, amber low-confidence clarify, Tanglish parsing.
- Saved consultations persisting across refresh.

## Implemented (2026-11-29) — MVP complete
- Full dual-view UI, header controls, bilingual chat feed, replay audio (context-aware TTS).
- Mic bar with waveform, browser STT, manual input fallback; confirmation chime.
- All 5 demo scenarios with staggered scripted playback.
- Prescription drawer + hospital ticket, dosage verify modal (sun/moon icons), print ticket.
- Noise banner, low-confidence amber clarify flow, emergency triage banner + toggle.
- Live AI translation/extraction (Emergent LLM) with graceful keyless fallback.
- Consultations persist (MongoDB), History list + reopen, lazy creation (no empty records).
- Backend: 12/12 pytest pass; frontend e2e 100% (testing agent iteration_1).

## Implemented (2026-11-29) — AI Doctor
- POST /api/ai/doctor (Emergent LLM, stateless; full chat history sent each call).
- Patient messages typed or spoken live get an automatic AI Doctor reply in English and Tamil. It asks 1-2
  follow-up questions when details are missing. Otherwise it gives home care, common OTC medicines, warning
  signs and an urgency badge.
- Clinician-only "AI suggestions for the doctor" panel: likely conditions, labs and prescription medicines,
  with an "Add to Rx ticket" action and a dismiss button. State is stored on the message, so it persists.
- Demo and staff messages do not trigger the AI doctor. Tests: iteration_2 passed 17/17 backend, frontend all.

## Implemented (2026-11-29) — Tamil Advice Slip
- "தமிழ் குறிப்பு · Print slip" button on AI Doctor bubbles that have advice. It opens a large-print Tamil slip
  with an urgency pill, the reply, home care, medicines with morning/afternoon/night picture slots showing
  the dose, food timing, red warning signs and a disclaimer. Lives in src/lib/tamilSlip.jsx (renderToStaticMarkup).
- Tests: iteration_3 passed. Afterwards the slot labels were changed to show the dose and food mapping became explicit.

## Implemented (2026-11-29) — Docker run guide (Phase 1)
- Added backend/Dockerfile (python:3.11-slim, extra pip index for emergentintegrations) and frontend/Dockerfile
  (node:22, yarn start, works even without yarn.lock), plus .dockerignore files that keep .env out of images.
- docker-compose.yml: mongo:7 (healthcheck, named volume mongo_data, not exposed) -> backend (healthcheck) -> frontend.
  FRONTEND_PORT/BACKEND_PORT overrides; an empty EMERGENT_LLM_KEY means AI is off.
- Root .env.example, DOCKER.md (install, start, 2-minute check, AI key, stop/wipe, troubleshooting), README.
- Not yet run in Docker anywhere. The user tests it locally (Phase 2 = fixes from that run). Static review is in iteration_4.

## Backlog
- Docker Phase 2: fixes from the user's test run; optional production build of the website. Phase 3: automatic Docker build check on push.
- P1: consultation history search; exportable PDF; Hindi/Malayalam doctor voices fully exercised;
  save-on-beforeunload for the last message.
- P2: multi-turn clarification memory; confidence tuning + review step; more symptom libraries.
- P3: Wispr Flow streaming API for Tamil ASR; neural Tamil TTS; real hospital/lab/pharmacy routing;
  clinician & patient accounts.

## Notes
- No authentication in the MVP (single shared workspace).
- Assistive prototype — not medical advice / not a certified device (disclaimer shown in drawer).
