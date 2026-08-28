"""
SkillSignal Sessions — LiveKit token endpoint (Step 3).

Secrets SIRF server-side env mein rakho:
    LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET

Run:
    pip install -r requirements.txt
    uvicorn token_server:app --port 8002
    # secrets .env.server se auto-load hote hain (local dev),
    # ya export LIVEKIT_URL=... LIVEKIT_API_KEY=... LIVEKIT_API_SECRET=...

Test:
    curl "http://localhost:8002/token?room=SS-TEST-ROOM&name=Dr.+Kavita+Nair"
"""

import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from livekit.api import AccessToken, VideoGrants

# Local dev: .env.server se secrets load karo (agar python-dotenv installed hai).
# Deploy (Render/Railway) pe plain env vars use hote hain — dotenv optional hai.
try:
    from dotenv import load_dotenv

    load_dotenv(".env.server")
except ImportError:
    pass

app = FastAPI(title="SkillSignal Sessions — token server")

# Demo ke liye CORS open hai. Production mein apne frontend origin se restrict karo:
#   allow_origins=["https://sessions.skillsignal.in"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET"],
    allow_headers=["*"],
)

LIVEKIT_URL = os.environ.get("LIVEKIT_URL", "")
LIVEKIT_API_KEY = os.environ.get("LIVEKIT_API_KEY", "")
LIVEKIT_API_SECRET = os.environ.get("LIVEKIT_API_SECRET", "")


@app.get("/token")
def create_token(room: str, name: str):
    if not (LIVEKIT_API_KEY and LIVEKIT_API_SECRET and LIVEKIT_URL):
        raise HTTPException(
            status_code=500,
            detail="LIVEKIT_URL / LIVEKIT_API_KEY / LIVEKIT_API_SECRET env vars missing.",
        )
    room = room.strip()
    name = (name or "Guest").strip()[:48]
    if not room:
        raise HTTPException(status_code=400, detail="room query param required.")

    token = (
        AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET)
        .with_identity(name)
        .with_name(name)
        .with_grants(
            VideoGrants(
                room_join=True,
                room=room,
                can_publish=True,
                can_subscribe=True,
                can_publish_data=True,
            )
        )
        .with_ttl(3600)  # 1 ghanta — Step 14 mein auto-renew hook hoga
        .to_jwt()
    )
    return {"token": token, "url": LIVEKIT_URL}


@app.get("/health")
def health():
    configured = bool(LIVEKIT_API_KEY and LIVEKIT_API_SECRET and LIVEKIT_URL)
    return {"ok": configured, "service": "skillsignal-token-server"}
