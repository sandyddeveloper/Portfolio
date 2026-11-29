import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      email?: string;
      note?: string;
    };

    const email = (body.email ?? "").trim();
    const note = (body.note ?? "").trim();

    if (!note) {
      return NextResponse.json(
        { ok: false, error: "Message note is required." },
        { status: 400 }
      );
    }

    const senderLabel = email || "Anonymous visitor";
    const formattedText = `📩 New Portfolio Message\n\nFrom: ${senderLabel}\nMessage:\n${note}`;

    const tasks: Promise<{ channel: string; ok: boolean }>[] = [];

    // 1. Telegram Bot API
    const tgToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const tgChatId = process.env.TELEGRAM_CHAT_ID?.trim();
    if (tgToken && tgChatId) {
      tasks.push(
        fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: tgChatId,
            text: formattedText,
          }),
          signal: AbortSignal.timeout(4500),
        })
          .then((r) => ({ channel: "telegram", ok: r.ok }))
          .catch(() => ({ channel: "telegram", ok: false }))
      );
    }

    // 2. F.R.I.D.A.Y. Android App Webhook (/api/notify in EmbeddedServer.kt)
    const fridayUrl = process.env.FRIDAY_APP_URL?.trim().replace(/\/+$/, "");
    const fridayToken = process.env.FRIDAY_PHONEBOX_TOKEN?.trim();
    if (fridayUrl) {
      tasks.push(
        fetch(`${fridayUrl}/api/notify`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(fridayToken ? { "X-PhoneBox-Token": fridayToken } : {}),
          },
          body: JSON.stringify({
            title: `Portfolio Note from ${senderLabel}`,
            body: note.slice(0, 500),
            level: "info",
            vibrate: true,
            highPriority: true,
          }),
          signal: AbortSignal.timeout(4500),
        })
          .then((r) => ({ channel: "friday", ok: r.ok }))
          .catch(() => ({ channel: "friday", ok: false }))
      );
    }

    const results = await Promise.all(tasks);
    return NextResponse.json({
      ok: true,
      delivered: results,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
