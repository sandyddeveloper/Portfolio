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
from starlette.applications import Starlette
from starlette.middleware.cors import CORSMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse, StreamingResponse
from starlette.routing import Route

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
            pass


@asynccontextmanager
async def lifespan(_app: Starlette):
    global BOTS, http_client
    BOTS = load_bots()
    http_client = httpx.AsyncClient(
        timeout=httpx.Timeout(connect=2.5, read=OLLAMA_TIMEOUT_SEC, write=3.0, pool=2.0)
    )
    asyncio.create_task(warmup_models())
    yield
    if http_client:
        await http_client.aclose()


def enforce_rate_limit(request: Request) -> JSONResponse | None:
    client_ip = request.client.host if request.client else "unknown"
    now = time.monotonic()
    bucket = RATE_BUCKETS[client_ip]
    while bucket and now - bucket[0] > 60.0:
        bucket.popleft()
    if len(bucket) >= RATE_LIMIT_PER_MIN:
        return JSONResponse({"detail": "Rate limit exceeded"}, status_code=429)
    bucket.append(now)
    return None


async def health(_request: Request) -> JSONResponse:
    return JSONResponse({"status": "ok", "bots": list(BOTS.keys())})


async def chat_with_bot(request: Request):
    # 1. API Key auth
    if API_KEY and request.headers.get("x-api-key") != API_KEY:
        return JSONResponse({"detail": "Invalid or missing API key"}, status_code=401)

    # 2. Rate limiting
    rate_err = enforce_rate_limit(request)
    if rate_err is not None:
        return rate_err

    bot_id = request.path_params.get("bot_id", "")
    bot = BOTS.get(bot_id)
    if not bot:
        return JSONResponse({"detail": f"Unknown bot '{bot_id}'"}, status_code=404)

    if not http_client:
        return JSONResponse({"detail": "HTTP client not ready"}, status_code=503)

    try:
        payload = await request.json()
    except Exception:
        return JSONResponse({"detail": "Invalid JSON body"}, status_code=400)

    message = str(payload.get("message", "")).strip()
    if not message or len(message) > 600:
        return JSONResponse({"detail": "Message must be 1-600 chars"}, status_code=400)

    raw_history = payload.get("history") or []
    history = [
        {"role": item["role"], "content": str(item["content"])[:800]}
        for item in raw_history[-4:]
        if isinstance(item, dict)
        and item.get("role") in ("user", "assistant")
        and item.get("content")
    ]

    # 3. Serve cached response instantly when history is empty
    cache_key = (bot_id, message.lower())
    if not history and cache_key in RESPONSE_CACHE:
        cached_at, cached_reply = RESPONSE_CACHE[cache_key]
        if time.monotonic() - cached_at < CACHE_TTL_SEC:
            async def cached_stream() -> AsyncGenerator[bytes, None]:
                yield cached_reply.encode("utf-8")

            return StreamingResponse(cached_stream(), media_type="text/plain; charset=utf-8")

    messages = [{"role": "system", "content": bot["system_prompt"]}]
    messages.extend(history)
    messages.append({"role": "user", "content": message})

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
                yield b"AI server timed out or Ollama is busy."
        finally:
            if collected and not history:
                RESPONSE_CACHE[cache_key] = (time.monotonic(), "".join(collected))

    return StreamingResponse(token_stream(), media_type="text/plain; charset=utf-8")


app = Starlette(
    routes=[
        Route("/health", health, methods=["GET"]),
        Route("/v1/chat/{bot_id}", chat_with_bot, methods=["POST"]),
    ],
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)
