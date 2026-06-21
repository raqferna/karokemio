import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Music & Lyrics Manager Cloud",
  description: "Tu música y letras en Google Drive, sincronizadas en cualquier dispositivo.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
