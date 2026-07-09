// ============================================================
// OBSIDIAN — Web App Manifest (/manifest.webmanifest)
// Theme matches obs-deep background. Icons reference the brand
// logo in public/. For production, add 192px and 512px PNGs.
// ============================================================

import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "OBSIDIAN — Luxury Technology Accessories",
    short_name: "OBSIDIAN",
    description:
      "Reference-grade technology accessories, crafted in titanium, carbon and leather.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#0b0717",
    theme_color: "#0b0717",
    categories: ["shopping", "lifestyle", "technology"],
    icons: [
      {
        src: "/logo.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/logo.svg",
        sizes: "192x192",
        type: "image/svg+xml",
        purpose: "maskable",
      },
      {
        src: "/logo.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Collection",
        short_name: "Shop",
        description: "Browse the full OBSIDIAN collection",
        url: "/products",
      },
      {
        name: "Signature",
        short_name: "Featured",
        description: "Featured pieces from the atelier",
        url: "/products?filter=featured",
      },
      {
        name: "Concierge",
        short_name: "Contact",
        description: "Speak with the OBSIDIAN concierge",
        url: "/contact",
      },
    ],
  };
}
