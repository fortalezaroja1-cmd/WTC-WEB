import { siteUrl } from "@/lib/site-url";
import type { Metadata, Viewport } from "next";
import { Oswald, Source_Sans_3, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const display = Oswald({
  variable: "--wired-display", subsets: ["latin"], weight: ["500", "600", "700"], display: "swap",
});
const body = Source_Sans_3({ variable: "--wired-body", subsets: ["latin"], display: "swap" });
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
