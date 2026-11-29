"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Bot, Send, X, Sparkles } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const STARTER_PROMPTS = [
  "Skills & Tech",
  "Featured Projects",
  "Experience",
  "Education",
];

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function PortfolioChatbot() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [serverStatus, setServerStatus] = useState<"checking" | "online" | "offline">("checking");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hi! I'm **F.I.R.D.A.Y**, Santhosh's AI assistant. Ask me anything about his **skills**, **datamoo.ai projects**, **experience**, or **education**.",
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const msgCounterRef = useRef<number>(0);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    fetch("/api/chat", { method: "GET" })
      .then((r) => r.json())
      .then((data: { online?: boolean }) => {
        if (!cancelled) {
          setServerStatus(data.online ? "online" : "offline");
        }
      })
      .catch(() => {
        if (!cancelled) setServerStatus("offline");
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isStreaming) return;

    msgCounterRef.current += 1;
    const seq = msgCounterRef.current;

    const userMsg: Message = {
      id: `user-${seq}`,
      role: "user",
      content: trimmed,
    };

    const assistantId = `assistant-${seq}`;
    const historyPayload = messages
      .filter((m) => m.id !== "welcome")
      .slice(-4)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: assistantId, role: "assistant", content: "" },
    ]);
    setInput("");
    setIsStreaming(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, history: historyPayload }),
      });

      if (!res.ok || !res.body) {
        const errorText = await res.text().catch(() => "");
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content:
                    errorText.trim() ||
                    "Live AI server is currently unavailable.",
                }
              : m
          )
        );
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        const snapshot = accumulated;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: snapshot } : m
          )
        );
      }

      if (!accumulated.trim()) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content:
                    "Sorry, I couldn't generate a reply right now. Try asking about Santhosh's skills or projects!",
                }
              : m
          )
        );
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content:
                  "Connection interrupted. Feel free to ask about Santhosh's skills, experience, or projects!",
              }
            : m
        )
      );
    } finally {
      setIsStreaming(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-7 sm:right-7 z-40 select-none">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.95 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className={`mb-3 w-[min(370px,calc(100vw-24px))] rounded-2xl border overflow-hidden backdrop-blur-2xl shadow-2xl flex flex-col ${
              isDark
                ? "bg-[#0b0b10]/95 border-white/10 text-white shadow-[0_20px_60px_rgba(0,0,0,0.85)]"
                : "bg-white/95 border-purple-200 text-slate-900 shadow-[0_20px_60px_rgba(124,58,237,0.18)]"
            }`}
          >
            {/* Chat Header */}
            <div
              className={`flex items-center justify-between px-4 py-3 border-b ${
                isDark ? "border-white/[0.08]" : "border-purple-100"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-white ${
                    isDark ? "bg-[#dc2626]" : "bg-[#7c3aed]"
                  }`}
                >
                  <Bot className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold tracking-tight leading-none">
                    F.I.R.D.A.Y
                  </h3>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        serverStatus === "online"
                          ? "bg-emerald-500 animate-pulse"
                          : serverStatus === "offline"
                          ? "bg-amber-500"
                          : "bg-neutral-400 animate-pulse"
                      }`}
                    />
                    <span
                      className={`text-[10px] font-mono ${
                        isDark ? "text-neutral-400" : "text-slate-500"
                      }`}
                    >
                      {serverStatus === "online"
                        ? "Online • <5s"
                        : serverStatus === "offline"
                        ? "Offline"
                        : "Checking..."}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close chatbot"
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  isDark
                    ? "text-neutral-400 hover:text-white hover:bg-white/10"
                    : "text-slate-500 hover:text-purple-700 hover:bg-purple-50"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages Feed */}
            <div
              ref={scrollRef}
              className="p-3.5 space-y-3 h-[280px] sm:h-[310px] overflow-y-auto text-xs sm:text-[13px] leading-relaxed"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 ${
                      msg.role === "user"
                        ? isDark
                          ? "bg-[#dc2626] text-white rounded-br-sm"
                          : "bg-[#7c3aed] text-white rounded-br-sm"
                        : isDark
                        ? "bg-white/[0.06] border border-white/[0.08] text-neutral-200 rounded-bl-sm"
                        : "bg-purple-50/90 border border-purple-100 text-slate-800 rounded-bl-sm"
                    }`}
                  >
                    {msg.content ? (
                      renderFormattedText(msg.content)
                    ) : (
                      <span className="inline-flex items-center gap-1 opacity-70">
                        <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" />
                        <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:120ms]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:240ms]" />
                      </span>
                    )}
                  </div>
                </div>
              ))}

              {/* Starter Quick-Tap Chips */}
              {messages.length === 1 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono border transition-colors cursor-pointer ${
                        isDark
                          ? "bg-white/[0.04] border-white/10 text-neutral-300 hover:border-red-500/50 hover:text-white"
                          : "bg-white border-purple-200 text-purple-800 hover:border-purple-400"
                      }`}
                    >
                      <Sparkles className="w-2.5 h-2.5 opacity-70" />
                      <span>{prompt}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className={`flex items-center gap-2 p-2.5 border-t ${
                isDark ? "border-white/[0.08]" : "border-purple-100"
              }`}
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about skills, projects..."
                disabled={isStreaming}
                className={`flex-1 px-3 py-2 rounded-xl text-xs sm:text-sm focus:outline-none border transition-colors ${
                  isDark
                    ? "bg-white/[0.04] border-white/10 text-white placeholder-neutral-500 focus:border-red-500/50"
                    : "bg-purple-50/50 border-purple-200 text-slate-900 placeholder-slate-400 focus:border-purple-500"
                }`}
              />
              <button
                type="submit"
                disabled={isStreaming || !input.trim()}
                aria-label="Send message"
                className={`w-9 h-9 rounded-xl flex items-center justify-center text-white transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  isDark
                    ? "bg-[#dc2626] hover:bg-[#ef4444]"
                    : "bg-[#7c3aed] hover:bg-[#8b5cf6]"
                }`}
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Launcher Pill (hidden while open since header has the X close button) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open F.I.R.D.A.Y assistant"
          className={`group flex items-center gap-2 h-11 sm:h-12 px-3.5 sm:px-4 rounded-full text-white font-sans text-xs sm:text-sm font-semibold transition-all duration-300 cursor-pointer ${
            isDark
              ? "bg-[#dc2626] hover:bg-[#ef4444] shadow-[0_0_25px_rgba(220,38,38,0.55)]"
              : "bg-[#7c3aed] hover:bg-[#8b5cf6] shadow-[0_0_25px_rgba(124,58,237,0.45)]"
          }`}
        >
          <Bot className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="hidden sm:inline">Ask F.I.R.D.A.Y</span>
        </button>
      )}
    </div>
  );
}

export default PortfolioChatbot;
