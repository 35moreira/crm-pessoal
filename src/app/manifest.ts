import type { MetadataRoute } from "next";

/** Para instalar como app (Dock no Mac, ecrã principal no telemóvel) com o ícone da marca. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "35Moreira",
    short_name: "35Moreira",
    start_url: "/",
    display: "standalone",
    background_color: "#F5F3EE",
    theme_color: "#F5F3EE",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
