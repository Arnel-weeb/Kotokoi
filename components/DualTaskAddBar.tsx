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
    liveStage,
    isCheckingSegment,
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
            isRecording &&
            subtasksMode &&
            (liveStage === "processing" || isCheckingSegment)
              ? "bg-[#D97706] text-[#FFFFFF] ring-2 ring-[#FDE68A]/85"
              : isRecording && subtasksMode && liveStage === "saved"
              ? "bg-[#15803D] text-[#FFFFFF] ring-2 ring-[#86EFAC]/85"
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

      {/* 2-Stage Live Subtasks Card: Amber "Escuchado · procesando" -> Green "Procesada · di la siguiente" */}
      {isRecording && subtasksMode ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl bg-[#161616]/95 border border-white/15 text-white px-3 py-2.5 space-y-2 text-xs font-mono shadow-sm animate-fade-in"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#F97316]">
              <Layers className="w-3.5 h-3.5" />
              Subtareas ({liveSubtasks.length})
            </span>

            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-all ${
                liveStage === "processing" || isCheckingSegment
                  ? "bg-[#D97706] text-white"
                  : liveStage === "saved"
                  ? "bg-[#15803D] text-white"
                  : "bg-white/10 text-white/85"
              }`}
            >
              {liveStage === "processing" || isCheckingSegment ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Escuchado · procesando…</span>
                </>
              ) : liveStage === "saved" ? (
                <>
                  <Check className="w-3 h-3 stroke-[3]" />
                  <span>Procesada · di la siguiente</span>
                </>
              ) : (
                <>
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSpeaking
                        ? "bg-[#F97316] animate-ping"
                        : "bg-white/50"
                    }`}
                  />
                  <span>Escuchando subtarea…</span>
                </>
              )}
            </span>
          </div>

          {liveSubtasks.length > 0 ||
          liveStage === "processing" ||
          isCheckingSegment ? (
            <ul className="space-y-1">
              {liveSubtasks.map((sub, idx) => (
                <li
                  key={`${idx}-${sub}`}
                  className="flex items-center gap-2 bg-[#15803D]/20 border border-[#34D399]/30 rounded-lg px-2 py-1"
                >
                  <span className="w-4 h-4 rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                  <span className="truncate">{sub}</span>
                </li>
              ))}
              {liveStage === "processing" || isCheckingSegment ? (
                <li className="flex items-center gap-2 bg-[#D97706]/20 border border-[#F59E0B]/35 rounded-lg px-2 py-1 text-[#FDE68A] animate-pulse">
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span>Procesando subtarea #{liveSubtasks.length + 1}…</span>
                </li>
              ) : null}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
