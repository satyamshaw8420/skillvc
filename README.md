# SkillSignal Sessions

Verified student career platform ke mentorship / practical-verification sessions ke liye
**LiveKit Cloud video + real-time chat** demo — React 18 + Vite + TypeScript + Tailwind v4.

```
┌─────────────┐   GET /token    ┌────────────────┐   HS256 JWT   ┌───────────────┐
│  Frontend   │ ───────────────▶│  Token server  │ ────────────▶ │  LiveKit Cloud │
│ (Vite/React)│                 │ (port 8002)    │  secret yahan  │   (wss://…)    │
└─────────────┘   {token, url}  └────────────────┘               └───────────────┘
```

**Secret (`LIVEKIT_API_SECRET`) kabhi frontend mein nahi jaata** — sirf token server ke paas rehta hai.

## Quick start (2 terminals)

### Terminal 1 — token server (Node, zero dependencies)

```bash
node token-server.mjs
```

Python prefer karo to:

```bash
pip install -r requirements.txt
uvicorn token_server:app --port 8002
```

Secrets `.env.server` se load hote hain (ya process env se — deploy pe wahi use hoga).

Sanity check:

```bash
curl "http://localhost:8002/health"
curl "http://localhost:8002/token?room=SS-TEST-TEST&name=Dr.+Kavita+Nair"
```

### Terminal 2 — frontend

```bash
npm install
npm run dev          # http://localhost:3000
```

**Important:** camera/token ke liye app ko `http://localhost:3000` pe kholo.
Agar app kisi HTTPS preview URL pe khuli hai to browser `localhost:8002`
(http) ko *mixed content* ki wajah se block kar deta hai — "Failed to fetch" aayega.

### End-to-end test

1. Lobby pe naam daalo → **Create Session**
2. Pre-flight screen pe camera/mic permission do → **Enter Room**
3. TopBar se **invite link** copy karo → dusre browser tab mein kholo
4. Dono tabs mein video + chat real-time chalega ✅

## Env files

| File           | Kahan use hota hai        | Contents                                     |
| -------------- | ------------------------- | -------------------------------------------- |
| `.env`         | Frontend (Vite)           | `VITE_TOKEN_URL` (+ optional `VITE_LIVEKIT_URL`) |
| `.env.server`  | Token server ONLY         | `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` |

Dono `.gitignore` mein hain — kabhi commit mat karo. Secrets dashboard se time-to-time rotate karo.

## Deploy (Step 16)

1. **Token server** → Render/Railway (free). Env vars wahan set karo
   (`LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`).
2. **Frontend** → Vercel/Netlify. Build env: `VITE_TOKEN_URL=https://<token-server-url>`.
3. HTTPS verify karo — camera ke liye mandatory hai.

## Structure

```
src/
├── services/    roomService (codes/token) · chatService (transcript mirror) · proctorService (Step 12)
├── hooks/       useRoomConfig · useTimer · useClipboard
├── components/  VideoGrid · ParticipantTile · ControlBar · ChatDrawer · TopBar ·
│                ParticipantList · DevicePreview · InviteCard · EndSummary · FeedbackForm ·
│                FocusMonitor · Toast · ui (base kit) · AmbientBackground
├── pages/       Lobby · Room
└── context/     SessionContext (identity/theme) · RoomContext (session state)
```
