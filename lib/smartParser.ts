import { EnergyLevel, LifeArea } from "./types";

export interface ParsedQuickInput {
  cleanTitle: string;
  area?: LifeArea;
  durationMin?: number;
  time?: string;
  energy?: EnergyLevel;
  detectedTokens: string[];
}

const AREA_KEYWORDS: Record<string, LifeArea> = {
  casa: "casa",
  hogar: "casa",
  quehaceres: "casa",
  limpieza: "casa",
  compras: "casa",
  trabajo: "trabajo",
  work: "trabajo",
  oficina: "trabajo",
  estudios: "estudios",
  estudio: "estudios",
  uni: "estudios",
  clases: "estudios",
  personal: "personal",
  vida: "personal",
  salud: "personal",
  gym: "personal",
  proyectos: "proyectos",
  proyecto: "proyectos",
  side: "proyectos",
  dev: "proyectos",
};

const HASH_AREA_RE = /#([a-záéíóúñ]+)/gi;
const DURATION_RE = /\b(\d{1,3})\s*(m|min|h|hr)\b/gi;
const TIME_RE = /\b([01]?\d|2[0-3]):([0-5]\d)\b/g;
const ENERGY_RE = /~(baja|ligera|rapida|rápida|media|alta|profunda)\b/gi;

/**
 * Lightweight natural-token parser for frictionless task capture.
 * Examples:
 * - "Lavar platos #casa 15m"
 * - "Preparar entrega #trabajo 09:30 45m"
 * - "Repasar lectura #estudios 30m ~alta"
 */
export function parseQuickTaskInput(raw: string): ParsedQuickInput {
  let working = raw;
  let area: LifeArea | undefined;
  let durationMin: number | undefined;
  let time: string | undefined;
  let energy: EnergyLevel | undefined;
  const detectedTokens: string[] = [];

  working = working.replace(HASH_AREA_RE, (full, word: string) => {
    const key = word.toLowerCase();
    const mapped = AREA_KEYWORDS[key];
    if (mapped) {
      area = mapped;
      detectedTokens.push(`#${word}`);
      return " ";
    }
    return full;
  });

  working = working.replace(TIME_RE, (_full, hh: string, mm: string) => {
    const padded = `${hh.padStart(2, "0")}:${mm}`;
    time = padded;
    detectedTokens.push(padded);
    return " ";
  });

  working = working.replace(DURATION_RE, (full, amount: string, unit: string) => {
    const val = Number(amount);
    if (!Number.isFinite(val) || val <= 0) return full;
    const mins = unit.toLowerCase().startsWith("h") ? val * 60 : val;
    if (mins >= 2 && mins <= 360) {
      durationMin = mins;
      detectedTokens.push(`${mins}m`);
      return " ";
    }
    return full;
  });

  working = working.replace(ENERGY_RE, (_full, word: string) => {
    const k = word.toLowerCase();
    if (k === "baja" || k === "ligera" || k === "rapida" || k === "rápida") {
      energy = "low";
      detectedTokens.push("Ligera");
    } else if (k === "alta" || k === "profunda") {
      energy = "high";
      detectedTokens.push("Profunda");
    } else {
      energy = "medium";
      detectedTokens.push("Normal");
    }
    return " ";
  });

  const cleanTitle = working.replace(/\s+/g, " ").trim();

  return {
    cleanTitle,
    area,
    durationMin,
    time,
    energy,
    detectedTokens,
  };
}
