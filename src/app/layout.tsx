import type { Metadata } from "next";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "NexusRAG — AI Streaming Workspace (Frontend Architecture Showcase)",
  description:
    "Frontend-first Next.js & TypeScript workspace showcasing real-time SSE streaming UX, Generative UI widgets, virtualized chat threads, RAG citation linking, and typed backend integration contracts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="font-sans overflow-hidden">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
