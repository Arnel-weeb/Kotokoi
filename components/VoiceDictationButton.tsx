"use client";

import React from "react";
import { Mic, Square, Loader2 } from "lucide-react";
import { LifeArea } from "../lib/types";
import { TranscribeApiResponse } from "../lib/voiceTypes";
import { useVoiceRecorder } from "../lib/useVoiceRecorder";

export interface VoiceDictationButtonProps {
  todayKey: string;
  defaultArea: LifeArea;
  onResult: (result: TranscribeApiResponse) => void;
  onError: (message: string) => void;
  size?: "sm" | "md";
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function VoiceDictationButton({
  todayKey,
  defaultArea,
  onResult,
  onError,
  size = "sm",
}: VoiceDictationButtonProps) {
  const {
    status,
    elapsedSec,
    subtasksMode,
    pauseCount,
    silenceReady,
    isSupported,
    toggleRecording,
  } = useVoiceRecorder({
    todayKey,
    defaultArea,
    onResult,
    onError,
  });

  if (!isSupported) return null;

  const isRecording = status === "recording";
  const isTranscribing = status === "transcribing";
  const showPauseCue = isRecording && subtasksMode && silenceReady;
  const baseHeight = size === "md" ? "h-9 min-w-9" : "h-8 min-w-8";

  return (
    <button
      type="button"
      onClick={toggleRecording}
      disabled={isTranscribing}
      aria-pressed={isRecording}
      aria-label={
        isRecording
          ? "Detener dictado"
          : isTranscribing
          ? "Interpretando audio"
          : "Dictar tarea por voz"
      }
      title={
        isRecording
          ? showPauseCue
            ? "Pausa lista · di la siguiente subtarea"
            : "Detener dictado"
          : isTranscribing
          ? "Interpretando..."
          : "Dictar por voz"
      }
      className={`${baseHeight} rounded-full inline-flex items-center justify-center gap-1.5 shrink-0 transition-all cursor-pointer active:scale-90 ${
        showPauseCue
          ? "px-2.5 bg-[#2F7D57] text-[#FFFDF9] ring-4 ring-[#6EE7B7]/40 shadow-sm"
          : isRecording
          ? "px-2.5 bg-[#D16D3A] text-[#FFFDF9] ring-4 ring-[#D16D3A]/30 shadow-sm"
          : isTranscribing
          ? "px-2 bg-[#EFE5D4] dark:bg-[#3A322B] text-[#88583B] dark:text-[#E59E73] cursor-wait"
          : "bg-[#EFE5D4]/85 hover:bg-[#E4D5BC] dark:bg-[#3A322B] dark:hover:bg-[#493E35] text-[#5C4E3C] dark:text-[#E5D8C6] hover:text-[#D16D3A]"
      }`}
    >
      {isRecording ? (
        <>
          <span
            className={`w-2 h-2 rounded-full ${
              showPauseCue ? "bg-[#A7F3D0]" : "bg-[#FFFDF9] animate-pulse"
            }`}
          />
          <span className="text-[11px] font-mono font-semibold tabular-nums">
            {showPauseCue ? `✓ ${pauseCount}` : formatTimer(elapsedSec)}
          </span>
          <Square className="w-2.5 h-2.5 fill-current" />
        </>
      ) : isTranscribing ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <Mic className="w-4 h-4" />
      )}
    </button>
  );
}
