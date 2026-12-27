import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SCRIMFORGE — Free Fire Scrim & Tournaments",
    short_name: "SCRIMFORGE",
    description:
      "Competitive Free Fire scrim and Free Fire tournaments management platform with squad registration, custom room access, and official point tables.",
    start_url: "/",
    display: "standalone",
    background_color: "#07080d",
    theme_color: "#00ff88",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
