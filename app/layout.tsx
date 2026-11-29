import type { Metadata } from "next";
import { Geist, Geist_Mono, Bebas_Neue } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const bebasNeue = Bebas_Neue({
  weight: "400",
  variable: "--font-bebas-neue",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://santhoshraj.dev"
  ),
  title: "Santhosh Raj | Full Stack & Backend Developer",
  description:
    "Portfolio of Santhosh Raj — Full Stack & Backend Developer specializing in Python, Django DRF, FastAPI, Next.js, PostgreSQL, and AI systems.",
  icons: {
    icon: "/srk-logo.png",
    shortcut: "/srk-logo.png",
    apple: "/srk-logo.png",
  },
  openGraph: {
    title: "Santhosh Raj K | Full Stack & Backend Developer",
    description:
      "Building scalable Python/Django backends, real-time systems, computer vision pipelines, and modern Next.js applications.",
    type: "website",
    siteName: "SRK Portfolio",
  },
  twitter: {
    card: "summary_large_image",
    title: "Santhosh Raj K | Full Stack & Backend Developer",
    description:
      "Full Stack & Backend Developer specializing in Python, Django DRF, FastAPI, Next.js, and PostgreSQL.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${geistSans.variable} ${geistMono.variable} ${bebasNeue.variable} dark h-full antialiased font-sans`}
    >
      <body className="min-h-full flex flex-col font-sans bg-[#050505] text-white">
        {children}
      </body>
    </html>
  );
}
