# Run Uyirotam with Docker

One command starts the website, the server and the database. You don't need an AI key to try it.

## 1. Install
- **Docker Desktop** (Windows / Mac) or Docker Engine with the Compose plugin (Linux): https://docs.docker.com/get-docker/
- **Google Chrome**, for the voice features (speaking and listening).

## 2. Start
```bash
git clone <your-repo-url> uyirotam
cd uyirotam
docker compose up --build
```
- The **first start takes about 5–10 minutes** while it downloads and installs everything. Later starts take under a minute.
- Wait until the log shows `webpack compiled`, then open **http://localhost:3000**.

## 3. Two-minute check
1. The main screen loads. With no key, the header shows **"AI key not set"**.
2. Click **Normal Consult** in the Demo Simulator. The chat plays out and the **Clinical & Rx Drawer** opens with labs and medicines.
3. Try **Tanglish Input**, **Noisy OPD Warning**, **Low-Confidence Dosage Check** and **Emergency Triage**.
4. Restart: press `Ctrl+C`, then run `docker compose up` again. Open **History**; the visit is still there.

## 4. Turn on the AI (optional)
```bash
cp .env.example .env
```
(If there is no `.env.example`, just create a new file named `.env` next to `docker-compose.yml`.)

Open `.env` and paste your Emergent universal key:
```
EMERGENT_LLM_KEY=sk-emergent-...
```
Also set `INSTALL_AI=1` in `.env` (it installs the AI library, which adds a few minutes to the build). Then rebuild:
```bash
docker compose up --build -d
```
Reload the page. The header now shows **"AI Live"**. Live translation, the AI Doctor and the doctor suggestions now work.

## 5. Stop, and wipe data on purpose
| What | Command |
|---|---|
| Stop (keeps your saved visits) | `docker compose down` |
| Run in the background | `docker compose up -d` |
| **Delete all saved visits** (cannot be undone) | `docker compose down -v` |

## 6. Common problems
- **"Port is already allocated"**: another app is using 3000. In `.env`, set `FRONTEND_PORT=3100`, then run `docker compose up --build` and open the new port.
- **The mic doesn't work**: browsers only allow the mic on `localhost` or `https://` addresses. Open the app as `http://localhost:3000`, not as an IP address, and click **Allow** when Chrome asks. Live listening works best in Chrome or Edge.
- **No Tamil voice / wrong accent when replaying**: the voices come from your computer. On Windows, go to Settings → Time & language → Speech → Add voices → Tamil. On Mac, go to System Settings → Accessibility → Spoken Content → System voice → Manage voices → Tamil.
- **Still "AI key not set" after adding the key**: check that `.env` sits next to `docker-compose.yml` with no spaces or quotes around the key. Then run `docker compose up -d --force-recreate backend` and reload the page.
- **Page shows "can't reach the server"**: run `docker compose ps`. All three services should be `running`, and the backend should be `healthy`. Check `docker compose logs backend`.
- **The mongo container keeps restarting** (`docker compose logs mongo` mentions AVX): older computers and some VMs can't run MongoDB 7. In `docker-compose.yml`, change `image: mongo:7` to `image: mongo:4.4` and the healthcheck command from `mongosh` to `mongo`, then run `docker compose up` again.
- **The build or the website stops for no clear reason**: give Docker more memory. In Docker Desktop, go to Settings → Resources → Memory and set it to at least 4 GB.

> Uyirotam is an assistive prototype, not a medical device. AI advice must be confirmed by a licensed clinician.
