"""
BB-Terminal — Translation Microservice
Runs on port 6902. Accepts POST /translate with {text, target_lang}
and returns {translated} using MyMemory free REST API (no key required).

All results are cached in memory for the process lifetime to avoid
duplicate API calls when the user switches tabs or refreshes.

Start with:  .venv\Scripts\uvicorn translate-server:app --host 127.0.0.1 --port 6902
"""

from __future__ import annotations
import hashlib, asyncio
from functools import lru_cache
from typing import Literal

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="BB-Terminal Translation", docs_url=None, redoc_url=None)

# In practice all requests arrive from the Vite proxy (server-to-server),
# so CORS is not strictly needed — but allow both hostnames defensively.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173",
                   "http://localhost:5174", "http://127.0.0.1:5174"],
    allow_methods=["POST", "GET"],
    allow_headers=["Content-Type"],
)

# ── In-memory translation cache (hash → translated string) ────────────────────
_cache: dict[str, str] = {}
_lock = asyncio.Lock()

MyMemory_URL = "https://api.mymemory.translated.net/get"

class TranslateRequest(BaseModel):
    text: str
    target_lang: Literal["ar", "en"] = "ar"

class TranslateResponse(BaseModel):
    translated: str
    cached: bool = False


async def _call_mymemory(text: str, langpair: str) -> str:
    """Call MyMemory free translation API. Max 500 chars per request."""
    # MyMemory limit is 500 chars; split at sentence boundaries if needed
    if len(text) <= 500:
        chunks = [text]
    else:
        # Split on '. ' boundaries, keeping chunks under 500 chars
        sentences = text.replace(". ", ".|").split("|")
        chunks, current = [], ""
        for s in sentences:
            if len(current) + len(s) > 490:
                if current:
                    chunks.append(current.strip())
                current = s
            else:
                current += (" " if current else "") + s
        if current:
            chunks.append(current.strip())

    translated_parts: list[str] = []
    async with httpx.AsyncClient(timeout=8.0) as client:
        for chunk in chunks:
            if not chunk.strip():
                continue
            resp = await client.get(
                MyMemory_URL,
                params={"q": chunk, "langpair": langpair},
            )
            resp.raise_for_status()
            data = resp.json()
            if data.get("responseStatus") == 200:
                translated_parts.append(data["responseData"]["translatedText"])
            else:
                # Fallback: keep original chunk if translation fails
                translated_parts.append(chunk)

    return " ".join(translated_parts)


@app.post("/translate", response_model=TranslateResponse)
async def translate(req: TranslateRequest) -> TranslateResponse:
    if not req.text or not req.text.strip():
        return TranslateResponse(translated="", cached=True)

    # Return original immediately if already English
    if req.target_lang == "en":
        return TranslateResponse(translated=req.text, cached=True)

    cache_key = hashlib.md5(f"{req.target_lang}:{req.text}".encode()).hexdigest()

    async with _lock:
        if cache_key in _cache:
            return TranslateResponse(translated=_cache[cache_key], cached=True)

    langpair = f"en|{req.target_lang}"
    try:
        result = await _call_mymemory(req.text, langpair)
    except Exception as exc:
        # Graceful fallback — return original text rather than crashing the UI
        raise HTTPException(status_code=502, detail=f"Translation upstream error: {exc}")

    async with _lock:
        _cache[cache_key] = result

    return TranslateResponse(translated=result)


@app.get("/health")
async def health() -> dict:
    return {"status": "ok", "cache_entries": len(_cache)}
