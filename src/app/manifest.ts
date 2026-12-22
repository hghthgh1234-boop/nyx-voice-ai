import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NYX · Holographic Voice AI",
    short_name: "NYX",
    description:
      "Personal holographic voice AI assistant & study companion with English and Hinglish support.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#030308",
    theme_color: "#030308",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
