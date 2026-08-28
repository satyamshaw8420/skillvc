#!/usr/bin/env node
/**
 * SkillSignal Sessions — token server (Node, ZERO dependencies).
 *
 * Secret SIRF yahan rehta hai — frontend kabhi nahi dekhta.
 * Reads .env.server (ya process env) → LIVEKIT_URL / LIVEKIT_API_KEY / LIVEKIT_API_SECRET
 *
 * Run:
 *   node token-server.mjs            (port 8002)
 *   PORT=9000 node token-server.mjs  (custom port)
 *
 * Test:
 *   curl "http://localhost:8002/health"
 *   curl "http://localhost:8002/token?room=SS-TEST-TEST&name=Dr.+Kavita+Nair"
 */

import { createHmac, randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

/* ---------------- env loading (.env.server, no dotenv needed) ---------------- */

function loadEnvFile(file) {
  try {
    const txt = readFileSync(file, "utf8");
    for (const line of txt.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) {
        process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
      }
    }
  } catch {
    /* file optional — env vars bhi chalenge */
  }
}

loadEnvFile(join(__dirname, ".env.server"));
loadEnvFile(join(__dirname, ".env"));

const LIVEKIT_URL = process.env.LIVEKIT_URL ?? "";
const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY ?? "";
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET ?? "";
const PORT = Number(process.env.PORT || 8002);
const TOKEN_TTL = 3600; // 1h — Step 14 mein auto-renew hook hai

/* ---------------- LiveKit JWT (HS256, official claim shape) ---------------- */

const b64url = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");

function issueToken(room, identity, name) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url({ alg: "HS256", typ: "JWT" });
  const payload = b64url({
    iss: LIVEKIT_API_KEY,
    sub: identity,
    name,
    nbf: now,
    exp: now + TOKEN_TTL,
    jti: randomBytes(12).toString("hex"),
    video: {
      room_join: true,
      room,
      can_publish: true,
      can_subscribe: true,
      can_publish_data: true,
    },
  });
  const sig = createHmac("sha256", LIVEKIT_API_SECRET)
    .update(`${header}.${payload}`)
    .digest("base64url");
  return `${header}.${payload}.${sig}`;
}

/* ---------------- HTTP server + CORS ---------------- */

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function sendJson(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...CORS_HEADERS });
  res.end(JSON.stringify(body));
}

const server = createServer((req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, CORS_HEADERS);
    res.end();
    return;
  }
  if (req.method !== "GET") return sendJson(res, 405, { error: "GET only" });

  const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);

  if (url.pathname === "/health") {
    const ok = Boolean(LIVEKIT_URL && LIVEKIT_API_KEY && LIVEKIT_API_SECRET);
    return sendJson(res, ok ? 200 : 500, {
      ok,
      service: "skillsignal-token-server",
      livekitUrl: ok ? LIVEKIT_URL : undefined,
    });
  }

  if (url.pathname === "/token") {
    if (!(LIVEKIT_URL && LIVEKIT_API_KEY && LIVEKIT_API_SECRET)) {
      return sendJson(res, 500, {
        error: "LIVEKIT_URL / LIVEKIT_API_KEY / LIVEKIT_API_SECRET missing — .env.server check karo.",
      });
    }
    const room = (url.searchParams.get("room") ?? "").trim();
    const name = (url.searchParams.get("name") ?? "Guest").trim().slice(0, 48);
    if (!room) return sendJson(res, 400, { error: "room query param required." });

    const token = issueToken(room, name, name);
    return sendJson(res, 200, { token, url: LIVEKIT_URL });
  }

  sendJson(res, 404, { error: "Not found. Try /health or /token?room=...&name=..." });
});

server.listen(PORT, () => {
  const configured = Boolean(LIVEKIT_URL && LIVEKIT_API_KEY && LIVEKIT_API_SECRET);
  console.log("");
  console.log("  SkillSignal token server");
  console.log(`  ▸ http://localhost:${PORT}/health`);
  console.log(`  ▸ http://localhost:${PORT}/token?room=SS-TEST-TEST&name=Rahul`);
  if (configured) {
    console.log(`  ▸ LiveKit: ${LIVEKIT_URL}`);
    console.log("  ✓ Secrets loaded — token issuance ON");
  } else {
    console.log("  ✗ Secrets MISSING — .env.server mein LIVEKIT_URL / LIVEKIT_API_KEY / LIVEKIT_API_SECRET daalo");
  }
  console.log("");
});
