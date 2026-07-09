import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { Providers } from "@/components/providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "OBSIDIAN — Luxury Technology Accessories",
    template: "%s · OBSIDIAN",
  },
  description:
    "OBSIDIAN crafts reference-grade technology accessories in titanium, carbon and leather. Headphones, wearables, workspace instruments and power — considered to the last detail.",
  keywords: [
    "luxury tech accessories",
    "premium headphones",
    "titanium smartwatch",
    "mechanical keyboard",
    "OBSIDIAN",
    "designer tech",
  ],
  authors: [{ name: "OBSIDIAN Atelier" }],
  creator: "OBSIDIAN",
  icons: { icon: "/logo.svg" },
  openGraph: {
    title: "OBSIDIAN — Luxury Technology Accessories",
    description:
      "Reference-grade technology accessories, crafted in titanium, carbon and leather.",
    url: siteUrl,
    siteName: "OBSIDIAN",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "OBSIDIAN — Luxury Technology Accessories",
    description:
      "Reference-grade technology accessories, crafted in titanium, carbon and leather.",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground min-h-screen flex flex-col`}
      >
        <Providers>
          {children}
          <Toaster richColors position="top-center" />
        </Providers>
      </body>
    </html>
  );
}
