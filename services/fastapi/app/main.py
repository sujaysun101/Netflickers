from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import time
from contextlib import asynccontextmanager
from typing import Any, Dict, List, Optional

from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .cache import FeedCache
from .data import INITIAL_ITEMS
from .recommender import build_embedding, rank_feed

AUTH_SECRET = os.environ.get("AUTH_SECRET")
if not AUTH_SECRET:
    raise RuntimeError("AUTH_SECRET environment variable is required")
cache = FeedCache()

# In-memory primary store (backed by PostgreSQL + pgvector when DATABASE_URL is configured)
STORE_ITEMS: List[Dict[str, Any]] = [
    {**it, "commentList": list(it.get("commentList", []))} for it in INITIAL_ITEMS
]
TELEMETRY: Dict[str, Dict[str, Dict[str, Any]]] = {}


def _b64_enc(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64_dec(data: str) -> bytes:
    pad = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + pad)


def sign_token(payload: Dict[str, Any], ttl_sec: int = 60 * 60 * 24 * 7) -> str:
    header = _b64_enc(json.dumps({"alg": "HS256", "typ": "JWT"}).encode())
    body_obj = {**payload, "exp": int(time.time()) + ttl_sec}
    body = _b64_enc(json.dumps(body_obj).encode())
    sig = hmac.new(AUTH_SECRET.encode(), f"{header}.{body}".encode(), hashlib.sha256).digest()
    return f"{header}.{body}.{_b64_enc(sig)}"


def verify_token(token: str) -> Optional[Dict[str, Any]]:
    try:
        header, body, sig = token.split(".")
        expected = hmac.new(
            AUTH_SECRET.encode(), f"{header}.{body}".encode(), hashlib.sha256
        ).digest()
        if not hmac.compare_digest(_b64_dec(sig), expected):
            return None
        payload = json.loads(_b64_dec(body).decode())
        if payload.get("exp", 0) < int(time.time()):
            return None
        return payload
    except Exception:
        return None


def get_optional_user(authorization: Optional[str] = Header(default=None)) -> Optional[Dict[str, Any]]:
    if not authorization or not authorization.startswith("Bearer "):
        return None
    return verify_token(authorization[7:].strip())


def require_user(user: Optional[Dict[str, Any]] = Depends(get_optional_user)) -> Dict[str, Any]:
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")
    return user


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await cache.connect()
    yield


app = FastAPI(
    title="Netflickers API",
    version="2.0.0",
    description="High-throughput FastAPI + Redis + pgvector short-form video feed & telemetry engine",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGIN", "*").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class LoginRequest(BaseModel):
    email: str
    name: Optional[str] = None


class FeedRequest(BaseModel):
    userId: str = "guest"
    preferences: Dict[str, Any] = Field(default_factory=dict)
    kind: str = "all"
    query: str = ""
    genre: str = "all"
    limit: int = 20
    offset: int = 0


class WatchTelemetryRequest(BaseModel):
    userId: str = "guest"
    clipId: str
    completionPct: float = Field(ge=0.0, le=100.0)
    rewatchCount: int = Field(default=0, ge=0)
    watchMs: int = Field(default=0, ge=0)


class EngageRequest(BaseModel):
    action: str


class CommentRequest(BaseModel):
    text: str
    author: Optional[str] = "Guest"


class CreateItemRequest(BaseModel):
    title: str
    description: str = ""
    videoUrl: str
    hlsUrl: Optional[str] = None
    thumbnailUrl: Optional[str] = None
    kind: str = "flick"
    source: str = "FlickR"
    genre: Optional[str] = "General"
    tags: List[str] = Field(default_factory=list)


def _filter_items(items: List[Dict[str, Any]], kind: str, query: str, genre: str) -> List[Dict[str, Any]]:
    out = []
    q = query.strip().lower()
    g = genre.strip().lower()
    for it in items:
        if kind and kind != "all" and it.get("kind") != kind:
            continue
        if g and g != "all" and str(it.get("genre") or "").lower() != g:
            continue
        if q:
            hay = " ".join(
                [
                    it.get("title", ""),
                    it.get("description", ""),
                    it.get("source", ""),
                    it.get("genre") or "",
                    *it.get("tags", []),
                    it.get("user", {}).get("name", ""),
                ]
            ).lower()
            if q not in hay:
                continue
        out.append(it)
    return out


@app.get("/")
async def root():
    return {
        "service": "netflickers-fastapi",
        "version": "2.0.0",
        "cache": cache.backend_name,
        "docs": "/docs",
        "frontend": "http://localhost:3000",
    }


@app.get("/health")
async def health():
    return {
        "ok": True,
        "service": "netflickers-fastapi",
        "cache": cache.backend_name,
        "items": len(STORE_ITEMS),
    }


@app.post("/api/auth/login")
async def login(body: LoginRequest):
    email = body.email.strip().lower()
    if "@" not in email:
        raise HTTPException(status_code=400, detail="Valid email is required")
    display = (body.name or "").strip() or email.split("@")[0]
    user = {
        "id": f"user-{hashlib.sha1(email.encode()).hexdigest()[:10]}",
        "email": email,
        "name": display,
        "avatar": f"https://api.dicebear.com/9.x/thumbs/svg?seed={display}",
    }
    return {"token": sign_token(user), "user": user}


@app.get("/api/auth/me")
async def me(user: Dict[str, Any] = Depends(require_user)):
    return {"user": user}


@app.get("/api/clips")
async def get_clips(q: str = Query(default=""), genre: str = Query(default="all")):
    return _filter_items(STORE_ITEMS, "clip", q, genre)


@app.get("/api/flicks")
async def get_flicks(q: str = Query(default=""), genre: str = Query(default="all")):
    return _filter_items(STORE_ITEMS, "flick", q, genre)


@app.get("/api/feed")
async def get_feed(
    kind: str = Query(default="all"),
    q: str = Query(default=""),
    genre: str = Query(default="all"),
    userId: str = Query(default="guest"),
):
    filtered = _filter_items(STORE_ITEMS, kind, q, genre)
    seen = await cache.get_seen(userId)
    ranked = rank_feed(filtered, {}, TELEMETRY.get(userId, {}), seen)
    await cache.store_ranked_feed(userId, [(it["id"], it["score"]) for it in ranked])
    return {"items": ranked, "cache": cache.backend_name}


@app.post("/api/feed")
async def post_feed(body: FeedRequest, user: Optional[Dict[str, Any]] = Depends(get_optional_user)):
    uid = user["id"] if user else body.userId
    filtered = _filter_items(STORE_ITEMS, body.kind, body.query, body.genre)
    seen = await cache.get_seen(uid)
    ranked = rank_feed(filtered, body.preferences, TELEMETRY.get(uid, {}), seen)
    await cache.store_ranked_feed(uid, [(it["id"], it["score"]) for it in ranked])
    sliced = ranked[body.offset : body.offset + body.limit]
    return {"items": sliced, "total": len(ranked), "cache": cache.backend_name}


@app.post("/api/telemetry/watch")
async def record_watch_telemetry(
    body: WatchTelemetryRequest, user: Optional[Dict[str, Any]] = Depends(get_optional_user)
):
    uid = user["id"] if user else body.userId
    await cache.mark_seen(uid, body.clipId)

    user_tel = TELEMETRY.setdefault(uid, {})
    prev = user_tel.get(body.clipId, {"completion_pct": 0.0, "rewatch_count": 0, "watch_ms": 0})
    user_tel[body.clipId] = {
        "completion_pct": max(float(prev["completion_pct"]), body.completionPct),
        "rewatch_count": int(prev["rewatch_count"]) + body.rewatchCount,
        "watch_ms": int(prev["watch_ms"]) + body.watchMs,
    }
    return {"ok": True, "telemetry": user_tel[body.clipId]}


@app.post("/api/items/{item_id}/engage")
async def engage_item(item_id: str, body: EngageRequest):
    item = next((it for it in STORE_ITEMS if it["id"] == item_id), None)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    if body.action == "like":
        item["likes"] += 1
        item["engagement"] = min(100, item["engagement"] + 1)
    elif body.action == "unlike":
        item["likes"] = max(0, item["likes"] - 1)
    elif body.action == "share":
        item["shares"] += 1
        item["engagement"] = min(100, item["engagement"] + 1)
    elif body.action == "watchFull":
        item["views"] += 1
        item["engagement"] = min(100, item["engagement"] + 2)

    return {"item": item}


@app.post("/api/items/{item_id}/comments", status_code=201)
async def add_comment(
    item_id: str,
    body: CommentRequest,
    user: Optional[Dict[str, Any]] = Depends(get_optional_user),
):
    item = next((it for it in STORE_ITEMS if it["id"] == item_id), None)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    text = body.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Comment text is required")

    comment = {
        "id": f"cm-{int(time.time() * 1000)}",
        "author": user["name"] if user else (body.author or "Guest"),
        "text": text,
        "createdAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }
    item["commentList"].insert(0, comment)
    item["comments"] += 1
    return {"comment": comment, "comments": item["comments"]}


@app.post("/api/items", status_code=201)
async def create_item(body: CreateItemRequest, user: Dict[str, Any] = Depends(require_user)):
    kind = "clip" if body.kind == "clip" else "flick"
    new_item = {
        "id": f"{'c' if kind == 'clip' else 'f'}-{int(time.time() * 1000)}",
        "kind": kind,
        "title": body.title.strip(),
        "description": body.description.strip(),
        "hlsUrl": (body.hlsUrl or "").strip() or body.videoUrl.strip(),
        "videoUrl": body.videoUrl.strip(),
        "thumbnailUrl": (body.thumbnailUrl or "").strip()
        or "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=720&h=1280&fit=crop",
        "duration": 30,
        "views": 1,
        "likes": 0,
        "comments": 0,
        "shares": 0,
        "source": body.source,
        "uploadDate": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "tags": body.tags,
        "engagement": 75,
        "recency": 1.0,
        "genre": body.genre or "General",
        "embedding": build_embedding(body.tags, body.genre),
        "user": {
            "id": user["id"],
            "name": user["name"],
            "avatar": user["avatar"],
            "followers": 1,
        },
        "commentList": [],
    }
    STORE_ITEMS.insert(0, new_item)
    return {"item": new_item}
