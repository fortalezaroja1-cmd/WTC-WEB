import { siteUrl } from "@/lib/site-url";
import type { Metadata, Viewport } from "next";
import { Barlow_Semi_Condensed, DM_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const display = Barlow_Semi_Condensed({
  variable: "--wired-display", subsets: ["latin"], weight: ["600", "700", "800", "900"], display: "swap",
});
const body = DM_Sans({ variable: "--wired-body", subsets: ["latin"], display: "swap" });
const mono = IBM_Plex_Mono({
  variable: "--wired-mono", subsets: ["latin"], weight: ["400", "600"], display: "swap", preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: "Wired Technology · Materiales eléctricos e iluminación",
  description: "Cables Centelsa, iluminación LED y accesorios Mercury. Envío a toda Colombia.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
