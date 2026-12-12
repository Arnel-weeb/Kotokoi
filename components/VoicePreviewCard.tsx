"use client";

import React, { useRef, useState } from "react";
import {
  Check,
  X,
  Clock,
  Calendar,
  Sun,
  ArrowRight,
  Inbox,
  Sparkles,
  Repeat,
  SlidersHorizontal,
  Plus,
  Layers,
} from "lucide-react";
import {
  AREA_META,
  DURATION_PRESETS,
  LIFE_AREAS,
  LifeArea,
  RecurrenceRule,
} from "../lib/types";
import { addDays, formatMinutesCompact } from "../lib/dates";
import { InterpretedVoiceTask } from "../lib/voiceTypes";
import { AreaIcon } from "./AreaIcon";
import { CompactTimePickerPanel } from "./CompactTimePicker";

export interface VoicePreviewCardProps {
  drafts: InterpretedVoiceTask[];
  todayKey: string;
  defaultArea?: LifeArea;
  onChangeDrafts: (next: InterpretedVoiceTask[]) => void;
  onConfirm: () => void;
  onCancel: () => void;
}

const RECURRENCE_CYCLE: readonly RecurrenceRule[] = [
  "none",
  "daily",
  "weekdays",
  "weekly",
];
const RECURRENCE_SHORT: Record<RecurrenceRule, string> = {
  none: "1×",
  daily: "1d",
  weekdays: "L-V",
  weekly: "7d",
};

function formatCompactDateBadge(
  scheduledDate: string | null,
  todayKey: string
): { kind: "today" | "tomorrow" | "inbox" | "date"; label: string } {
  if (scheduledDate === null) return { kind: "inbox", label: "" };
  if (scheduledDate === todayKey) return { kind: "today", label: "Hoy" };
  if (scheduledDate === addDays(todayKey, 1))
    return { kind: "tomorrow", label: "+1d" };
  return {
    kind: "date",
    label: `${scheduledDate.slice(8, 10)}/${scheduledDate.slice(5, 7)}`,
  };
}

export function VoicePreviewCard({
  drafts,
  todayKey,
  defaultArea = "casa",
  onChangeDrafts,
  onConfirm,
  onCancel,
}: VoicePreviewCardProps) {
  // Auto-open quick tray when there is only 1 draft so forgotten params are immediately 1 tap away
  const [expandedIndex, setExpandedIndex] = useState<number | null>(
    drafts.length === 1 ? 0 : null
  );
  const [timePickerIndex, setTimePickerIndex] = useState<number | null>(null);
  const dateInputRefs = useRef<Record<number, HTMLInputElement | null>>({});

  if (drafts.length === 0) return null;

  const openDatePicker = (index: number) => {
    const input = dateInputRefs.current[index];
    if (!input) return;
    if (typeof input.showPicker === "function") {
      try {
        input.showPicker();
        return;
      } catch {
        // Fallback below
      }
    }
    input.focus();
    input.click();
  };

  const tomorrowKey = addDays(todayKey, 1);

  const updateDraft = (
    index: number,
    patch: Partial<InterpretedVoiceTask>
  ) => {
    onChangeDrafts(
      drafts.map((item, i) => (i === index ? { ...item, ...patch } : item))
    );
  };

  const cycleDuration = (index: number) => {
    const current = drafts[index]?.durationMin ?? 15;
    const idx = DURATION_PRESETS.findIndex((d) => d >= current);
    const next =
      DURATION_PRESETS[(idx >= 0 ? idx + 1 : 0) % DURATION_PRESETS.length];
    updateDraft(index, { durationMin: next });
  };

  const cycleRecurrence = (index: number) => {
    const current: RecurrenceRule = drafts[index]?.recurrence ?? "none";
    const next =
      RECURRENCE_CYCLE[
        (RECURRENCE_CYCLE.indexOf(current) + 1) % RECURRENCE_CYCLE.length
      ];
    updateDraft(index, { recurrence: next });
  };

  const removeDraft = (index: number) => {
    const next = drafts.filter((_, i) => i !== index);
    if (next.length === 0) {
      onCancel();
      return;
    }
    if (expandedIndex === index) setExpandedIndex(null);
    else if (expandedIndex !== null && expandedIndex > index) {
      setExpandedIndex(expandedIndex - 1);
    }
    onChangeDrafts(next);
  };

  const addEmptyDraft = () => {
    const nextIndex = drafts.length;
    onChangeDrafts([
      ...drafts,
      {
        title: "",
        area: defaultArea,
        scheduledDate: todayKey,
        time: null,
        durationMin: 15,
        energy: "medium",
        recurrence: "none",
        notes: "",
      },
    ]);
    setExpandedIndex(nextIndex);
  };

  const validCount = drafts.filter((d) => d.title.trim().length > 0).length;

  return (
    <div className="rounded-[24px] bg-[#FFFFFF] dark:bg-[#1B1B1B] border border-[#EAEAEA] dark:border-[#2A2A2A] shadow-[0_12px_28px_-6px_rgba(22,10,2,0.38)] p-3 space-y-2.5 animate-slide-up">
      {/* Compact Top HUD Row */}
      <div className="flex items-center justify-between px-1">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-[#111111] dark:text-[#FB923C]">
          <Sparkles className="w-3.5 h-3.5 text-[#F97316]" />
          <span>{drafts.length}</span>
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={addEmptyDraft}
            aria-label="Añadir otra tarea"
            title="+"
            className="w-7 h-7 rounded-full bg-[#F2F2F2]/80 hover:bg-[#E4D5BC] dark:bg-[#262626] text-[#525252] dark:text-[#E5E5E5] flex items-center justify-center cursor-pointer active:scale-90 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancelar"
            className="w-7 h-7 rounded-full hover:bg-[#F2F2F2] dark:hover:bg-[#262626] text-[#737373] flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Draft Rows */}
      <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-0.5">
        {drafts.map((draft, idx) => {
          const areaMeta = AREA_META[draft.area];
          const dateBadge = formatCompactDateBadge(draft.scheduledDate, todayKey);
          const recurrence: RecurrenceRule = draft.recurrence ?? "none";
          const isExpanded = expandedIndex === idx;

          return (
            <div
              key={idx}
              className="rounded-2xl bg-[#F5F5F5] dark:bg-[#141414] border border-[#E8E8E8] dark:border-[#262626] p-2.5 space-y-2"
            >
              {/* Row 1: Area Pill + Editable Title + Expand & Remove */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedIndex((prev) => (prev === idx ? null : idx))
                  }
                  title={areaMeta.label}
                  aria-label={areaMeta.label}
                  className={`h-7 px-2 rounded-xl inline-flex items-center gap-1 shrink-0 cursor-pointer active:scale-90 transition-all border ${areaMeta.softBgClass} ${areaMeta.textClass} ${areaMeta.borderClass}`}
                >
                  <AreaIcon area={draft.area} className="w-3.5 h-3.5" />
                  <span className="text-[11px] font-medium">
                    {areaMeta.shortLabel}
                  </span>
                </button>

                <input
                  type="text"
                  value={draft.title}
                  onChange={(e) => updateDraft(idx, { title: e.target.value })}
                  placeholder="..."
                  className="flex-1 min-w-0 bg-transparent text-sm font-medium text-[#111111] dark:text-[#FFFFFF] placeholder:text-[#A39580] outline-none border-b border-transparent focus:border-[#F97316]"
                />

                <button
                  type="button"
                  onClick={() =>
                    setExpandedIndex((prev) => (prev === idx ? null : idx))
                  }
                  aria-label="Editar parámetros"
                  title="Editar"
                  className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                    isExpanded
                      ? "bg-[#111111] text-[#FFFFFF] dark:bg-[#FFFFFF] dark:text-[#111111]"
                      : "bg-[#F2F2F2]/80 dark:bg-[#322B25] text-[#6E614F] dark:text-[#A3A3A3]"
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                </button>

                {drafts.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => removeDraft(idx)}
                    aria-label="Quitar"
                    className="w-6 h-6 rounded-full text-[#7A7A7A] hover:text-[#B84A2C] flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : null}
              </div>

              {/* Row 2: Instant 1-Tap Editable Parameter Chips (Date · Time · Duration · Energy · Routine) */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                {/* Full-surface clickable Date button */}
                <button
                  type="button"
                  onClick={() => openDatePicker(idx)}
                  title="Fecha"
                  className="relative h-7 inline-flex items-center gap-1 px-2.5 rounded-lg bg-[#FFFFFF] dark:bg-[#1B1B1B] border border-[#E5E5E5] dark:border-[#2A2A2A] text-[#111111] dark:text-[#FFFFFF] font-semibold cursor-pointer active:scale-95 transition-transform"
                >
                  {dateBadge.kind === "today" ? (
                    <Sun className="w-3 h-3 text-[#F97316]" />
                  ) : dateBadge.kind === "inbox" ? (
                    <Inbox className="w-3 h-3 text-[#7A7A7A]" />
                  ) : (
                    <Calendar className="w-3 h-3 text-[#F97316]" />
                  )}
                  {dateBadge.label ? <span>{dateBadge.label}</span> : null}
                  <input
                    ref={(el) => {
                      dateInputRefs.current[idx] = el;
                    }}
                    type="date"
                    tabIndex={-1}
                    value={draft.scheduledDate ?? ""}
                    onChange={(e) =>
                      updateDraft(idx, {
                        scheduledDate: e.target.value || null,
                      })
                    }
                    className="sr-only"
                  />
                </button>

                {/* Full-surface clickable Time button (opens 5-min step picker) */}
                <div
                  className={`h-7 inline-flex items-center rounded-lg border transition-colors ${
                    timePickerIndex === idx
                      ? "bg-[#F97316] border-[#F97316] text-[#FFFFFF] font-semibold"
                      : draft.time
                      ? "bg-[#FFFFFF] dark:bg-[#1B1B1B] border-[#E5E5E5] dark:border-[#2A2A2A] text-[#111111] dark:text-[#FFFFFF] font-semibold"
                      : "bg-[#FFFFFF]/65 dark:bg-[#2A241F]/70 border-dashed border-[#D4D4D4] dark:border-[#2A2A2A] text-[#7A7A7A]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setTimePickerIndex((prev) => (prev === idx ? null : idx))
                    }
                    aria-label="Seleccionar hora"
                    className="h-full inline-flex items-center gap-1 px-2.5 cursor-pointer active:scale-95 transition-transform"
                  >
                    <Clock
                      className={`w-3 h-3 ${
                        timePickerIndex === idx
                          ? "text-[#FFFFFF]"
                          : draft.time
                          ? "text-[#F97316]"
                          : "opacity-75"
                      }`}
                    />
                    <span>{draft.time ?? "--:--"}</span>
                  </button>
                  {draft.time ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateDraft(idx, { time: null });
                      }}
                      aria-label="Quitar hora"
                      className={`pr-1.5 cursor-pointer ${
                        timePickerIndex === idx
                          ? "text-[#FFFFFF]/85 hover:text-[#FFFFFF]"
                          : "text-[#7A7A7A] hover:text-[#B84A2C]"
                      }`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  ) : null}
                </div>

                {/* 1-tap Duration cycler */}
                <button
                  type="button"
                  onClick={() => cycleDuration(idx)}
                  title="Duración"
                  className="h-7 px-2 rounded-lg bg-[#FFFFFF] dark:bg-[#1B1B1B] border border-[#E5E5E5] dark:border-[#2A2A2A] text-[#525252] dark:text-[#D4D4D4] font-medium cursor-pointer active:scale-95 transition-transform"
                >
                  {formatMinutesCompact(draft.durationMin)}
                </button>

                {/* 1-tap Recurrence cycler (1x / 1d / L-V / 7d) */}
                <button
                  type="button"
                  onClick={() => cycleRecurrence(idx)}
                  aria-label={`Rutina: ${RECURRENCE_SHORT[recurrence]}`}
                  title="Rutina"
                  className={`h-7 px-2 rounded-lg border inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-transform ${
                    recurrence !== "none"
                      ? "bg-[#F97316]/15 border-[#F97316]/40 text-[#EA580C] dark:text-[#FB923C] font-semibold"
                      : "bg-[#FFFFFF]/75 dark:bg-[#1B1B1B] border-dashed border-[#D4D4D4] dark:border-[#2A2A2A] text-[#7A7A7A]"
                  }`}
                >
                  <Repeat className="w-2.5 h-2.5" />
                  <span>{RECURRENCE_SHORT[recurrence]}</span>
                </button>

                {/* 1-tap Add Subtask button */}
                <button
                  type="button"
                  onClick={() => {
                    const current = draft.subtasks ?? [];
                    updateDraft(idx, { subtasks: [...current, ""] });
                  }}
                  aria-label="Añadir subtarea"
                  title="Añadir subtarea"
                  className={`h-7 px-2 rounded-lg border inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-transform ${
                    (draft.subtasks?.length ?? 0) > 0
                      ? "bg-[#F97316]/15 border-[#F97316]/40 text-[#EA580C] dark:text-[#FB923C] font-semibold"
                      : "bg-[#FFFFFF]/75 dark:bg-[#1B1B1B] border-dashed border-[#D4D4D4] dark:border-[#2A2A2A] text-[#7A7A7A]"
                  }`}
                >
                  <Layers className="w-2.5 h-2.5" />
                  <span>
                    {(draft.subtasks?.length ?? 0) > 0
                      ? draft.subtasks!.length
                      : "+"}
                  </span>
                </button>
              </div>

              {/* Editable Subtasks List (auto-shown when voice detected subtasks or user added one) */}
              {draft.subtasks && draft.subtasks.length > 0 ? (
                <div className="pl-2 border-l-2 border-[#F97316]/45 space-y-1.5 pt-0.5">
                  {draft.subtasks.map((sub, subIdx) => (
                    <div
                      key={subIdx}
                      className="flex items-center gap-1.5 rounded-lg bg-[#FFFFFF]/90 dark:bg-[#1B1B1B] border border-[#E8E8E8] dark:border-[#2A2A2A] px-2 py-1"
                    >
                      <span className="w-3 h-3 rounded-full border border-[#C9B79D] dark:border-[#5D5246] shrink-0" />
                      <input
                        type="text"
                        value={sub}
                        onChange={(e) => {
                          const nextSubs = [...(draft.subtasks ?? [])];
                          nextSubs[subIdx] = e.target.value;
                          updateDraft(idx, { subtasks: nextSubs });
                        }}
                        placeholder="Subtarea..."
                        aria-label={`Subtarea ${subIdx + 1}`}
                        className="flex-1 min-w-0 bg-transparent text-xs font-medium text-[#111111] dark:text-[#FFFFFF] placeholder:text-[#8A8A8A] outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const nextSubs = (draft.subtasks ?? []).filter(
                            (_, i) => i !== subIdx
                          );
                          updateDraft(idx, { subtasks: nextSubs });
                        }}
                        aria-label="Quitar subtarea"
                        className="w-5 h-5 rounded-md text-[#7A7A7A] hover:text-[#B84A2C] flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft(idx, {
                        subtasks: [...(draft.subtasks ?? []), ""],
                      })
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-mono text-[#7A7A7A] hover:text-[#F97316] px-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Subtarea</span>
                  </button>
                </div>
              ) : null}

              {/* 5-Minute Interval Time Picker Panel */}
              {timePickerIndex === idx ? (
                <CompactTimePickerPanel
                  value={draft.time}
                  onChange={(nextTime) => updateDraft(idx, { time: nextTime })}
                  onClose={() => setTimePickerIndex(null)}
                />
              ) : null}

              {/* Expandable Quick-Edit Tray (1-tap Category Hotbar, Date Shortcuts, Duration & Notes) */}
              {isExpanded ? (
                <div className="pt-2 mt-1 border-t border-[#E8E8E8] dark:border-[#262626] space-y-2 animate-fade-in">
                  {/* 5-Icon Category Hotbar */}
                  <div className="grid grid-cols-5 gap-1">
                    {LIFE_AREAS.map((a) => {
                      const active = draft.area === a;
                      return (
                        <button
                          key={a}
                          type="button"
                          onClick={() => updateDraft(idx, { area: a })}
                          aria-label={AREA_META[a].label}
                          title={AREA_META[a].label}
                          className={`h-8 rounded-xl flex items-center justify-center cursor-pointer active:scale-95 transition-all ${
                            active
                              ? "bg-[#111111] text-[#FFFFFF] dark:bg-[#FFFFFF] dark:text-[#111111]"
                              : "bg-[#FFFFFF] dark:bg-[#1B1B1B] text-[#6E614F] dark:text-[#A3A3A3] border border-[#E8E8E8] dark:border-[#262626]"
                          }`}
                        >
                          <AreaIcon area={a} className="w-3.5 h-3.5" />
                        </button>
                      );
                    })}
                  </div>

                  {/* Quick Date Shortcuts: Hoy · +1d · +3d · Bandeja */}
                  <div className="grid grid-cols-4 gap-1 text-[11px] font-mono font-semibold">
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft(idx, { scheduledDate: todayKey })
                      }
                      className={`h-8 rounded-xl inline-flex items-center justify-center gap-1 cursor-pointer ${
                        draft.scheduledDate === todayKey
                          ? "bg-[#F97316] text-[#FFFFFF]"
                          : "bg-[#FFFFFF] dark:bg-[#1B1B1B] text-[#525252] dark:text-[#D4D4D4] border border-[#E8E8E8] dark:border-[#262626]"
                      }`}
                    >
                      <Sun className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft(idx, { scheduledDate: tomorrowKey })
                      }
                      className={`h-8 rounded-xl inline-flex items-center justify-center gap-0.5 cursor-pointer ${
                        draft.scheduledDate === tomorrowKey
                          ? "bg-[#F97316] text-[#FFFFFF]"
                          : "bg-[#FFFFFF] dark:bg-[#1B1B1B] text-[#525252] dark:text-[#D4D4D4] border border-[#E8E8E8] dark:border-[#262626]"
                      }`}
                    >
                      <ArrowRight className="w-3 h-3" />
                      <span>1d</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft(idx, {
                          scheduledDate: addDays(todayKey, 3),
                        })
                      }
                      className={`h-8 rounded-xl inline-flex items-center justify-center gap-0.5 cursor-pointer ${
                        draft.scheduledDate === addDays(todayKey, 3)
                          ? "bg-[#F97316] text-[#FFFFFF]"
                          : "bg-[#FFFFFF] dark:bg-[#1B1B1B] text-[#525252] dark:text-[#D4D4D4] border border-[#E8E8E8] dark:border-[#262626]"
                      }`}
                    >
                      <span>+3d</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateDraft(idx, { scheduledDate: null })}
                      aria-label="Bandeja"
                      className={`h-8 rounded-xl inline-flex items-center justify-center cursor-pointer ${
                        draft.scheduledDate === null
                          ? "bg-[#F97316] text-[#FFFFFF]"
                          : "bg-[#FFFFFF] dark:bg-[#1B1B1B] text-[#525252] dark:text-[#D4D4D4] border border-[#E8E8E8] dark:border-[#262626]"
                      }`}
                    >
                      <Inbox className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Direct Duration Pills */}
                  <div className="flex flex-wrap items-center gap-1">
                    {DURATION_PRESETS.map((min) => (
                      <button
                        key={min}
                        type="button"
                        onClick={() => updateDraft(idx, { durationMin: min })}
                        className={`h-7 px-2 rounded-lg text-[11px] font-mono font-medium cursor-pointer ${
                          draft.durationMin === min
                            ? "bg-[#111111] text-[#FFFFFF]"
                            : "bg-[#FFFFFF] dark:bg-[#1B1B1B] text-[#6E614F] dark:text-[#A3A3A3] border border-[#E8E8E8] dark:border-[#262626]"
                        }`}
                      >
                        {formatMinutesCompact(min)}
                      </button>
                    ))}
                  </div>

                  {/* Optional Quick Notes */}
                  <input
                    type="text"
                    value={draft.notes ?? ""}
                    onChange={(e) =>
                      updateDraft(idx, { notes: e.target.value })
                    }
                    placeholder="..."
                    aria-label="Notas"
                    className="w-full h-8 px-2.5 rounded-xl bg-[#FFFFFF] dark:bg-[#1B1B1B] border border-[#E8E8E8] dark:border-[#262626] text-xs text-[#525252] dark:text-[#D4D4D4] placeholder:text-[#A39580] outline-none focus:border-[#F97316]"
                  />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Confirm Button */}
      <button
        type="button"
        onClick={onConfirm}
        disabled={validCount === 0}
        className="w-full h-10 rounded-xl bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-40 text-[#FFFFFF] font-mono font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer active:scale-[0.98] transition-all"
      >
        <Check className="w-4 h-4 stroke-[2.6]" />
        {validCount > 1 ? <span>{validCount}</span> : null}
      </button>
    </div>
  );
}
