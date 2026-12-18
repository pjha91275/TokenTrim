import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: "TokenTrim by Meterline — LLM API Cost Optimizer & Spend Audit",
  description:
    "Audit your LLM API stack in 60 seconds. Compare 6 providers across model downgrades, prompt caching, batch pricing, routing, and committed capacity.",
  openGraph: {
    title: "TokenTrim by Meterline — Stop overpaying for frontier models",
    description:
      "Free deterministic LLM cost audit across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Together AI.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "TokenTrim by Meterline — LLM Cost Optimizer",
    description:
      "See what your LLM stack actually costs—and how much you're overpaying.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
