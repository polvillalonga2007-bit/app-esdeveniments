import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fotograma · Vídeos amb IA",
  description: "App personal per crear vídeos curts amb intel·ligència artificial.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#0f0e0c", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ca">
      <body>{children}</body>
    </html>
  );
}
