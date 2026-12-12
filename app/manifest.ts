import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KOTOKOI — Planificador Diario",
    short_name: "KOTOKOI",
    description:
      "PWA minimalista para planificar tus actividades del día: casa, trabajo, estudio, vida personal y proyectos.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#F97316",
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
