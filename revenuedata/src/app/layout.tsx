import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Project 10 — Revenue Data & Compliance Platform",
  description: "Revenue backbone connecting interactions with accounts, deals, contacts, and AI-powered compliance.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
