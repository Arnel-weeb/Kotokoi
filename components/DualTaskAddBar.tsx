"use client";

import React from "react";
import { Check, Layers, Loader2, Mic, Square } from "lucide-react";
import { LifeArea } from "../lib/types";
import { TranscribeApiResponse } from "../lib/voiceTypes";
import { useVoiceRecorder } from "../lib/useVoiceRecorder";

/** Custom icon: Notepad with Pencil (manual task creation) */
export function NotepadPencilIcon({
  className = "w-6 h-6",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M8 2.5v3" />
      <path d="M12 2.5v3" />
      <path d="M16 2.5v3" />
      <path d="M19 10V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h4.5" />
      <path d="M8.5 10h5.5" />
      <path d="M8.5 14h3.5" />
      <path d="M19.8 13.2a1.6 1.6 0 0 1 2.2 2.2l-5.2 5.2-3 .8.8-3 5.2-5.2Z" />
    </svg>
  );
}

export interface DualTaskAddBarProps {
  todayKey: string;
  defaultArea: LifeArea;
  onManualAdd: () => void;
  onVoiceResult: (result: TranscribeApiResponse) => void;
  onVoiceError: (message: string) => void;
  rightSlot?: React.ReactNode;
}

/**
 * Pure two-icon task creation bar:
 * - Left:  Notepad + Pencil -> opens manual task creation/editor
 * - Right: Mic -> triggers voice-to-text dictation directly with live silence-pause indicator
 */
export function DualTaskAddBar({
  todayKey,
  defaultArea,
  onManualAdd,
  onVoiceResult,
  onVoiceError,
  rightSlot,
}: DualTaskAddBarProps) {
  const {
    status,
    elapsedSec,
    subtasksMode,
    enableSubtasksMode,
    liveSubtasks,
    isCheckingSegment,
    pauseCount,
    silenceReady,
    isSpeaking,
    toggleRecording,
  } = useVoiceRecorder({
    todayKey,
    defaultArea,
    onResult: onVoiceResult,
    onError: onVoiceError,
  });

  const isRecording = status === "recording";
  const isTranscribing = status === "transcribing";

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        {/* Button 1: Manual creation (Notepad + Pencil) */}
        <button
          type="button"
          onClick={onManualAdd}
          aria-label="Nueva tarea manual"
          title="Escribir tarea"
          className="flex-1 h-12 rounded-2xl bg-[#FFFFFF]/95 dark:bg-[#1B1B1B]/95 hover:bg-[#FFFFFF] dark:hover:bg-[#383029] border border-[#EAEAEA] dark:border-[#2A2A2A] hover:border-[#F97316]/60 text-[#F97316] shadow-[0_8px_20px_-6px_rgba(22,10,2,0.32)] flex items-center justify-center cursor-pointer active:scale-[0.97] transition-all"
        >
          <NotepadPencilIcon className="w-[22px] h-[22px]" />
        </button>

        {/* Button 2: Voice-to-text creation (Microphone) */}
        <button
          type="button"
          onClick={() => {
            void toggleRecording();
          }}
          disabled={isTranscribing}
          aria-label={
            isRecording
              ? "Detener dictado"
              : isTranscribing
              ? "Transcribiendo"
              : "Dictar tarea por voz"
          }
          title={isRecording ? "Detener grabación" : "Dictar por voz"}
          className={`flex-1 h-12 rounded-2xl shadow-[0_8px_20px_-6px_rgba(22,10,2,0.36)] flex items-center justify-center gap-2 cursor-pointer active:scale-[0.97] transition-all disabled:cursor-wait ${
            isRecording && subtasksMode && silenceReady
              ? "bg-[#2F7D57] text-[#FFFFFF] ring-2 ring-[#86EFAC]/85"
              : isRecording
              ? "bg-[#C23B2B] text-[#FFFFFF] ring-2 ring-[#FCA5A5]/75"
              : isTranscribing
              ? "bg-[#111111] text-[#FFFFFF]"
              : "bg-[#F97316] hover:bg-[#EA580C] text-[#FFFFFF]"
          }`}
        >
          {isRecording ? (
            <>
              <Square className="w-4 h-4 fill-current" />
              <span className="text-xs font-mono font-bold tabular-nums">
                {Math.floor(elapsedSec / 60)}:
                {String(elapsedSec % 60).padStart(2, "0")}
              </span>
            </>
          ) : isTranscribing ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Mic className="w-[21px] h-[21px]" />
          )}
        </button>

        {rightSlot ?? null}
      </div>

      {/* While recording: 1-tap "+ Subtareas" trigger (also auto-activates if browser hears "subtareas") */}
      {isRecording && !subtasksMode ? (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={enableSubtasksMode}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#111111]/88 hover:bg-[#1B1B1B] text-[#FFFFFF] border border-white/15 text-[11px] font-mono font-semibold shadow-sm cursor-pointer active:scale-95 transition-all"
          >
            <Layers className="w-3.5 h-3.5 text-[#F97316]" />
            <span>+ Subtareas</span>
          </button>
        </div>
      ) : null}

      {/* Live Subtasks Card + Silence-Pause Indicator — ONLY shown once subtasks mode is active */}
      {isRecording && subtasksMode ? (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-xl px-3 py-2.5 space-y-2 text-xs font-mono transition-all duration-200 border shadow-sm animate-fade-in ${
            silenceReady
              ? "bg-[#1F5138]/95 border-[#6EE7B7]/60 text-[#ECFDF5]"
              : "bg-[#111111]/92 border-white/12 text-[#FFFFFF]"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {silenceReady ? (
                <>
                  <span className="w-4 h-4 rounded-full bg-[#34D399] text-[#064E3B] flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                  <span className="font-semibold truncate">
                    Pausa lista · di la siguiente subtarea
                  </span>
                </>
              ) : isCheckingSegment ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F97316] shrink-0" />
                  <span className="truncate opacity-90">Guardando subtarea…</span>
                </>
              ) : (
                <>
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      isSpeaking
                        ? "bg-[#F97316] animate-ping"
                        : "bg-[#A3A3A3]/70"
                    }`}
                  />
                  <span className="truncate opacity-90">
                    Subtareas ({liveSubtasks.length}) · haz silencio para separar
                  </span>
                </>
              )}
            </div>

            {pauseCount > 0 ? (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                  silenceReady
                    ? "bg-[#34D399]/25 text-[#A7F3D0]"
                    : "bg-white/10 text-[#FFFFFF]"
                }`}
              >
                {pauseCount} {pauseCount === 1 ? "pausa" : "pausas"}
              </span>
            ) : null}
          </div>

          {liveSubtasks.length > 0 ? (
            <ul className="space-y-1">
              {liveSubtasks.map((sub, idx) => (
                <li
                  key={`${idx}-${sub}`}
                  className="flex items-center gap-2 bg-white/10 rounded-lg px-2 py-1"
                >
                  <span className="text-[10px] font-bold text-[#F97316]">
                    {idx + 1}.
                  </span>
                  <span className="truncate">{sub}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
