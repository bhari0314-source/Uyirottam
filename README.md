# Uyirottam (உயிரோட்டம்)

A voice-first clinical translator and prescription assistant for India. A rural Tamil-speaking patient talks; the doctor hears and reads clinical English (or Hindi / Malayalam), replies, and the patient hears Tamil back. Symptoms, lab tests and medicines are pulled out of the conversation into a ticket with sun/moon dosing icons.

**Theme:** Healthcare access. **Core flow:** speak, translate, doctor replies, prescription ticket.

> This is a hackathon prototype, not a medical device. It is not medical advice, and anything it produces must be checked by a licensed clinician. See [Known limitations](#known-limitations).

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
2. In the **Demo Simulator** bar, click **Normal Consult**. The patient and doctor messages play one after the other in audio and text, then the **Clinical & Rx Drawer** opens with symptoms, lab tests and medicines. This is the core flow, end to end.
3. The other buttons (**Tanglish Input**, **Noisy OPD Warning**, **Low-Confidence Dosage Check**, **Emergency Triage**) each show one feature on its own. They are single patient messages, so they have no doctor reply.
4. Switch **Patient View / Clinician View** to see the same conversation from each side.
5. Click **History**. Visits are saved in MongoDB and survive a restart (`Ctrl+C`, then `docker compose up`).

### Voice and the AI key
- **Without a key** the mic still works: Chrome's built-in speech recognition transcribes the Tamil and shows the text, marked "AI key not set — not translated". The scripted demos show the full flow end to end.
- **With a key** you get live translation, the AI Doctor and doctor suggestions. Copy `.env.example` to `.env`, then set:
  ```
  GEMINI_API_KEY=your-gemini-key   # or EMERGENT_LLM_KEY=your-emergent-key
  INSTALL_AI=1
  ```
  and run `docker compose up --build` again. The header changes to "AI Live".
- Browsers only allow the mic on `http://localhost:3000` or an `https://` address. Open the app as `localhost`, click **Allow** when Chrome asks, and use Chrome or Edge.
- **Audio language:** Clinician View speaks in the doctor's language (English). Patient View speaks Tamil. Tamil audio needs a Tamil voice on the computer, see the limitations below.

### If something goes wrong
- **"port is already allocated":** something else uses port 3000. Set `FRONTEND_PORT=3100` in `.env` and open that port.
- **Mongo keeps restarting** (AVX in `docker compose logs mongo`): on an old CPU, follow the `mongo:4.4` note in [DOCKER.md](DOCKER.md).
- **Build stops for no clear reason:** give Docker at least 4 GB of memory.
- More in [DOCKER.md](DOCKER.md).

### Local run
- https://www.youtube.com/watch?v=x7AmDAw4nPE ↗

## Known limitations

These are the gaps I know about. I would rather list them than have you find them.

**Voice**
- **No Tamil voice, no Tamil audio.** Playback uses the voices installed on the computer. If none is installed, the browser reads the Tamil text with its default (English) voice, so it sounds wrong. The app does not warn about this yet. On Windows, add one under Settings → Time & Language → Speech, or try Microsoft Edge, which often offers Tamil voices.
- **Without a key, voice is transcription only.** Translation, symptom extraction and the AI Doctor all need the LLM key. The judges' run has no key, so the live voice flow is shown in my demo video, and the scripted demos show the rest.
- **Chrome and Edge only.** Speech recognition does not exist in Firefox, and in Chrome the audio is sent to Google to be transcribed. The mic also needs `localhost` or `https`.
- **Recognition accuracy is not measured.** I have not tested it across Tamil dialects, accents, noisy rooms or real patients. Misheard words can change the meaning. The Low-Confidence prompt asks about unclear dosages, but it only catches what the model flags.

**AI output**
- **Confidence scores are not measured accuracy.** In the scripted demos they are fixed numbers. In live mode they are the model's own estimate.
- **No clinical checking.** The app does not check medicines against a drug database, for interactions, allergies, age or pregnancy. Suggested labs, medicines and doses come from an LLM and may be wrong or incomplete. The red-flag alerts and the emergency banner are aids, not triage.
- **The Rx ticket is simulated.** "Hospital Portal Ticket" and "Lab + Pharmacy routed" are shown in the app and saved with the visit. Nothing is sent to a real hospital, lab or pharmacy system.
- **The demo scenarios are scripted.** They are fixed dialogues written for the demo, not model output.

**Languages**
- Patient side is Tamil only (five dialect options). Doctor side is English, Hindi or Malayalam. Other Indian languages are not supported.

**Privacy and security**
- **No login, no accounts, no encryption.** Consultations are saved in MongoDB with no access control, and the API lets anyone who can reach it list, read and delete them. That is acceptable for a local demo, but not for real patient data. A real deployment would need authentication, encryption, consent and data-protection compliance.
- With a key, the conversation text is sent to the LLM provider.

**Engineering**
- **Docker runs the development server**, not an optimised production build, so startup is slow and the app is not tuned for load.
- **A public live link, if given, is demo-mode only.** It is the frontend with no backend, so History and live AI are off there.
- Single clinician and single patient per session. Not built for a busy outpatient department.
- Tested on Chrome on Windows and in headless Chromium on Linux. Not tested on mobile browsers, tablets or screen readers.

## What it depends on
- **Speech recognition and playback:** the browser's built-in Web Speech API (no key needed, Chrome / Edge; Chrome sends the audio to Google for transcription). If it fails, the user can type Tamil / Tanglish instead.
- **Translation, extraction, AI Doctor:** one LLM called through the Emergent universal key. If it is slow, costly or down, the app falls back to the scripted demo flow and tells the user "AI key not set" or "AI processing failed".
- **Storage:** MongoDB, run by Docker Compose.

## Potential research directions
- **At-home triage:** A potential at home medical assistant was tested but not built into the final product. If the user is in dire need they can assess what exactly they are going through to decide what they should do.
- <img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/4255bb0a-dc6b-463a-a9af-15817bfbea1f" />
- <img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/0779ba16-45ec-4bb1-80d4-e54638433bec" />
- <img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/647cc400-9e1e-4b91-8b5c-43077e294a76" />
- A QR scan code based treatment can also be tried wherein the doctor knows the patient history without going through repeatedly and be known via the app

## Sample runs
- <img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/fd4e3955-4934-49ce-8c17-a4db2bb1c5d5" />
- <img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/4aa3ba78-1727-400e-84ca-347aa632a844" />
- <img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/31fb0fa9-4f44-4193-a755-e3818b3db364" />
- <img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/a404afa2-1106-4584-9233-0a12b51333ef" />

## Stack
React (Create React App + Tailwind) frontend, FastAPI backend, MongoDB. The frontend dev server proxies `/api` to the backend, so only port 3000 is needed.

```
frontend/   React app (UI, speech, demo scenarios)
backend/    FastAPI API (consultations, AI translate / doctor endpoints)
docker-compose.yml   mongo + backend + frontend
```

## How it was built
Built during the hackathon with AI assistance (Emergent), then reviewed, tested and fixed by me.
