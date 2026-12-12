import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

export const runtime = "nodejs";

const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
const WHISPER_MODEL = "whisper-large-v3-turbo";
const MAX_SEGMENT_BYTES = 5 * 1024 * 1024;

// Common Whisper hallucinations on near-silent clips
const HALLUCINATION_RE =
  /^(?:gracias\.?|muchas gracias\.?|suscr[íi]bete\.?|subt[íi]tulos.*|amara\.org.*|\.{1,3}|music|m[úu]sica)$/i;

interface LiveTranscribeResponse {
  text: string;
}

function resolveFilename(file: File): string {
  const mime = (file.type || "").toLowerCase();
  if (mime.includes("mp4") || mime.includes("m4a") || mime.includes("aac")) {
    return "segment.m4a";
  }
  if (mime.includes("ogg")) return "segment.ogg";
  if (mime.includes("wav")) return "segment.wav";
  return "segment.webm";
}

/**
 * Lightweight, low-latency Whisper-only endpoint used during recording on each
 * silence pause to detect the "subtarea(s)" keyword and display live subtasks
 * in every browser (including Opera, Firefox, Safari, Chrome).
 */
export async function POST(
  req: NextRequest
): Promise<NextResponse<LiveTranscribeResponse>> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json<LiveTranscribeResponse>({ text: "" }, { status: 200 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json<LiveTranscribeResponse>({ text: "" }, { status: 200 });
  }

  const audioEntry = formData.get("file");
  if (
    !(audioEntry instanceof File) ||
    audioEntry.size < 800 ||
    audioEntry.size > MAX_SEGMENT_BYTES
  ) {
    return NextResponse.json<LiveTranscribeResponse>({ text: "" }, { status: 200 });
  }

  try {
    const client = new OpenAI({
      apiKey,
      baseURL: GROQ_BASE_URL,
    });

    const filename = resolveFilename(audioEntry);
    const normalizedFile = new File([await audioEntry.arrayBuffer()], filename, {
      type: audioEntry.type || "audio/webm",
    });

    const transcription = await client.audio.transcriptions.create({
      file: normalizedFile,
      model: WHISPER_MODEL,
      language: "es",
      temperature: 0,
    });

    const text = transcription.text.trim();
    if (!text || HALLUCINATION_RE.test(text)) {
      return NextResponse.json<LiveTranscribeResponse>({ text: "" }, { status: 200 });
    }

    return NextResponse.json<LiveTranscribeResponse>({ text }, { status: 200 });
  } catch {
    return NextResponse.json<LiveTranscribeResponse>({ text: "" }, { status: 200 });
  }
}
