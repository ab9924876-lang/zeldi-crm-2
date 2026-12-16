import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "זלדי CRM",
    short_name: "זלדי",
    description: "ניהול לקוחות, אירועים וגבייה – זלדי ככה עושים שמח",
    start_url: "/",
    display: "standalone",
    dir: "rtl",
    lang: "he",
    background_color: "#F7F3FB",
    theme_color: "#4D2A7C",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
