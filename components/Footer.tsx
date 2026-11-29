"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useTheme } from "@/context/ThemeContext";
import { SOCIAL_LINKS } from "@/lib/config";

interface FooterProps {
  onOpenContact?: () => void;
}

export function Footer({}: FooterProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const showComingSoon = (platform: string) => {
    const msg = `${platform} — Will be configured soon!`;
    setNoticeMessage(msg);
    setTimeout(() => {
      setNoticeMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  return (
    <>
      <footer
        id="footer"
        className={`relative flex flex-col justify-end pt-8 sm:pt-14 px-3 sm:px-6 md:px-8 overflow-hidden w-full select-none z-10 border-t transition-colors duration-500 ${
          isDark
            ? "bg-black text-white border-white/[0.06]"
            : "bg-[#faf5ff] text-slate-900 border-purple-200/80"
        }`}
      >
        {/* Subtle Ambient Radial Glow */}
        <div
          className={`absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[250px] blur-[140px] rounded-full pointer-events-none transition-colors duration-700 ${
            isDark ? "bg-purple-600/[0.07]" : "bg-purple-600/[0.12]"
          }`}
        />

        <div className="w-full relative z-10 flex flex-col items-center text-center">
          {/* Mobile Social Links Row */}
          <div className="flex md:hidden items-center justify-center gap-5 pb-5 pt-1 z-10">
            <a
              href={SOCIAL_LINKS.github}
              target="_blank"
              rel="noopener noreferrer"
              className={`transition-colors p-2 ${
                isDark ? "text-neutral-400 hover:text-white" : "text-slate-500 hover:text-purple-600"
              }`}
              aria-label="GitHub"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                />
              </svg>
            </a>
            <a
              href={SOCIAL_LINKS.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className={`transition-colors p-2 ${
                isDark ? "text-neutral-400 hover:text-white" : "text-slate-500 hover:text-purple-600"
              }`}
              aria-label="LinkedIn"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 8.76c-.97 0-1.75-.79-1.75-1.76s.78-1.75 1.75-1.75 1.75.78 1.75 1.75-.78 1.76-1.75 1.76m1.39 9.74v-8.37H5.07v8.37h2.78z" />
              </svg>
            </a>
            <button
              type="button"
              onClick={() => showComingSoon("X (Twitter)")}
              className={`transition-colors p-2 cursor-pointer ${
                isDark ? "text-neutral-400 hover:text-white" : "text-slate-500 hover:text-purple-600"
              }`}
              aria-label="X (Twitter)"
            >
              <svg className="w-4.5 h-4.5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => showComingSoon("Instagram")}
              className={`transition-colors p-2 cursor-pointer ${
                isDark ? "text-neutral-400 hover:text-white" : "text-slate-500 hover:text-purple-600"
              }`}
              aria-label="Instagram"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
              </svg>
            </button>
          </div>

          <AnimatePresence>
            {noticeMessage && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                className={`mb-4 px-3.5 py-1.5 rounded-full border text-[11px] font-mono font-medium ${
                  isDark
                    ? "bg-[#121218] border-red-500/40 text-white"
                    : "bg-white border-purple-300 text-slate-900 shadow-sm"
                }`}
              >
                {noticeMessage}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Sub-Footer Copyright */}
          <div className="w-full flex items-center justify-center relative z-10 pb-3">
            <p
              className={`text-[11px] sm:text-sm tracking-wider font-medium ${
                isDark ? "text-white/50" : "text-slate-500"
              }`}
            >
              © {new Date().getFullYear()} SanthoshRajK. All rights reserved.
            </p>
          </div>

          {/* Signature Typography Watermark (Fitted edge-to-edge across all mobile and desktop screens) */}
          <div className="w-full flex justify-center mt-3 sm:mt-8 mb-[-1%] overflow-hidden">
            <h1
              className={`w-full text-center font-extrabold tracking-tighter leading-[0.70] text-[clamp(2.75rem,14vw,20rem)] pointer-events-none select-none uppercase transition-colors duration-500 whitespace-nowrap ${
                isDark
                  ? "text-zinc-900 hover:text-zinc-800"
                  : "text-purple-200/50 hover:text-purple-200/80"
              }`}
            >
              SANTHOSH
            </h1>
          </div>
        </div>
      </footer>
    </>
  );
}

export default Footer;
