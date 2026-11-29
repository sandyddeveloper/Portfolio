# Mobile Multi-Bot Ollama Gateway (FastAPI)

Lightweight Python FastAPI server designed to run on an Android phone (via Termux) in front of Ollama.
One server can power **multiple bots for multiple websites** (`bots.json`), with API key auth, rate limiting, response caching, model warmup, and a strict 4.5s timeout.

## 1. Setup on Android (Termux)

```bash
# Install dependencies (inside Termux / proot-distro Ubuntu)
pip install -r requirements.txt

# Pull a fast mobile-friendly model (400MB)
ollama pull qwen2.5:0.5b

# Start Ollama locally (keep_alive keeps it warm in RAM)
ollama serve &
```

## 2. Configure `.env`

```bash
cp .env.example .env
# Edit .env and set a strong API_KEY
```

## 3. Run the Python Server

```bash
uvicorn main:app --host 0.0.0.0 --port 8000
```

## 4. Expose Over HTTPS (Cloudflare Tunnel)

```bash
cloudflared tunnel --url http://localhost:8000
```

Copy the generated `https://...trycloudflare.com` URL (or your custom Cloudflare Tunnel domain) into your website's `.env`:

```env
AI_SERVER_URL=https://your-tunnel-url.trycloudflare.com
AI_SERVER_API_KEY=your-strong-secret-key
AI_BOT_ID=portfolio
```

## Adding More Websites / Bots

Add a new entry in `bots.json` (e.g. `"my-shop"`), restart `uvicorn`, and call `POST /v1/chat/my-shop`.
