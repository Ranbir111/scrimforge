import type { Metadata } from "next";
import { Inter, Rajdhani } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const rajdhani = Rajdhani({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-rajdhani",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SCRIMFORGE — Free Fire Scrim & Esports Tournament Platform",
  description:
    "Create your squad, register for competitive Free Fire scrims, track verified match results, and climb official point tables.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${rajdhani.variable} dark`}
    >
      <body className="min-h-screen bg-[#07080d] text-[#f4f7fb] antialiased selection:bg-[#00ff88]/25 selection:text-[#00ff88]">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
