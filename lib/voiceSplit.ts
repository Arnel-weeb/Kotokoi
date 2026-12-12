import { addDays, parseDateKey } from "./dates";
import { LIFE_AREAS, LifeArea } from "./types";
import { InterpretedVoiceTask } from "./voiceTypes";

const LEADING_CONNECTOR_RE =
  /^(?:y|e|también|tambien|además|ademas|luego|después|despues|por último|por ultimo)\s+/i;

const TRAILING_PUNCT_RE = /[\s.,;:!?]+$/;
const LEADING_PUNCT_RE = /^[\s.,;:!?\-•]+/;

function cleanFragment(fragment: string, stripConnector: boolean): string {
  let out = fragment
    .replace(LEADING_PUNCT_RE, "")
    .replace(TRAILING_PUNCT_RE, "")
    .trim();
  if (stripConnector) {
    out = out.replace(LEADING_CONNECTOR_RE, "").trim();
  }
  if (!out) return "";
  return out.charAt(0).toUpperCase() + out.slice(1);
}

/**
 * Splits a dictated (or typed) Spanish phrase into independent tasks when
 * separated by commas, pauses (periods/ellipses), semicolons, or line breaks.
 */
export function splitTranscribedTasks(raw: string): string[] {
  const normalized = raw.replace(/\r\n/g, "\n").replace(/\s+/g, " ").trim();
  if (!normalized) return [];

  const primaryParts = raw
    .split(/(?:\n+|;+|\.{2,}|\.(?=\s|$)|,(?=\s|$))/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  const expanded: string[] = [];
  const hadListSeparator = primaryParts.length >= 2;

  primaryParts.forEach((part, idx) => {
    const isLast = idx === primaryParts.length - 1;
    if (hadListSeparator && isLast) {
      const conjunctionMatch = part.match(/^(.+\S)\s+(?:y|e)\s+(\S+\s+\S.*)$/i);
      if (conjunctionMatch && conjunctionMatch[1].trim().length >= 4) {
        expanded.push(conjunctionMatch[1], conjunctionMatch[2]);
        return;
      }
    }
    expanded.push(part);
  });

  return expanded
    .map((frag, idx) => cleanFragment(frag, idx > 0))
    .filter((item) => item.length >= 2);
}

const AREA_HEURISTICS: ReadonlyArray<{ area: LifeArea; pattern: RegExp }> = [
  {
    area: "casa",
    pattern:
      /\b(casa|hogar|cocina|platos|lavar|barrer|trapear|limpiar|limpieza|basura|ropa|doblar|planchar|cama|cuarto|baño|sala|súper|supermercado|compras|mercado|ordenar)\b/i,
  },
  {
    area: "trabajo",
    pattern:
      /\b(trabajo|oficina|jefe|cliente|reunión|reunion|meeting|correo|correos|email|reporte|informe|entrega|entregable|sprint|equipo|presentación|presentacion|factura|llamada laboral)\b/i,
  },
  {
    area: "estudios",
    pattern:
      /\b(estudio|estudios|estudiar|clase|clases|examen|parcial|tesis|universidad|tarea de|apuntes|lectura|repasar|curso|práctica|practica|cálculo|calculo|matemática|historia|inglés|ingles)\b/i,
  },
  {
    area: "personal",
    pattern:
      /\b(personal|mensaje|llamar|gym|gimnasio|ejercicio|entrenar|correr|caminar|médico|medico|doctor|dentista|cita médica|familia|mamá|mama|papá|papa|amigos|descansar|dormir|meditar|leer|agua|salud|peluquería|barbería)\b/i,
  },
  {
    area: "proyectos",
    pattern:
      /\b(proyecto|proyectos|app|aplicación|aplicacion|código|codigo|programar|diseñar|portafolio|startup|emprendimiento|blog|video|canal|github|prototipo|idea propia)\b/i,
  },
];

const WEEKDAY_MAP: Record<string, number> = {
  domingo: 0,
  lunes: 1,
  martes: 2,
  miércoles: 3,
  miercoles: 3,
  jueves: 4,
  viernes: 5,
  sábado: 6,
  sabado: 6,
};

const SPANISH_NUMBERS: Record<string, number> = {
  un: 1,
  uno: 1,
  una: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
  once: 11,
  doce: 12,
  trece: 13,
  catorce: 14,
  quince: 15,
  veinte: 20,
  treinta: 30,
};

const SPANISH_MONTHS: Record<string, number> = {
  enero: 1,
  febrero: 2,
  marzo: 3,
  abril: 4,
  mayo: 5,
  junio: 6,
  julio: 7,
  agosto: 8,
  septiembre: 9,
  setiembre: 9,
  octubre: 10,
  noviembre: 11,
  diciembre: 12,
};

function parseSpanishNumberToken(token: string): number | null {
  const lower = token.trim().toLowerCase();
  if (/^\d+$/.test(lower)) {
    const n = Number.parseInt(lower, 10);
    return Number.isFinite(n) ? n : null;
  }
  return SPANISH_NUMBERS[lower] ?? null;
}

function resolveNextWeekday(todayKey: string, targetDow: number): string {
  const base = parseDateKey(todayKey);
  const currentDow = base.getDay();
  let diff = (targetDow - currentDow + 7) % 7;
  if (diff === 0) diff = 7;
  return addDays(todayKey, diff);
}

function detectAreaLocal(text: string, fallback: LifeArea): LifeArea {
  for (const rule of AREA_HEURISTICS) {
    if (rule.pattern.test(text)) return rule.area;
  }
  return fallback;
}

function extractTimeLocal(text: string): { time: string | null; stripped: string } {
  let working = text;
  let foundTime: string | null = null;

  const hourWordPattern =
    "(?:\\d{1,2}|una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)";
  const spokenRe = new RegExp(
    `\\b(?:(?:en\\s+el\\s+horario\\s+de\\s+|a\\s+las?\\s+))?(${hourWordPattern})(?::(\\d{2})|\\s+y\\s+(media|cuarto))?\\s*(am|pm|a\\.m\\.|p\\.m\\.|de\\s+la\\s+(?:mañana|manana|tarde|noche|madrugada))?\\b`,
    "gi"
  );

  working = working.replace(
    spokenRe,
    (
      full,
      hRaw: string,
      mRaw: string | undefined,
      wordMin: string | undefined,
      meridiemRaw: string | undefined
    ) => {
      if (foundTime) return full;
      const hasExplicitCue =
        /^(?:a\s+las?|en\s+el\s+horario\s+de)\s+/i.test(full) ||
        Boolean(mRaw) ||
        Boolean(wordMin) ||
        Boolean(meridiemRaw);
      if (!hasExplicitCue) return full;

      let hour = parseSpanishNumberToken(hRaw);
      if (hour === null || hour < 0 || hour > 23) return full;

      let minute = mRaw ? Number.parseInt(mRaw, 10) : 0;
      if (wordMin) {
        minute = wordMin.toLowerCase() === "media" ? 30 : 15;
      }
      if (minute < 0 || minute > 59) return full;

      const mer = (meridiemRaw || "").toLowerCase();
      if (mer.includes("tarde") || mer.includes("noche") || mer.startsWith("p")) {
        if (hour >= 1 && hour <= 11) hour += 12;
      } else if (
        mer.includes("mañana") ||
        mer.includes("manana") ||
        mer.startsWith("a")
      ) {
        if (hour === 12) hour = 0;
      }

      foundTime = `${String(hour).padStart(2, "0")}:${String(minute).padStart(
        2,
        "0"
      )}`;
      return " ";
    }
  );

  return { time: foundTime, stripped: working };
}

function extractDateLocal(
  text: string,
  todayKey: string
): { scheduledDate: string | null; stripped: string } {
  let working = text;
  let scheduledDate: string | null = todayKey;

  // 1. "en N días" / "dentro de N días" (digits or Spanish words)
  const inDaysRe =
    /\b(?:en|dentro\s+de)\s+(\d{1,2}|un|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|quince|veinte|treinta)\s+d[ií]as?\b/i;
  const inDaysMatch = working.match(inDaysRe);
  if (inDaysMatch) {
    const offset = parseSpanishNumberToken(inDaysMatch[1]);
    if (offset !== null && offset >= 0 && offset <= 365) {
      scheduledDate = addDays(todayKey, offset);
      working = working.replace(inDaysRe, " ");
      return { scheduledDate, stripped: working };
    }
  }

  // 2. Explicit Spanish date: "(el día) 25 de diciembre"
  const explicitDateRe =
    /\b(?:(?:para\s+)?(?:el\s+)?(?:d[ií]a\s+)?)?(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+de\s+(\d{4}))?\b/i;
  const explicitMatch = working.match(explicitDateRe);
  if (explicitMatch) {
    const dayNum = Number.parseInt(explicitMatch[1], 10);
    const monthNum = SPANISH_MONTHS[explicitMatch[2].toLowerCase()];
    if (dayNum >= 1 && dayNum <= 31 && monthNum) {
      const todayDate = parseDateKey(todayKey);
      let year = explicitMatch[3]
        ? Number.parseInt(explicitMatch[3], 10)
        : todayDate.getFullYear();
      const candidateKey = `${year}-${String(monthNum).padStart(2, "0")}-${String(
        dayNum
      ).padStart(2, "0")}`;
      if (!explicitMatch[3] && candidateKey < todayKey) {
        year += 1;
      }
      scheduledDate = `${year}-${String(monthNum).padStart(2, "0")}-${String(
        dayNum
      ).padStart(2, "0")}`;
      working = working.replace(explicitDateRe, " ");
      return { scheduledDate, stripped: working };
    }
  }

  // 3. Relative words: pasado mañana, mañana, hoy, en una semana
  if (/\bpasado\s+ma[ñn]ana\b/i.test(working)) {
    scheduledDate = addDays(todayKey, 2);
    working = working.replace(/\b(?:para\s+)?pasado\s+ma[ñn]ana\b/gi, " ");
  } else if (/\b(?:en\s+una\s+semana|la\s+pr[óo]xima\s+semana)\b/i.test(working)) {
    scheduledDate = addDays(todayKey, 7);
    working = working.replace(
      /\b(?:para\s+)?(?:en\s+una\s+semana|la\s+pr[óo]xima\s+semana)\b/gi,
      " "
    );
  } else if (/\bma[ñn]ana\b/i.test(working)) {
    scheduledDate = addDays(todayKey, 1);
    working = working.replace(/\b(?:para\s+)?ma[ñn]ana\b/gi, " ");
  } else if (/\bhoy\b/i.test(working)) {
    scheduledDate = todayKey;
    working = working.replace(/\b(?:para\s+)?hoy\b/gi, " ");
  } else {
    const weekdayRe =
      /\b(?:el\s+|para\s+el\s+)?(lunes|martes|mi[ée]rcoles|jueves|viernes|s[áa]bado|domingo)\b/i;
    const match = working.match(weekdayRe);
    if (match) {
      const key = match[1].toLowerCase();
      const dow = WEEKDAY_MAP[key];
      if (typeof dow === "number") {
        scheduledDate = resolveNextWeekday(todayKey, dow);
        working = working.replace(weekdayRe, " ");
      }
    }
  }

  return { scheduledDate, stripped: working };
}

/**
 * Deterministic Spanish fallback interpreter used if Groq LLM extraction is unavailable.
 * Supports "subtareas" followed by [PAUSA] / comma / "y" separated items.
 */
export function interpretTasksLocally(
  rawText: string,
  todayKey: string,
  defaultArea: LifeArea
): InterpretedVoiceTask[] {
  const subtaskKeywordRe = /\b(?:con\s+)?subtareas?\b[:\s-]*/i;
  const subtaskMatch = rawText.match(subtaskKeywordRe);

  if (subtaskMatch && typeof subtaskMatch.index === "number") {
    const beforeSubtasks = rawText
      .slice(0, subtaskMatch.index)
      .replace(/\[PAUSA\]/gi, " ")
      .trim();
    const afterSubtasks = rawText
      .slice(subtaskMatch.index + subtaskMatch[0].length)
      .trim();

    const rawSubItems = afterSubtasks
      .split(/\s*\[PAUSA\]\s*|\s*[,;\n]+\s*/i)
      .map((s) =>
        s
          .replace(/^(?:y|e|luego|después|también)\s+/i, "")
          .replace(/^[.,:\-–—\s]+|[.,:\-–—\s]+$/g, "")
          .trim()
      )
      .filter((s) => s.length > 0)
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1));

    const parentTasks = interpretTasksLocally(
      beforeSubtasks || "Nueva tarea",
      todayKey,
      defaultArea
    );
    if (parentTasks.length > 0 && rawSubItems.length > 0) {
      const lastIdx = parentTasks.length - 1;
      parentTasks[lastIdx] = {
        ...parentTasks[lastIdx],
        subtasks: rawSubItems,
      };
      return parentTasks;
    }
  }

  const normalizedForSplit = rawText.replace(/\s*\[PAUSA\]\s*/gi, ", ");
  const parts = splitTranscribedTasks(normalizedForSplit);
  if (parts.length === 0) return [];

  return parts.map((part) => {
    const area = detectAreaLocal(part, defaultArea);
    const { time, stripped: afterTime } = extractTimeLocal(part);
    const { scheduledDate, stripped: afterDate } = extractDateLocal(
      afterTime,
      todayKey
    );

    const cleanedTitle = cleanFragment(
      afterDate
        .replace(/\s+/g, " ")
        .replace(/^(?:voy\s+a\s+necesitar|necesito|tengo\s+que|recu[ée]rdame)\s+/i, "")
        .replace(/\b(?:para|en\s+el)\s*$/i, ""),
      false
    );

    return {
      title: cleanedTitle || part,
      area: (LIFE_AREAS as readonly string[]).includes(area) ? area : defaultArea,
      scheduledDate,
      time,
      durationMin: 15,
    };
  });
}
