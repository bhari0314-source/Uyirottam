# Uyirotam: Docker Run Guide

A one-page guide, plus small fixes to the Docker setup, so that Uyirotam starts on any laptop with one command.
The Docker setup has not been run yet. The user tests it on their own machine; nothing is run or checked in this workspace.

## Who it's for
- The Round 2 hackathon judges and teammates who clone the GitHub repo and need the app running fast.
- The project owner, who does the first test run.

## Core features and experience
- **One command:** `docker compose up` starts the website, the server and the database together.
- **No key needed to start:** a fresh run with no `.env` file opens the main screen. All demo buttons work, and the header shows that AI is off.
- **AI turns on with a key:** after an AI key is added to `.env` and the app restarts, live translation, the AI Doctor and the doctor suggestions work.
- **Saved visits persist:** consultations survive a restart (`docker compose down` then `up`). They are wiped only if the user deliberately deletes the database volume.
- **The run guide (`DOCKER.md`, linked from the README) covers:**
  1. What to install: Docker Desktop, and Chrome for the voice features.
  2. How to start, which address to open (e.g. `http://localhost:3000`) and roughly how long the first start takes.
  3. A 2-minute check list: the main screen loads, Normal Consult plays, the drawer opens, and a reopened visit is still there after a restart.
  4. How to add the AI key and restart, and how to tell AI is on (the "AI Live" badge).
  5. How to stop the app, and how to wipe the data on purpose.
  6. Common problems: port already in use, the mic not allowed on a non-localhost address, voices missing for Tamil, and AI still off after adding the key.
- **Docker setup fixes found while writing the guide:**
  - The server image must include the AI library from its own download source.
  - The website must be pointed at the local server address.
  - The containers must start in the right order and wait for the database.
  - An unset AI key must count as "AI off", never as a crash.

## User flow
Clone repo → `docker compose up` → open localhost → run demos (no key) → optionally add key to `.env` → restart → AI Live.

## UI/UX feel
No app screen changes. The guide is plain, numbered and copy-paste friendly, and one screen long where possible.

## Implementation phases
1. **Phase 1 (now):** fix the Docker files as needed, update `.env.example` with clear placeholders and write `DOCKER.md`. There is no in-workspace Docker run.
2. **Phase 2:** apply fixes based on the user's own test run. Optionally add a small production-style build of the website to make it lighter and faster.
3. **Phase 3:** add an automatic Docker build check whenever code is pushed to GitHub. The paused code review stays out of scope until the user asks again.

## Assumptions
- The answer to "is Docker tested?" is no. The files were only written, and this plan does not run them.
- The AI key for a Docker run must be an Emergent universal key. Without one, the app runs in demo-only mode.
- Database data is kept in a named Docker volume so it survives restarts.
- Ports: website 3000, server 8001, database not exposed outside Docker.
- Voice input works on `localhost` in Chrome. Other addresses need https, which the guide notes.
