import { NextRequest } from "next/server";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const isBlurEnabled = process.env.enable_blur?.trim().toLowerCase() !== "false";
const isHireEnabled = process.env.enable_hire?.trim().toLowerCase() !== "false";
const isOnlineMode = process.env.enable_ai_online?.trim().toLowerCase() === "true";

function getDeterministicReply(query: string): string | null {
  const q = query.toLowerCase().trim();

  if (/\b(education|degree|college|bca|graduate|qualification)\b/.test(q)) {
    return "Santhosh is a **BCA Graduate (2024)** specializing in full-stack and backend software engineering.";
  }

  if (/\b(skill|tech|stack|language|framework|tool)\b/.test(q)) {
    return "Santhosh's core stack includes **Python, Django, DRF, FastAPI, PostgreSQL, Redis, Celery**, and frontend technologies like **Next.js, React, TypeScript, and Tailwind CSS**, along with **OpenCV, PyTorch**, and basic **React Native & Docker**.";
  }

  if (/\b(experience|work|company|datamoo|shiash|job|intern)\b/.test(q)) {
    return "Santhosh currently works as a **Full Stack Developer at datamoo.ai (2026–Present)**. Previously, he was a **Software Developer Intern at datamoo.ai (Dec 2025–Apr 2026)** and a **Python Developer Intern at Shiash Info Solutions (Apr 2024–Oct 2024)**.";
  }

  if (/\b(project|built|shipped|work|portfolio)\b/.test(q)) {
    const p1 = isBlurEnabled
      ? "a confidential WealthTech & Direct Mutual Fund backend"
      : "Ebony E-Direct (WealthTech & Direct Mutual Fund backend)";
    const p2 = isBlurEnabled
      ? "a confidential AI Facial Recognition & Geo-Verified Workforce platform"
      : "FaceViz (AI Facial Recognition & Geo-Verified Workforce platform)";
    return `At datamoo.ai, Santhosh built: (1) **${p1}**, (2) **${p2}** with a Google Forms-style dynamic form builder and role-based dashboard, and (3) **Industrial CCTV Attendance & Productivity** using OpenCV, InsightFace, ONNX, and PyTorch.`;
  }

  if (/\b(contact|reach|email|linkedin|github|connect|hire)\b/.test(q)) {
    const actionText = isHireEnabled
      ? "use the **Hire Me** button at the top right"
      : "use the **Connect** button at the top right";
    return `You can ${actionText} to send a direct note, or connect on **LinkedIn** (linkedin.com/in/santhoshraj-dev) and **GitHub** (github.com/sandyddeveloper).`;
  }

  return null;
}

function getOfflineFallback(query: string): string {
  const matched = getDeterministicReply(query);
  if (matched) return matched;
  return "I'm **F.I.R.D.A.Y**, Santhosh's portfolio assistant! Ask me about his **skills**, **experience at datamoo.ai**, **featured projects**, **BCA 2024 education**, or how to **connect**.";
}

export async function GET() {
  if (!isOnlineMode) {
    return Response.json({ online: true, mode: "local" });
  }

  const aiServerUrl = process.env.AI_SERVER_URL?.trim().replace(/\/+$/, "");
  if (!aiServerUrl) {
    return Response.json({ online: false, mode: "unconfigured" });
  }

  try {
    const res = await fetch(`${aiServerUrl}/health`, {
      signal: AbortSignal.timeout(2000),
      cache: "no-store",
    });
    return Response.json({ online: res.ok, mode: res.ok ? "mobile" : "offline" });
  } catch {
    return Response.json({ online: false, mode: "offline" });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      message?: string;
      history?: ChatMessage[];
    };

    const message = (body.message ?? "").trim();
    if (!message) {
      return new Response("Please enter a message.", { status: 400 });
    }

    // When enable_ai_online=false, use local testing/offline data only
    if (!isOnlineMode) {
      return new Response(getOfflineFallback(message), {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "X-Chat-Source": "offline-data",
        },
      });
    }

    // When enable_ai_online=true, strictly use the live Mobile Python + Ollama AI Server (no testing data)
    const aiServerUrl = process.env.AI_SERVER_URL?.trim().replace(/\/+$/, "");
    const aiApiKey = process.env.AI_SERVER_API_KEY?.trim() ?? "";
    const botId = process.env.AI_BOT_ID?.trim() || "portfolio";

    if (!aiServerUrl) {
      return new Response("AI server URL is not configured.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);

    try {
      const upstream = await fetch(
        `${aiServerUrl}/v1/chat/${encodeURIComponent(botId)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(aiApiKey ? { "X-API-Key": aiApiKey } : {}),
          },
          body: JSON.stringify({
            message: message.slice(0, 600),
            history: (body.history ?? []).slice(-4),
          }),
          signal: controller.signal,
        }
      );

      clearTimeout(timeoutId);

      if (!upstream.ok || !upstream.body) {
        return new Response("Live AI server returned an error or is offline.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }

      return new Response(upstream.body, {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-cache",
          "X-Chat-Source": "mobile-ollama",
        },
      });
    } catch {
      clearTimeout(timeoutId);
      return new Response("Live AI server timed out or is unreachable.", {
        status: 504,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }
  } catch {
    return new Response("Unable to process request.", { status: 400 });
  }
}
