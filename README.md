# Uyirottam (உயிரோட்டம்)

A voice-first clinical translator and prescription assistant for India. A rural Tamil-speaking patient talks; the doctor hears and reads clinical English (or Hindi / Malayalam), replies, and the patient hears Tamil back. Symptoms, lab tests and medicines are pulled out of the conversation into a ticket with sun/moon dosing icons.

**Theme:** Healthcare access. **Core flow:** speak, translate, doctor replies, prescription ticket.

## How to run it (for judges)

You need **Docker** (Docker Desktop on Windows / Mac, or Docker Engine with the Compose plugin on Linux) and **Google Chrome** or Edge.

```bash
git clone https://github.com/bhari0314-source/Uyirottam
cd Uyirottam
docker compose up --build
```

1. **The first start takes about 5–10 minutes** (it downloads and builds everything). Later starts take under a minute.
2. Wait until the log shows `webpack compiled`.
3. Open **http://localhost:3000**. The app is the only port exposed.

**No API key, no `.env` file and no setup are needed.** Without a key the header shows "AI key not set" and the app runs in demo mode.

### Two-minute check
1. The main screen loads.
2. In the **Demo Simulator** bar, click **Normal Consult**. The patient and doctor messages play one after the other in audio and text, then the **Clinical & Rx Drawer** opens with symptoms, lab tests and medicines.
3. Try **Tanglish Input**, **Noisy OPD Warning**, **Low-Confidence Dosage Check** and **Emergency Triage**.
4. Click **History**. Visits are saved in MongoDB and survive a restart (`Ctrl+C`, then `docker compose up`).

### Voice and the AI key
- **Without a key** the mic still works: Chrome's built-in speech recognition transcribes the Tamil and shows the text, marked "AI key not set — not translated". The scripted demos show the full flow end to end.
- **With a key** you get live translation, the AI Doctor and doctor suggestions. Copy `.env.example` to `.env`, then set:
  ```
  EMERGENT_LLM_KEY=your-key
  INSTALL_AI=1
  ```
  and run `docker compose up --build` again. The header changes to "AI Live".
- Browsers only allow the mic on `http://localhost:3000` or an `https://` address. Open the app as `localhost`, click **Allow** when Chrome asks, and use Chrome or Edge.
- Tamil playback uses voices installed on the computer. If you hear no Tamil voice, see the troubleshooting section in [DOCKER.md](DOCKER.md).

### If something goes wrong
- **"port is already allocated":** something else uses port 3000. Set `FRONTEND_PORT=3100` in `.env` and open that port.
- **Mongo keeps restarting** (AVX in `docker compose logs mongo`): on an old CPU, follow the `mongo:4.4` note in [DOCKER.md](DOCKER.md).
- **Build stops for no clear reason:** give Docker at least 4 GB of memory.
- More in [DOCKER.md](DOCKER.md).

## What it depends on
- **Speech recognition and playback:** the browser's built-in Web Speech API (no key needed, Chrome / Edge; Chrome sends the audio to Google for transcription). If it fails, the user can type Tamil / Tanglish instead.
- **Translation, extraction, AI Doctor:** one LLM called through the Emergent universal key. If it is slow, costly or down, the app falls back to the scripted demo flow and tells the user "AI key not set" or "AI processing failed".
- **Storage:** MongoDB, run by Docker Compose.

## Stack
React (Create React App + Tailwind) frontend, FastAPI backend, MongoDB. The frontend dev server proxies `/api` to the backend, so only port 3000 is needed.

```
frontend/   React app (UI, speech, demo scenarios)
backend/    FastAPI API (consultations, AI translate / doctor endpoints)
docker-compose.yml   mongo + backend + frontend
```

## How it was built
Built during the hackathon with AI assistance (Emergent), then reviewed, tested and fixed by me.

> Assistive prototype. It is not medical advice or a certified medical device, and AI output must be confirmed by a licensed clinician.
