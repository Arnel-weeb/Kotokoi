"use client";

import React from "react";
import {
  Home,
  Mic,
  Plus,
  Calendar,
  Inbox,
  Square,
  Loader2,
  Check,
  Layers,
} from "lucide-react";
import { AppTab, LifeArea } from "../lib/types";
import { TranscribeApiResponse } from "../lib/voiceTypes";
import { useVoiceRecorder } from "../lib/useVoiceRecorder";

export interface BottomNavProps {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  inboxCount: number;
  todayKey: string;
  defaultArea: LifeArea;
  onQuickAddManual: () => void;
  onVoiceResult: (result: TranscribeApiResponse) => void;
  onVoiceError: (message: string) => void;
}

/**
 * Signature KOTOKOI floating obsidian bottom navigation pill:
 * [ Hoy ] [ Hablar (Voice) ]  ( + )  [ Agenda ] [ Backlog ]
 */
export function BottomNav({
  activeTab,
  setActiveTab,
  inboxCount,
  todayKey,
  defaultArea,
  onQuickAddManual,
  onVoiceResult,
  onVoiceError,
}: BottomNavProps) {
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
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-28px)] max-w-[372px] pointer-events-none pb-[env(safe-area-inset-bottom)]">
      {/* Floating Voice Status / Subtasks Silence-Pause Cue above nav bar */}
      {isRecording || isTranscribing ? (
        <div className="mb-3 flex flex-col items-center gap-1.5">
          {isRecording && !subtasksMode ? (
            <button
              type="button"
              onClick={enableSubtasksMode}
              className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#161616]/95 hover:bg-[#242424] text-white border border-white/15 text-[11px] font-mono font-semibold shadow-lg cursor-pointer active:scale-95 transition-all"
            >
              <Layers className="w-3.5 h-3.5 text-[#F97316]" />
              <span>+ Subtareas</span>
            </button>
          ) : null}

          {isRecording && subtasksMode ? (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-auto w-full rounded-2xl bg-[#161616]/95 border border-white/15 text-white p-3 shadow-2xl space-y-2 animate-fade-in"
            >
              {/* 2-Stage Status Header: (1) Amber "Escuchado · procesando" -> (2) Green "✓ Procesada · di la siguiente" */}
              <div className="flex items-center justify-between gap-2 text-xs font-mono">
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

              {/* Live Subtasks List + In-Flight Processing Placeholder */}
              {liveSubtasks.length > 0 ||
              liveStage === "processing" ||
              isCheckingSegment ? (
                <ul className="space-y-1 max-h-36 overflow-y-auto pr-0.5">
                  {liveSubtasks.map((sub, idx) => (
                    <li
                      key={`${idx}-${sub}`}
                      className="flex items-center gap-2 text-xs bg-[#15803D]/20 border border-[#34D399]/30 rounded-lg px-2.5 py-1.5 animate-fade-in"
                    >
                      <span className="w-4 h-4 rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                      <span className="truncate text-white/95">{sub}</span>
                    </li>
                  ))}

                  {liveStage === "processing" || isCheckingSegment ? (
                    <li className="flex items-center gap-2 text-xs bg-[#D97706]/20 border border-[#F59E0B]/35 rounded-lg px-2.5 py-1.5 text-[#FDE68A] animate-pulse">
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      <span>Procesando subtarea #{liveSubtasks.length + 1}…</span>
                    </li>
                  ) : null}
                </ul>
              ) : null}
            </div>
          ) : isTranscribing ? (
            <div className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#161616]/95 text-white border border-white/15 text-xs font-mono shadow-lg">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F97316]" />
              <span>Interpretando…</span>
            </div>
          ) : null}
        </div>
      ) : null}

      <nav
        aria-label="Navegación"
        className="pointer-events-auto h-[68px] rounded-full bg-[#121212] dark:bg-[#191919] border border-white/[0.06] px-2 flex items-center justify-between shadow-[0_16px_38px_-8px_rgba(0,0,0,0.45)]"
      >
        {/* 1. Hoy */}
        <button
          type="button"
          onClick={() => setActiveTab("today")}
          aria-label="Hoy"
          className={`w-[58px] h-[56px] rounded-full flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer active:scale-90 ${
            activeTab === "today"
              ? "bg-white text-[#111111] shadow-sm"
              : "text-[#CFCFCF] hover:text-white"
          }`}
        >
          <Home className="w-[20px] h-[20px] stroke-[2]" />
          <span className="text-[10px] font-medium leading-none">Hoy</span>
        </button>

        {/* 2. Hablar (Direct Voice-to-Text) */}
        <button
          type="button"
          onClick={() => {
            void toggleRecording();
          }}
          disabled={isTranscribing}
          aria-label={isRecording ? "Detener dictado" : "Hablar"}
          className={`w-[58px] h-[56px] rounded-full flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer active:scale-90 disabled:cursor-wait ${
            isRecording &&
            subtasksMode &&
            (liveStage === "processing" || isCheckingSegment)
              ? "bg-[#D97706] text-white"
              : isRecording && subtasksMode && liveStage === "saved"
              ? "bg-[#15803D] text-white"
              : isRecording
              ? "bg-[#DC2626] text-white animate-pulse"
              : isTranscribing
              ? "bg-[#262626] text-[#F97316]"
              : "text-[#CFCFCF] hover:text-white"
          }`}
        >
          {isRecording ? (
            <>
              <Square className="w-4 h-4 fill-current" />
              <span className="text-[10px] font-mono font-bold leading-none tabular-nums">
                {Math.floor(elapsedSec / 60)}:
                {String(elapsedSec % 60).padStart(2, "0")}
              </span>
            </>
          ) : isTranscribing ? (
            <>
              <Loader2 className="w-[19px] h-[19px] animate-spin" />
              <span className="text-[10px] font-medium leading-none">…</span>
            </>
          ) : (
            <>
              <Mic className="w-[20px] h-[20px] stroke-[2]" />
              <span className="text-[10px] font-medium leading-none">Hablar</span>
            </>
          )}
        </button>

        {/* 3. Center Elevated Orange (+) FAB */}
        <button
          type="button"
          onClick={onQuickAddManual}
          aria-label="Nueva tarea"
          title="Nueva tarea (N)"
          className="w-[62px] h-[62px] -mt-7 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white flex items-center justify-center shadow-[0_10px_24px_-4px_rgba(249,115,22,0.6)] ring-4 ring-[#FAFAFA] dark:ring-[#111111] cursor-pointer active:scale-90 transition-all shrink-0"
        >
          <span className="w-8 h-8 rounded-full border-2 border-white/90 flex items-center justify-center">
            <Plus className="w-5 h-5 stroke-[2.6]" />
          </span>
        </button>

        {/* 4. Agenda (Week View) */}
        <button
          type="button"
          onClick={() => setActiveTab("week")}
          aria-label="Agenda"
          className={`w-[58px] h-[56px] rounded-full flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer active:scale-90 ${
            activeTab === "week"
              ? "bg-white text-[#111111] shadow-sm"
              : "text-[#CFCFCF] hover:text-white"
          }`}
        >
          <Calendar className="w-[20px] h-[20px] stroke-[2]" />
          <span className="text-[10px] font-medium leading-none">Agenda</span>
        </button>

        {/* 5. Backlog (Inbox) */}
        <button
          type="button"
          onClick={() => setActiveTab("areas")}
          aria-label="Backlog"
          className={`relative w-[58px] h-[56px] rounded-full flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer active:scale-90 ${
            activeTab === "areas"
              ? "bg-white text-[#111111] shadow-sm"
              : "text-[#CFCFCF] hover:text-white"
          }`}
        >
          <Inbox className="w-[20px] h-[20px] stroke-[2]" />
          <span className="text-[10px] font-medium leading-none">Backlog</span>
          {inboxCount > 0 ? (
            <span className="absolute top-1.5 right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#F97316] text-white text-[9px] font-bold flex items-center justify-center">
              {inboxCount > 9 ? "9+" : inboxCount}
            </span>
          ) : null}
        </button>
      </nav>
    </div>
  );
}
