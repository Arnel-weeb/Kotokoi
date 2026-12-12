import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kairo — Planificador Minimalista",
    short_name: "Kairo",
    description:
      "PWA minimalista y serena para planificar tus actividades del día: casa, trabajo, estudios, vida personal y proyectos.",
    start_url: "/",
    display: "standalone",
    background_color: "#2C3236",
    theme_color: "#2C3236",
    orientation: "portrait",
    categories: ["productivity", "lifestyle", "utilities"],
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Nueva tarea",
        short_name: "Añadir",
        description: "Añade una actividad rápidamente",
        url: "/?quick=1",
        icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
      },
      {
        name: "Plan de Hoy",
        short_name: "Hoy",
        description: "Abre tu agenda tranquila de hoy",
        url: "/?tab=today",
        icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
      },
    ],
  };
}
