"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { parseDateKey } from "./dates";
import { LIFE_AREAS, LifeArea } from "./types";
import { InterpretedVoiceTask, TranscribeApiResponse } from "./voiceTypes";

export type VoiceRecorderStatus = "idle" | "recording" | "transcribing";

export interface UseVoiceRecorderOptions {
  todayKey: string;
  defaultArea: LifeArea;
  onResult: (result: TranscribeApiResponse) => void;
  onError: (message: string) => void;
  maxDurationSec?: number;
}

export type LiveSubtaskStage = "listening" | "processing" | "saved";

export interface UseVoiceRecorderResult {
  status: VoiceRecorderStatus;
  elapsedSec: number;
  isSupported: boolean;
  /** True once the user says "subtarea(s)" or taps the subtasks toggle while recording */
  subtasksMode: boolean;
  /** Manually enable subtasks silence-cue mode mid-recording */
  enableSubtasksMode: () => void;
  /** Live subtasks recognized after each silence pause during recording (works in Opera & all browsers) */
  liveSubtasks: string[];
  /** Explicit 3-step visual stage: listening -> processing (silence done) -> saved (transcribed) */
  liveStage: LiveSubtaskStage;
  /** True while a short speech segment is being transcribed live */
  isCheckingSegment: boolean;
  /** Number of deliberate silences (>= ~0.85s) detected after entering subtasks mode */
  pauseCount: number;
  /** True right after sufficient silence is detected in subtasks mode */
  silenceReady: boolean;
  /** Live voice activity indicator */
  isSpeaking: boolean;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  toggleRecording: () => void;
}

const SUBTASK_TRIGGER_RE = /\b(?:con\s+)?sub\s*tareas?\b[:\s,-]*/i;

const FILLER_ONLY_RE =
  /^(?:y|e|o|u|a|de|del|el|la|los|las|un|una|en|con|por|para|que|eh+|em+|mm+|este|bueno|pues|entonces|luego|despu[ée]s|tambi[ée]n|s[íi]|no|ok|okay|vale)$/i;

function cleanLiveSubtaskText(raw: string): string {
  const cleaned = raw
    .replace(SUBTASK_TRIGGER_RE, "")
    .replace(/^(?:y|e|luego|después|también|siguiente)\s+/i, "")
    .replace(/^[.,:;!?\-–—\s]+|[.,:;!?\-–—\s]+$/g, "")
    .trim();
  if (cleaned.length < 3) return "";
  if (FILLER_ONLY_RE.test(cleaned)) return "";
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

interface SupportedAudioFormat {
  mimeType: string;
  extension: string;
}

const PREFERRED_FORMATS: readonly SupportedAudioFormat[] = [
  { mimeType: "audio/webm;codecs=opus", extension: "webm" },
  { mimeType: "audio/webm", extension: "webm" },
  { mimeType: "audio/mp4;codecs=mp4a.40.2", extension: "m4a" },
  { mimeType: "audio/mp4", extension: "m4a" },
  { mimeType: "audio/ogg;codecs=opus", extension: "ogg" },
];

function pickSupportedAudioFormat(): SupportedAudioFormat {
  if (
    typeof MediaRecorder !== "undefined" &&
    typeof MediaRecorder.isTypeSupported === "function"
  ) {
    for (const fmt of PREFERRED_FORMATS) {
      if (MediaRecorder.isTypeSupported(fmt.mimeType)) {
        return fmt;
      }
    }
  }
  return { mimeType: "", extension: "webm" };
}

function extensionFromMime(mimeType: string, fallbackExt: string): string {
  const lower = mimeType.toLowerCase();
  if (lower.includes("mp4") || lower.includes("m4a") || lower.includes("aac")) {
    return "m4a";
  }
  if (lower.includes("ogg")) return "ogg";
  if (lower.includes("wav")) return "wav";
  if (lower.includes("webm")) return "webm";
  return fallbackExt;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isLifeArea(value: unknown): value is LifeArea {
  return (
    typeof value === "string" &&
    (LIFE_AREAS as readonly string[]).includes(value)
  );
}

function parseInterpretedTasks(
  raw: unknown,
  fallbackArea: LifeArea,
  fallbackDate: string
): InterpretedVoiceTask[] {
  if (!Array.isArray(raw)) return [];
  const list: InterpretedVoiceTask[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const title = typeof item.title === "string" ? item.title.trim() : "";
    if (!title) continue;
    const area: LifeArea = isLifeArea(item.area) ? item.area : fallbackArea;
    const scheduledDate =
      item.scheduledDate === null
        ? null
        : typeof item.scheduledDate === "string" && item.scheduledDate.trim()
        ? item.scheduledDate.trim()
        : fallbackDate;
    const time =
      typeof item.time === "string" && item.time.trim() ? item.time.trim() : null;
    const durationMin =
      typeof item.durationMin === "number" && Number.isFinite(item.durationMin)
        ? Math.max(5, Math.min(240, Math.round(item.durationMin)))
        : 15;
    const subtasks = Array.isArray(item.subtasks)
      ? item.subtasks
          .filter(
            (s): s is string => typeof s === "string" && s.trim().length > 0
          )
          .map((s) => s.trim())
      : [];
    list.push({
      title,
      area,
      scheduledDate,
      time,
      durationMin,
      ...(subtasks.length > 0 ? { subtasks } : {}),
    });
  }
  return list;
}

const SPEECH_RMS_THRESHOLD = 0.022;
const SILENCE_RMS_THRESHOLD = 0.015;
const SILENCE_PAUSE_MS = 1450;

export function useVoiceRecorder({
  todayKey,
  defaultArea,
  onResult,
  onError,
  maxDurationSec = 90,
}: UseVoiceRecorderOptions): UseVoiceRecorderResult {
  const [status, setStatus] = useState<VoiceRecorderStatus>("idle");
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [isSupported, setIsSupported] = useState<boolean>(true);
  const [subtasksMode, setSubtasksMode] = useState<boolean>(false);
  const [liveSubtasks, setLiveSubtasks] = useState<string[]>([]);
  const [liveStage, setLiveStage] = useState<LiveSubtaskStage>("listening");
  const [isCheckingSegment, setIsCheckingSegment] = useState<boolean>(false);
  const [pauseCount, setPauseCount] = useState<number>(0);
  const [silenceReady, setSilenceReady] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const segmentRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const segmentStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const silenceIntervalRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const subtasksModeRef = useRef<boolean>(false);
  const discardSegmentRef = useRef<boolean>(false);
  const liveSubtasksRef = useRef<string[]>([]);
  const isRecordingSessionActiveRef = useRef<boolean>(false);
  const pauseTimestampsRef = useRef<number[]>([]);
  const mountedRef = useRef<boolean>(true);
  const selectedFormatRef = useRef<SupportedAudioFormat>({
    mimeType: "",
    extension: "webm",
  });

  const onResultRef = useRef(onResult);
  const onErrorRef = useRef(onError);
  const todayKeyRef = useRef(todayKey);
  const defaultAreaRef = useRef(defaultArea);

  useEffect(() => {
    onResultRef.current = onResult;
    onErrorRef.current = onError;
    todayKeyRef.current = todayKey;
    defaultAreaRef.current = defaultArea;
  }, [onResult, onError, todayKey, defaultArea]);

  useEffect(() => {
    mountedRef.current = true;
    const supported =
      typeof window !== "undefined" &&
      typeof navigator !== "undefined" &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== "undefined";
    setIsSupported(supported);

    return () => {
      mountedRef.current = false;
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (silenceIntervalRef.current !== null) {
        window.clearInterval(silenceIntervalRef.current);
        silenceIntervalRef.current = null;
      }
      isRecordingSessionActiveRef.current = false;
      if (audioContextRef.current) {
        void audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
      if (
        segmentRecorderRef.current &&
        segmentRecorderRef.current.state !== "inactive"
      ) {
        try {
          segmentRecorderRef.current.stop();
        } catch {
          // Ignore stop errors during unmount
        }
      }
      if (segmentStreamRef.current) {
        segmentStreamRef.current.getTracks().forEach((track) => track.stop());
        segmentStreamRef.current = null;
      }
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore stop errors during unmount
        }
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const enableSubtasksMode = useCallback(() => {
    if (subtasksModeRef.current) return;
    subtasksModeRef.current = true;
    // Discard whatever was already buffered in the rolling segment BEFORE entering subtasks mode
    discardSegmentRef.current = true;
    if (
      segmentRecorderRef.current &&
      segmentRecorderRef.current.state === "recording"
    ) {
      try {
        segmentRecorderRef.current.stop();
      } catch {
        // Ignore
      }
    }
    if (mountedRef.current) {
      setSubtasksMode(true);
      setLiveStage("listening");
    }
  }, []);

  const clearTimer = useCallback(() => {
    isRecordingSessionActiveRef.current = false;
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (silenceIntervalRef.current !== null) {
      window.clearInterval(silenceIntervalRef.current);
      silenceIntervalRef.current = null;
    }
    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    if (
      segmentRecorderRef.current &&
      segmentRecorderRef.current.state !== "inactive"
    ) {
      try {
        segmentRecorderRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    segmentRecorderRef.current = null;
    subtasksModeRef.current = false;
    discardSegmentRef.current = false;
    if (mountedRef.current) {
      setIsSpeaking(false);
      setSilenceReady(false);
      setIsCheckingSegment(false);
      setLiveStage("listening");
      setSubtasksMode(false);
    }
  }, []);

  const releaseStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (segmentStreamRef.current) {
      segmentStreamRef.current.getTracks().forEach((track) => track.stop());
      segmentStreamRef.current = null;
    }
  }, []);

  const uploadAndTranscribe = useCallback(async (blob: Blob, ext: string) => {
    if (!mountedRef.current) return;

    if (blob.size < 400) {
      setStatus("idle");
      onErrorRef.current("Grabación demasiado corta.");
      return;
    }

    setStatus("transcribing");

    try {
      const currentToday = todayKeyRef.current;
      const currentArea = defaultAreaRef.current;
      const weekdayEs = new Intl.DateTimeFormat("es-ES", {
        weekday: "long",
      }).format(parseDateKey(currentToday));

      const formData = new FormData();
      formData.append("file", blob, `dictation.${ext}`);
      formData.append("todayDate", currentToday);
      formData.append("weekday", weekdayEs);
      formData.append("defaultArea", currentArea);
      if (pauseTimestampsRef.current.length > 0) {
        formData.append(
          "pauseTimestamps",
          JSON.stringify(pauseTimestampsRef.current)
        );
      }
      if (liveSubtasksRef.current.length > 0) {
        formData.append(
          "confirmedSubtasks",
          JSON.stringify(liveSubtasksRef.current)
        );
      }

      const res = await fetch("/api/transcribe", {
        method: "POST",
        body: formData,
      });

      const payload: unknown = await res.json().catch(() => null);

      if (!res.ok) {
        const errMsg =
          isRecord(payload) && typeof payload.error === "string"
            ? payload.error
            : res.status === 429
            ? "Límite temporal alcanzado. Reintenta en unos segundos."
            : "No se pudo transcribir el audio.";
        if (mountedRef.current) {
          setStatus("idle");
          onErrorRef.current(errMsg);
        }
        return;
      }

      const text =
        isRecord(payload) && typeof payload.text === "string"
          ? payload.text.trim()
          : "";
      const tasks = isRecord(payload)
        ? parseInterpretedTasks(payload.tasks, currentArea, currentToday)
        : [];

      // Keep 1-to-1 consistency with confirmed live subtasks if the final pass dropped any
      const capturedLive = liveSubtasksRef.current;
      if (capturedLive.length > 0 && tasks.length > 0) {
        const lastIdx = tasks.length - 1;
        const existingSubs = tasks[lastIdx].subtasks ?? [];
        if (existingSubs.length < capturedLive.length) {
          tasks[lastIdx] = { ...tasks[lastIdx], subtasks: [...capturedLive] };
        }
      }

      if (mountedRef.current) {
        setStatus("idle");
        setLiveSubtasks([]);
        liveSubtasksRef.current = [];
        if (text || tasks.length > 0) {
          onResultRef.current({ text, tasks });
        } else {
          onErrorRef.current("No se detectó voz en la grabación.");
        }
      }
    } catch {
      if (mountedRef.current) {
        setStatus("idle");
        onErrorRef.current("Sin conexión para transcribir el audio.");
      }
    }
  }, []);

  const stopRecording = useCallback(() => {
    clearTimer();
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch {
        releaseStream();
        if (mountedRef.current) {
          setStatus("idle");
        }
      }
    } else {
      releaseStream();
      if (mountedRef.current) {
        setStatus("idle");
      }
    }
  }, [clearTimer, releaseStream]);

  const startRecording = useCallback(async () => {
    if (status !== "idle") return;

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      onErrorRef.current("Tu navegador no soporta grabación de audio.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      chunksRef.current = [];

      const format = pickSupportedAudioFormat();
      selectedFormatRef.current = format;

      const options: MediaRecorderOptions = format.mimeType
        ? { mimeType: format.mimeType }
        : {};
      const recorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        clearTimer();
        releaseStream();
        mediaRecorderRef.current = null;
        if (mountedRef.current) {
          setStatus("idle");
          onErrorRef.current("Error durante la grabación de audio.");
        }
      };

      recorder.onstop = () => {
        clearTimer();
        releaseStream();
        mediaRecorderRef.current = null;

        const chosenMime =
          recorder.mimeType ||
          selectedFormatRef.current.mimeType ||
          "audio/webm";
        const ext = extensionFromMime(
          chosenMime,
          selectedFormatRef.current.extension
        );
        const audioBlob = new Blob(chunksRef.current, { type: chosenMime });
        chunksRef.current = [];

        void uploadAndTranscribe(audioBlob, ext);
      };

      recorder.start();
      isRecordingSessionActiveRef.current = true;
      setElapsedSec(0);
      setSubtasksMode(false);
      subtasksModeRef.current = false;
      discardSegmentRef.current = false;
      setLiveSubtasks([]);
      liveSubtasksRef.current = [];
      setLiveStage("listening");
      setIsCheckingSegment(false);
      setPauseCount(0);
      setSilenceReady(false);
      setIsSpeaking(false);
      pauseTimestampsRef.current = [];
      setStatus("recording");

      const startedAt = Date.now();
      timerRef.current = window.setInterval(() => {
        const secs = Math.floor((Date.now() - startedAt) / 1000);
        if (mountedRef.current) {
          setElapsedSec(secs);
        }
        if (secs >= maxDurationSec) {
          stopRecording();
        }
      }, 250);

      // Rolling segment recorder on a cloned stream so every pause transcribes live
      // via Groq Whisper — works identically in Opera, Chrome, Edge, Firefox & Safari.
      const segStream = stream.clone();
      segmentStreamRef.current = segStream;
      let segChunks: Blob[] = [];
      let segmentHadSpeech = false;

      const transcribeLiveSegment = async (segBlob: Blob, segExt: string) => {
        if (!mountedRef.current || !isRecordingSessionActiveRef.current) return;
        if (segBlob.size < 2200) {
          if (subtasksModeRef.current) setLiveStage("listening");
          return;
        }

        const wasSubtasksMode = subtasksModeRef.current;
        setIsCheckingSegment(true);
        if (wasSubtasksMode) {
          setLiveStage("processing");
        }
        try {
          const fd = new FormData();
          fd.append("file", segBlob, `segment.${segExt}`);
          const res = await fetch("/api/transcribe-live", {
            method: "POST",
            body: fd,
          });
          if (!res.ok || !mountedRef.current || !isRecordingSessionActiveRef.current) {
            return;
          }
          const data: unknown = await res.json().catch(() => null);
          const segText =
            isRecord(data) && typeof data.text === "string"
              ? data.text.trim()
              : "";
          if (!segText) {
            if (subtasksModeRef.current) setLiveStage("listening");
            return;
          }

          if (!subtasksModeRef.current) {
            const match = segText.match(SUBTASK_TRIGGER_RE);
            if (match && typeof match.index === "number") {
              subtasksModeRef.current = true;
              setSubtasksMode(true);
              const trailing = segText
                .slice(match.index + match[0].length)
                .trim();
              const firstSub = cleanLiveSubtaskText(trailing);
              if (firstSub) {
                liveSubtasksRef.current = [...liveSubtasksRef.current, firstSub];
                setLiveSubtasks([...liveSubtasksRef.current]);
              }
              setSilenceReady(true);
              setLiveStage("saved");
            }
          } else {
            const nextSub = cleanLiveSubtaskText(segText);
            if (nextSub) {
              liveSubtasksRef.current = [...liveSubtasksRef.current, nextSub];
              setLiveSubtasks([...liveSubtasksRef.current]);
              setSilenceReady(true);
              setLiveStage("saved");
            } else {
              setLiveStage("listening");
            }
          }
        } catch {
          if (mountedRef.current && subtasksModeRef.current) {
            setLiveStage("listening");
          }
        } finally {
          if (mountedRef.current) {
            setIsCheckingSegment(false);
          }
        }
      };

      const startNextSegmentRecorder = () => {
        if (!isRecordingSessionActiveRef.current || !segmentStreamRef.current) {
          return;
        }
        try {
          segChunks = [];
          segmentHadSpeech = false;
          const segRec = new MediaRecorder(segmentStreamRef.current, options);
          segmentRecorderRef.current = segRec;
          segRec.ondataavailable = (ev: BlobEvent) => {
            if (ev.data && ev.data.size > 0) {
              segChunks.push(ev.data);
            }
          };
          segRec.onstop = () => {
            const mime =
              segRec.mimeType || format.mimeType || "audio/webm";
            const segExt = extensionFromMime(mime, format.extension);
            const blob = new Blob(segChunks, { type: mime });
            const hadSpeech = segmentHadSpeech;
            const shouldDiscard = discardSegmentRef.current;
            discardSegmentRef.current = false;
            if (isRecordingSessionActiveRef.current) {
              startNextSegmentRecorder();
              if (hadSpeech && !shouldDiscard) {
                void transcribeLiveSegment(blob, segExt);
              }
            }
          };
          segRec.start();
        } catch {
          // Progressive enhancement; never interrupt main MediaRecorder
        }
      };

      startNextSegmentRecorder();

      // Start Web Audio adaptive RMS silence detector (works in Opera & all modern browsers)
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioContextRef.current = ctx;
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 1024;
          source.connect(analyser);
          const samples = new Uint8Array(analyser.fftSize);

          let hasSpoken = false;
          let silenceStartedAt: number | null = null;
          let pauseRegisteredForCurrentSilence = false;
          let noiseFloor = 0.012;
          let recentPeak = 0.04;

          silenceIntervalRef.current = window.setInterval(() => {
            if (!mountedRef.current) return;
            analyser.getByteTimeDomainData(samples);
            let sumSquares = 0;
            for (let i = 0; i < samples.length; i += 1) {
              const normalized = (samples[i] - 128) / 128;
              sumSquares += normalized * normalized;
            }
            const rms = Math.sqrt(sumSquares / samples.length);

            if (rms < noiseFloor) {
              noiseFloor = noiseFloor * 0.7 + rms * 0.3;
            } else {
              noiseFloor = Math.min(0.035, noiseFloor * 0.992 + rms * 0.008);
            }
            recentPeak = Math.max(0.03, recentPeak * 0.96, rms);

            const speechThreshold = Math.max(
              SPEECH_RMS_THRESHOLD,
              noiseFloor * 2.1,
              recentPeak * 0.42
            );
            const silenceThreshold = Math.max(
              SILENCE_RMS_THRESHOLD,
              noiseFloor * 1.65,
              recentPeak * 0.3
            );

            if (rms >= speechThreshold) {
              hasSpoken = true;
              segmentHadSpeech = true;
              silenceStartedAt = null;
              if (pauseRegisteredForCurrentSilence) {
                pauseRegisteredForCurrentSilence = false;
                setSilenceReady(false);
                if (subtasksModeRef.current) {
                  setLiveStage("listening");
                }
              }
              setIsSpeaking(true);
            } else if (rms < silenceThreshold) {
              setIsSpeaking(false);
              if (hasSpoken && !pauseRegisteredForCurrentSilence) {
                const now = Date.now();
                if (silenceStartedAt === null) {
                  silenceStartedAt = now;
                } else if (now - silenceStartedAt >= SILENCE_PAUSE_MS) {
                  pauseRegisteredForCurrentSilence = true;
                  const pauseSec = Number(((now - startedAt) / 1000).toFixed(2));
                  pauseTimestampsRef.current.push(pauseSec);

                  if (subtasksModeRef.current) {
                    setPauseCount((c) => c + 1);
                    setLiveStage("processing");
                  }

                  // Flush rolling segment to Whisper live so "subtarea" & each subtask appear immediately
                  if (
                    segmentRecorderRef.current &&
                    segmentRecorderRef.current.state === "recording"
                  ) {
                    try {
                      segmentRecorderRef.current.stop();
                    } catch {
                      // Ignore
                    }
                  }
                }
              }
            }
          }, 80);
        }
      } catch {
        // Silence visual cue is progressive enhancement; never block recording
      }
    } catch (err: unknown) {
      releaseStream();
      if (mountedRef.current) {
        setStatus("idle");
        if (err instanceof DOMException) {
          if (
            err.name === "NotAllowedError" ||
            err.name === "PermissionDeniedError"
          ) {
            onErrorRef.current("Permiso de micrófono denegado.");
            return;
          }
          if (err.name === "NotFoundError") {
            onErrorRef.current("No se encontró ningún micrófono.");
            return;
          }
        }
        onErrorRef.current("No se pudo iniciar el micrófono.");
      }
    }
  }, [
    status,
    maxDurationSec,
    clearTimer,
    releaseStream,
    uploadAndTranscribe,
    stopRecording,
  ]);

  const toggleRecording = useCallback(() => {
    if (status === "recording") {
      stopRecording();
    } else if (status === "idle") {
      void startRecording();
    }
  }, [status, startRecording, stopRecording]);

  return {
    status,
    elapsedSec,
    isSupported,
    subtasksMode,
    enableSubtasksMode,
    liveSubtasks,
    liveStage,
    isCheckingSegment,
    pauseCount,
    silenceReady,
    isSpeaking,
    startRecording,
    stopRecording,
    toggleRecording,
  };
}
