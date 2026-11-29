import asyncio
import json
import os
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from pathlib import Path
from typing import AsyncGenerator

import httpx
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

load_dotenv()

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434").rstrip("/")
API_KEY = os.getenv("API_KEY", "")
ALLOWED_ORIGINS = [
    o.strip() for o in os.getenv("ALLOWED_ORIGINS", "*").split(",") if o.strip()
]
RATE_LIMIT_PER_MIN = int(os.getenv("RATE_LIMIT_PER_MIN", "20"))
OLLAMA_TIMEOUT_SEC = float(os.getenv("OLLAMA_TIMEOUT_SEC", "4.5"))

BOTS_FILE = Path(__file__).parent / "bots.json"
BOTS: dict[str, dict] = {}
RATE_BUCKETS: dict[str, deque[float]] = defaultdict(deque)
RESPONSE_CACHE: dict[tuple[str, str], tuple[float, str]] = {}
CACHE_TTL_SEC = 300.0

http_client: httpx.AsyncClient | None = None


def load_bots() -> dict[str, dict]:
    if not BOTS_FILE.exists():
        return {}
    return json.loads(BOTS_FILE.read_text(encoding="utf-8"))


async def warmup_models() -> None:
    """Pre-load configured Ollama models into phone RAM on startup."""
    if not http_client:
        return
    unique_models = {cfg.get("model", "qwen2.5:0.5b") for cfg in BOTS.values()}
    for model in unique_models:
        try:
            await http_client.post(
                f"{OLLAMA_URL}/api/generate",
                json={"model": model, "prompt": "", "keep_alive": -1},
                timeout=10.0,
            )
        except Exception:
            # Ollama may still be booting; first request will load it
            pass


@asynccontextmanager
async def lifespan(_app: FastAPI):
    global BOTS, http_client
    BOTS = load_bots()
    http_client = httpx.AsyncClient(
        timeout=httpx.Timeout(connect=2.5, read=OLLAMA_TIMEOUT_SEC, write=3.0, pool=2.0)
    )
    asyncio.create_task(warmup_models())
    yield
    if http_client:
        await http_client.aclose()


app = FastAPI(title="Mobile Multi-Bot Ollama Gateway", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


class ChatMessage(BaseModel):
    role: str = Field(..., pattern="^(user|assistant)$")
    content: str = Field(..., min_length=1, max_length=800)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=600)
    history: list[ChatMessage] = Field(default_factory=list, max_length=6)


def verify_api_key(x_api_key: str | None = Header(default=None)) -> None:
    if API_KEY and x_api_key != API_KEY:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing API key",
        )


def enforce_rate_limit(request: Request) -> None:
    client_ip = request.client.host if request.client else "unknown"
    now = time.monotonic()
    bucket = RATE_BUCKETS[client_ip]
    while bucket and now - bucket[0] > 60.0:
        bucket.popleft()
    if len(bucket) >= RATE_LIMIT_PER_MIN:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded",
        )
    bucket.append(now)


@app.get("/health")
async def health():
    return {"status": "ok", "bots": list(BOTS.keys())}


@app.post("/v1/chat/{bot_id}")
async def chat_with_bot(
    bot_id: str,
    payload: ChatRequest,
    request: Request,
    _: None = Depends(verify_api_key),
):
    enforce_rate_limit(request)

    bot = BOTS.get(bot_id)
    if not bot:
        raise HTTPException(status_code=404, detail=f"Unknown bot '{bot_id}'")

    if not http_client:
        raise HTTPException(status_code=503, detail="HTTP client not ready")

    # Serve cached response instantly when history is empty
    cache_key = (bot_id, payload.message.strip().lower())
    if not payload.history and cache_key in RESPONSE_CACHE:
        cached_at, cached_reply = RESPONSE_CACHE[cache_key]
        if time.monotonic() - cached_at < CACHE_TTL_SEC:
            async def cached_stream() -> AsyncGenerator[bytes, None]:
                yield cached_reply.encode("utf-8")

            return StreamingResponse(cached_stream(), media_type="text/plain; charset=utf-8")

    messages = [{"role": "system", "content": bot["system_prompt"]}]
    for item in payload.history[-4:]:
        messages.append({"role": item.role, "content": item.content})
    messages.append({"role": "user", "content": payload.message})

    ollama_payload = {
        "model": bot.get("model", "qwen2.5:0.5b"),
        "messages": messages,
        "stream": True,
        "keep_alive": -1,
        "options": {
            "num_ctx": int(bot.get("num_ctx", 1024)),
            "num_predict": int(bot.get("max_tokens", 110)),
            "temperature": float(bot.get("temperature", 0.35)),
        },
    }

    async def token_stream() -> AsyncGenerator[bytes, None]:
        collected: list[str] = []
        started = time.monotonic()
        try:
            async with http_client.stream(
                "POST", f"{OLLAMA_URL}/api/chat", json=ollama_payload
            ) as resp:
                resp.raise_for_status()
                async for line in resp.aiter_lines():
                    if time.monotonic() - started > OLLAMA_TIMEOUT_SEC:
                        break
                    if not line:
                        continue
                    data = json.loads(line)
                    token = data.get("message", {}).get("content", "")
                    if token:
                        collected.append(token)
                        yield token.encode("utf-8")
                    if data.get("done"):
                        break
        except Exception:
            if not collected:
                raise HTTPException(
                    status_code=504, detail="Ollama inference timed out or unavailable"
                )
        finally:
            if collected and not payload.history:
                RESPONSE_CACHE[cache_key] = (time.monotonic(), "".join(collected))

    return StreamingResponse(token_stream(), media_type="text/plain; charset=utf-8")
