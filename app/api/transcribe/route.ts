import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { addDays, parseDateKey } from "../../../lib/dates";
import { LIFE_AREAS, LifeArea } from "../../../lib/types";
import { interpretTasksLocally } from "../../../lib/voiceSplit";
import {
  InterpretedVoiceTask,
  TranscribeApiResponse,
} from "../../../lib/voiceTypes";

export const runtime = "nodejs";

const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
const WHISPER_MODEL = "whisper-large-v3-turbo";
const INTERPRETER_MODELS = [
  "qwen/qwen3.8-27b",
  "openai/gpt-oss-20b",
] as const;
const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25 MB Groq Whisper limit

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_24H_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

interface TranscribeErrorResponse {
  error: string;
  retryAfterSec?: number;
}

function isLifeArea(value: unknown): value is LifeArea {
  return (
    typeof value === "string" &&
    (LIFE_AREAS as readonly string[]).includes(value)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function resolveAudioFilename(file: File): string {
  const rawName = file.name?.trim();
  if (
    rawName &&
    /\.(webm|mp4|m4a|mp3|mpeg|mpga|ogg|oga|wav|flac)$/i.test(rawName)
  ) {
    return rawName;
  }
  const mime = (file.type || "").toLowerCase();
  if (mime.includes("mp4") || mime.includes("m4a") || mime.includes("aac")) {
    return "dictation.m4a";
  }
  if (mime.includes("ogg")) {
    return "dictation.ogg";
  }
  if (mime.includes("wav")) {
    return "dictation.wav";
  }
  return "dictation.webm";
}

function extractRetryAfterSeconds(
  headers: Headers | undefined
): number | undefined {
  if (!headers) return undefined;
  const raw = headers.get("retry-after");
  if (!raw) return undefined;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function getFallbackTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function sanitizeDuration(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 15;
  const rounded = Math.round(value);
  if (rounded < 5) return 5;
  if (rounded > 240) return 240;
  return rounded;
}

interface TimedToken {
  text: string;
  start: number;
  end: number;
}

function parseClientPauseTimestamps(raw: FormDataEntryValue | null): number[] {
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0)
      .sort((a, b) => a - b);
  } catch {
    return [];
  }
}

function extractTimedTokens(transcription: unknown): TimedToken[] {
  if (!isRecord(transcription)) return [];

  if (Array.isArray(transcription.words) && transcription.words.length > 0) {
    const tokens: TimedToken[] = [];
    for (const w of transcription.words) {
      if (!isRecord(w)) continue;
      const text = typeof w.word === "string" ? w.word.trim() : "";
      const start = typeof w.start === "number" ? w.start : NaN;
      const end = typeof w.end === "number" ? w.end : NaN;
      if (text && Number.isFinite(start) && Number.isFinite(end)) {
        tokens.push({ text, start, end });
      }
    }
    if (tokens.length > 0) return tokens;
  }

  if (Array.isArray(transcription.segments) && transcription.segments.length > 0) {
    const tokens: TimedToken[] = [];
    for (const seg of transcription.segments) {
      if (!isRecord(seg)) continue;
      const text = typeof seg.text === "string" ? seg.text.trim() : "";
      const start = typeof seg.start === "number" ? seg.start : NaN;
      const end = typeof seg.end === "number" ? seg.end : NaN;
      if (text && Number.isFinite(start) && Number.isFinite(end)) {
        tokens.push({ text, start, end });
      }
    }
    if (tokens.length > 0) return tokens;
  }

  return [];
}

/**
 * Rebuilds the transcript with explicit `[PAUSA]` markers wherever Whisper detects
 * a silence gap >= 0.70s OR the client's Web Audio silence detector fired a pause cue.
 */
function buildPauseAnnotatedTranscript(
  plainText: string,
  transcription: unknown,
  clientPauses: number[]
): string {
  const tokens = extractTimedTokens(transcription);
  if (tokens.length < 2) return plainText;

  const chunks: string[] = [tokens[0].text];
  for (let i = 1; i < tokens.length; i += 1) {
    const prev = tokens[i - 1];
    const curr = tokens[i];
    const gapSec = curr.start - prev.end;
    const matchesClientPause = clientPauses.some(
      (p) => p >= prev.end - 0.25 && p <= curr.start + 0.25
    );
    if (gapSec >= 0.7 || (matchesClientPause && gapSec >= 0.25)) {
      chunks.push("[PAUSA]");
    }
    chunks.push(curr.text);
  }
  return chunks.join(" ").replace(/\s+/g, " ").trim();
}

function parseConfirmedSubtasks(raw: FormDataEntryValue | null): string[] {
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
      .map((s) => s.trim());
  } catch {
    return [];
  }
}

function buildCalendarReference(todayDate: string): string {
  const lines: string[] = [];
  for (let offset = 0; offset <= 7; offset += 1) {
    const key = addDays(todayDate, offset);
    const weekday = new Intl.DateTimeFormat("es-ES", {
      weekday: "long",
    }).format(parseDateKey(key));
    const tag =
      offset === 0
        ? "hoy"
        : offset === 1
        ? "mañana"
        : offset === 2
        ? "pasado mañana"
        : `en ${offset} días`;
    lines.push(`${tag} (${weekday}) = ${key}`);
  }
  return lines.join(", ");
}

async function interpretTranscriptWithGroq(
  client: OpenAI,
  text: string,
  todayDate: string,
  weekdayEs: string,
  defaultArea: LifeArea,
  confirmedSubtasks: string[]
): Promise<InterpretedVoiceTask[] | null> {
  const calendarRef = buildCalendarReference(todayDate);

  const confirmedHint =
    confirmedSubtasks.length > 0
      ? `7. SUBTAREAS CONFIRMADAS EN VIVO: Durante la grabación ya se confirmaron estas subtareas en pantalla: ${JSON.stringify(
          confirmedSubtasks
        )}. Respétalas en \`subtasks\` de la tarea correspondiente (solo corrige ortografía menor si es evidente y añade una subtarea final adicional únicamente si el usuario dictó otra justo antes de detener la grabación). No las elimines ni las fusiones arbitrariamente.`
      : "";

  const systemPrompt = [
    "Eres un extractor estructurado para una app de planificación diaria en español.",
    `Fecha actual: ${weekdayEs} ${todayDate} (formato YYYY-MM-DD).`,
    `Calendario de referencia exacto: ${calendarRef}.`,
    `Categoría por defecto solo si el texto no indica ninguna: "${defaultArea}".`,
    "Las 5 categorías válidas son exactamente:",
    '- "casa": quehaceres del hogar, limpieza, cocina, lavar platos, ropa, compras del súper, ordenar.',
    '- "trabajo": reuniones, clientes, informes, entregas laborales, correos, oficina, reportes.',
    '- "estudios": clases, estudiar, exámenes, tareas académicas, apuntes, cursos.',
    '- "personal": salud, ejercicio, citas médicas, enviar mensajes personales, familia, amigos, descanso.',
    '- "proyectos": proyectos personales, apps propias, ideas creativas, portafolio, emprendimientos.',
    "Reglas estrictas:",
    "1. Si el usuario menciona 2 o más tareas (por ejemplo separadas por comas, pausas, 'y hoy', 'y también', 'luego'), separa CADA tarea como su propio objeto en `tasks`, cada una con su PROPIA fecha, hora y categoría.",
    "2. En `title`, escribe un título limpio y conciso en español sin incluir la fecha, la hora ni muletillas como 'voy a necesitar', 'necesito', 'tengo que' o 'recuérdame'.",
    "3. En `scheduledDate`, calcula la fecha exacta 'YYYY-MM-DD' usando el calendario de referencia ('en tres días', 'mañana', 'el lunes', 'el día 25 de diciembre'). Si menciona una fecha pasada de este año sin año explícito, usa el próximo año. Si dice 'sin fecha' o 'bandeja', usa null. Si no menciona ninguna fecha, usa hoy.",
    "4. En `time`, convierte SIEMPRE horas habladas o en letras a formato 24h 'HH:mm' ('dos de la tarde' -> '14:00', '9 y media' -> '09:30', '8 de la noche' -> '20:00', 'una de la tarde' -> '13:00'). Si no menciona hora, usa null.",
    "5. En `durationMin`, usa los minutos mencionados o 15 por defecto.",
    "6. SUBTAREAS: Si el usuario dice la palabra 'subtareas', 'subtarea' o 'con subtareas', todo lo que mencione después de esa palabra son subtareas (`subtasks`: array de strings) de la tarea inmediatamente anterior. Usa cada marcador `[PAUSA]` (silencio deliberado del usuario), así como comas o 'y', para separar cada subtarea individual en `subtasks`. Limpia cada subtarea (sin la palabra 'subtareas' ni `[PAUSA]`, con inicial mayúscula). Nunca incluyas `[PAUSA]` en `title` ni en `subtasks`. Si no se mencionaron subtareas, usa `subtasks: []`.",
    ...(confirmedHint ? [confirmedHint] : []),
    'Devuelve SOLO JSON válido con el esquema: {"tasks":[{"title":"...","area":"casa|trabajo|estudios|personal|proyectos","scheduledDate":"YYYY-MM-DD"|null,"time":"HH:mm"|null,"durationMin":15,"subtasks":["..."]}]}',
  ].join("\n");

  for (const model of INTERPRETER_MODELS) {
    try {
      const completion = await client.chat.completions.create({
        model,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: text },
        ],
      });

      const rawContent = completion.choices[0]?.message?.content;
      if (!rawContent) continue;

      const parsed: unknown = JSON.parse(rawContent);
      if (!isRecord(parsed) || !Array.isArray(parsed.tasks)) continue;

      const sanitized: InterpretedVoiceTask[] = [];
      for (const item of parsed.tasks) {
        if (!isRecord(item)) continue;
        const rawTitle = typeof item.title === "string" ? item.title.trim() : "";
        if (!rawTitle) continue;

        const area: LifeArea = isLifeArea(item.area) ? item.area : defaultArea;

        let scheduledDate: string | null = todayDate;
        if (item.scheduledDate === null) {
          scheduledDate = null;
        } else if (
          typeof item.scheduledDate === "string" &&
          DATE_KEY_RE.test(item.scheduledDate.trim())
        ) {
          scheduledDate = item.scheduledDate.trim();
        }

        const time =
          typeof item.time === "string" && TIME_24H_RE.test(item.time.trim())
            ? item.time.trim()
            : null;

        const rawSubtasks = Array.isArray(item.subtasks)
          ? item.subtasks
              .filter(
                (s): s is string =>
                  typeof s === "string" &&
                  s.replace(/\[PAUSA\]/gi, "").trim().length > 0
              )
              .map((s) => {
                const clean = s.replace(/\[PAUSA\]/gi, "").trim();
                return clean.charAt(0).toUpperCase() + clean.slice(1);
              })
          : [];

        const cleanTitle = rawTitle.replace(/\[PAUSA\]/gi, "").trim();
        if (!cleanTitle) continue;

        sanitized.push({
          title: cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1),
          area,
          scheduledDate,
          time,
          durationMin: sanitizeDuration(item.durationMin),
          ...(rawSubtasks.length > 0 ? { subtasks: rawSubtasks } : {}),
        });
      }

      if (sanitized.length > 0) {
        return sanitized;
      }
    } catch {
      // Try next active Groq model
      continue;
    }
  }

  return null;
}

export async function POST(
  req: NextRequest
): Promise<NextResponse<TranscribeApiResponse | TranscribeErrorResponse>> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json<TranscribeErrorResponse>(
      { error: "Falta configurar GROQ_API_KEY en el servidor." },
      { status: 500 }
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json<TranscribeErrorResponse>(
      { error: "No se pudo leer el formulario de audio." },
      { status: 400 }
    );
  }

  const audioEntry = formData.get("file") ?? formData.get("audio");
  if (!(audioEntry instanceof File)) {
    return NextResponse.json<TranscribeErrorResponse>(
      { error: "No se recibió ningún archivo de audio válido." },
      { status: 400 }
    );
  }

  if (audioEntry.size === 0) {
    return NextResponse.json<TranscribeErrorResponse>(
      { error: "La grabación de audio está vacía." },
      { status: 400 }
    );
  }

  if (audioEntry.size > MAX_AUDIO_BYTES) {
    return NextResponse.json<TranscribeErrorResponse>(
      { error: "El audio supera el límite máximo de 25 MB." },
      { status: 413 }
    );
  }

  const todayDateRaw = formData.get("todayDate");
  const todayDate =
    typeof todayDateRaw === "string" && DATE_KEY_RE.test(todayDateRaw.trim())
      ? todayDateRaw.trim()
      : getFallbackTodayKey();

  const weekdayRaw = formData.get("weekday");
  const weekdayEs =
    typeof weekdayRaw === "string" && weekdayRaw.trim().length > 0
      ? weekdayRaw.trim()
      : "hoy";

  const defaultAreaRaw = formData.get("defaultArea");
  const defaultArea: LifeArea = isLifeArea(defaultAreaRaw)
    ? defaultAreaRaw
    : "casa";

  const clientPauseTimestamps = parseClientPauseTimestamps(
    formData.get("pauseTimestamps")
  );
  const confirmedSubtasks = parseConfirmedSubtasks(
    formData.get("confirmedSubtasks")
  );

  try {
    const client = new OpenAI({
      apiKey,
      baseURL: GROQ_BASE_URL,
    });

    const filename = resolveAudioFilename(audioEntry);
    const normalizedFile =
      audioEntry.name === filename
        ? audioEntry
        : new File([await audioEntry.arrayBuffer()], filename, {
            type: audioEntry.type || "audio/webm",
          });

    const transcription = await client.audio.transcriptions.create({
      file: normalizedFile,
      model: WHISPER_MODEL,
      language: "es",
      temperature: 0,
      response_format: "verbose_json",
      timestamp_granularities: ["word", "segment"],
    });

    const text = transcription.text.trim();
    if (!text) {
      return NextResponse.json<TranscribeApiResponse>(
        { text: "", tasks: [] },
        { status: 200 }
      );
    }

    const annotatedText = buildPauseAnnotatedTranscript(
      text,
      transcription,
      clientPauseTimestamps
    );

    const interpreted = await interpretTranscriptWithGroq(
      client,
      annotatedText,
      todayDate,
      weekdayEs,
      defaultArea,
      confirmedSubtasks
    );

    const finalTasks =
      interpreted ?? interpretTasksLocally(annotatedText, todayDate, defaultArea);

    return NextResponse.json<TranscribeApiResponse>(
      { text, tasks: finalTasks },
      { status: 200 }
    );
  } catch (err: unknown) {
    if (err instanceof OpenAI.APIError) {
      if (err.status === 429) {
        const retryAfterSec = extractRetryAfterSeconds(err.headers);
        return NextResponse.json<TranscribeErrorResponse>(
          {
            error: retryAfterSec
              ? `Límite temporal alcanzado. Reintenta en ${retryAfterSec}s.`
              : "Límite temporal alcanzado. Reintenta en unos segundos.",
            retryAfterSec,
          },
          { status: 429 }
        );
      }

      if (err.status === 401 || err.status === 403) {
        return NextResponse.json<TranscribeErrorResponse>(
          { error: "La clave GROQ_API_KEY es inválida o no tiene permisos." },
          { status: 502 }
        );
      }

      return NextResponse.json<TranscribeErrorResponse>(
        { error: "Error al transcribir audio con Groq. Intenta de nuevo." },
        { status: err.status ?? 502 }
      );
    }

    return NextResponse.json<TranscribeErrorResponse>(
      { error: "Error inesperado al procesar el audio." },
      { status: 500 }
    );
  }
}
