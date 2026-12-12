"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  X,
  Plus,
  Check,
  Clock,
  Repeat,
  Sun,
  ArrowRight,
  Inbox,
  SlidersHorizontal,
  Split,
  Calendar,
} from "lucide-react";
import {
  CategoryConfig,
  DURATION_PRESETS,
  EnergyLevel,
  LifeArea,
  RecurrenceRule,
  getCategoryLabel,
  resolveCategories,
} from "../lib/types";
import { addDays } from "../lib/dates";
import { parseQuickTaskInput } from "../lib/smartParser";
import { splitTranscribedTasks } from "../lib/voiceSplit";
import { InterpretedVoiceTask, TranscribeApiResponse } from "../lib/voiceTypes";
import { AreaIcon } from "./AreaIcon";
import { VoiceDictationButton } from "./VoiceDictationButton";
import { VoicePreviewCard } from "./VoicePreviewCard";
import { CompactTimePickerPanel } from "./CompactTimePicker";

export interface QuickCaptureDefaults {
  area?: LifeArea;
  scheduledDate?: string | null;
  initialVoiceDrafts?: InterpretedVoiceTask[];
  initialText?: string;
}

export interface NewTaskPayload {
  title: string;
  notes: string;
  area: LifeArea;
  scheduledDate: string | null;
  time: string | null;
  durationMin: number;
  energy: EnergyLevel;
  recurrence: RecurrenceRule;
  subtasks?: string[];
}

export interface QuickCaptureSheetProps {
  open: boolean;
  todayKey: string;
  categories?: CategoryConfig[];
  defaults: QuickCaptureDefaults;
  onClose: () => void;
  onSubmit: (payloads: NewTaskPayload[], keepOpen?: boolean) => void;
  onVoiceError: (message: string) => void;
}

const RECURRENCE_SHORT: Record<RecurrenceRule, string> = {
  none: "1×",
  daily: "1d",
  weekdays: "L-V",
  weekly: "7d",
};

export function QuickCaptureSheet({
  open,
  todayKey,
  categories,
  defaults,
  onClose,
  onSubmit,
  onVoiceError,
}: QuickCaptureSheetProps) {
  const categoryList = resolveCategories(categories);
  const inputRef = useRef<HTMLInputElement>(null);
  const [rawTitle, setRawTitle] = useState("");
  const [area, setArea] = useState<LifeArea>(defaults.area ?? "casa");
  const [dateChoice, setDateChoice] = useState<
    "today" | "tomorrow" | "inbox" | "custom"
  >(
    defaults.scheduledDate === null
      ? "inbox"
      : defaults.scheduledDate === addDays(todayKey, 1)
      ? "tomorrow"
      : defaults.scheduledDate && defaults.scheduledDate !== todayKey
      ? "custom"
      : "today"
  );
  const [customDate, setCustomDate] = useState<string | null>(
    defaults.scheduledDate ?? todayKey
  );
  const [durationMin, setDurationMin] = useState<number>(15);
  const [recurrence, setRecurrence] = useState<RecurrenceRule>("none");
  const [time, setTime] = useState<string>("");
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [timePickerOpen, setTimePickerOpen] = useState(false);
  const [splitMultiple, setSplitMultiple] = useState(true);
  const [voiceDrafts, setVoiceDrafts] = useState<InterpretedVoiceTask[]>([]);
  const dateInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setRawTitle(defaults.initialText ?? "");
    setArea(defaults.area ?? "casa");
    if (defaults.scheduledDate === null) {
      setDateChoice("inbox");
      setCustomDate(null);
    } else if (defaults.scheduledDate === addDays(todayKey, 1)) {
      setDateChoice("tomorrow");
      setCustomDate(defaults.scheduledDate);
    } else if (defaults.scheduledDate && defaults.scheduledDate !== todayKey) {
      setDateChoice("custom");
      setCustomDate(defaults.scheduledDate);
    } else {
      setDateChoice("today");
      setCustomDate(todayKey);
    }
    setDurationMin(15);
    setRecurrence("none");
    setTime("");
    setShowMoreOptions(false);
    setTimePickerOpen(false);
    setSplitMultiple(true);
    setVoiceDrafts(defaults.initialVoiceDrafts ?? []);

    if (!defaults.initialVoiceDrafts || defaults.initialVoiceDrafts.length === 0) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [open, defaults, todayKey]);

  const parsed = useMemo(() => parseQuickTaskInput(rawTitle), [rawTitle]);
  const splitParts = useMemo(() => splitTranscribedTasks(rawTitle), [rawTitle]);
  const willSplitCount =
    splitMultiple && splitParts.length > 1 ? splitParts.length : 1;

  const effectiveArea = parsed.area ?? area;
  const effectiveDuration = parsed.durationMin ?? durationMin;
  const effectiveEnergy: EnergyLevel = parsed.energy ?? "medium";
  const effectiveTime = parsed.time ?? (time.trim() ? time.trim() : null);

  if (!open) return null;

  const resolveScheduledDate = (): string | null => {
    if (dateChoice === "inbox") return null;
    if (dateChoice === "tomorrow") return addDays(todayKey, 1);
    if (dateChoice === "custom" && customDate) return customDate;
    return todayKey;
  };

  const handleVoiceResult = (result: TranscribeApiResponse) => {
    const interpreted = result.tasks;

    if (interpreted.length > 1) {
      // Multi-task dictation: show structured preview with each task's category, date & time
      setVoiceDrafts(interpreted);
      return;
    }

    if (interpreted.length === 1) {
      const first = interpreted[0];
      setVoiceDrafts([]);
      setRawTitle(first.title);
      setArea(first.area);
      setDurationMin(first.durationMin);

      if (first.scheduledDate === null) {
        setDateChoice("inbox");
        setCustomDate(null);
      } else if (first.scheduledDate === todayKey) {
        setDateChoice("today");
        setCustomDate(todayKey);
      } else if (first.scheduledDate === addDays(todayKey, 1)) {
        setDateChoice("tomorrow");
        setCustomDate(first.scheduledDate);
      } else {
        setDateChoice("custom");
        setCustomDate(first.scheduledDate);
      }

      if (first.time) {
        setTime(first.time);
      }
      window.setTimeout(() => inputRef.current?.focus(), 30);
      return;
    }

    if (result.text) {
      setRawTitle((prev) => {
        const existing = prev.trim();
        return existing ? `${existing}, ${result.text}` : result.text;
      });
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  };

  const handleConfirmVoiceDrafts = () => {
    const payloads: NewTaskPayload[] = voiceDrafts
      .map((d) => ({
        title: d.title.trim(),
        notes: (d.notes ?? "").trim(),
        area: d.area,
        scheduledDate: d.scheduledDate,
        time: d.time,
        durationMin: d.durationMin,
        energy: d.energy ?? "medium",
        recurrence: d.recurrence ?? recurrence,
        subtasks: (d.subtasks ?? [])
          .map((s) => s.trim())
          .filter((s) => s.length > 0),
      }))
      .filter((p) => p.title.length > 0);
    if (payloads.length === 0) return;
    onSubmit(payloads, false);
    setVoiceDrafts([]);
    onClose();
  };

  const handleCreate = (keepOpen = false) => {
    const trimmed = rawTitle.trim();
    if (!trimmed) return;

    const scheduledDate = resolveScheduledDate();

    if (splitMultiple && splitParts.length > 1) {
      const payloads: NewTaskPayload[] = [];
      for (const part of splitParts) {
        const partParsed = parseQuickTaskInput(part);
        const clean = partParsed.cleanTitle || part.trim();
        if (!clean) continue;
        payloads.push({
          title: clean,
          notes: "",
          area: partParsed.area ?? area,
          scheduledDate,
          time: partParsed.time ?? (time.trim() ? time.trim() : null),
          durationMin: partParsed.durationMin ?? durationMin,
          energy: partParsed.energy ?? "medium",
          recurrence,
        });
      }
      if (payloads.length === 0) return;
      onSubmit(payloads, keepOpen);
    } else {
      const clean = parsed.cleanTitle || trimmed;
      if (!clean) return;
      onSubmit(
        [
          {
            title: clean,
            notes: "",
            area: effectiveArea,
            scheduledDate,
            time: effectiveTime,
            durationMin: effectiveDuration,
            energy: effectiveEnergy,
            recurrence,
          },
        ],
        keepOpen
      );
    }

    if (keepOpen) {
      setRawTitle("");
      setTime("");
      inputRef.current?.focus();
    } else {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111111]/35 dark:bg-black/55 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#F5F5F5]/95 dark:bg-[#211E1B]/95 backdrop-blur-xl rounded-t-[32px] sm:rounded-[32px] border border-white/80 dark:border-[#3A342E] shadow-float p-5 pb-safe animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-[#D8CBB5] dark:bg-[#3E3831] mx-auto mb-3 sm:hidden" />

        {/* Minimal HUD Header: Area Icon + 1-Word Label + Close */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="inline-flex items-center gap-2 text-[#111111] dark:text-[#FFFFFF]">
            <span className="w-7 h-7 rounded-xl flex items-center justify-center bg-[#F97316]/12 text-[#F97316]">
              <AreaIcon
                area={effectiveArea}
                categories={categoryList}
                className="w-4 h-4"
              />
            </span>
            <span className="font-display text-base font-medium">
              {getCategoryLabel(effectiveArea, categoryList).shortLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-[#F2F2F2] dark:hover:bg-[#2F2A25] flex items-center justify-center text-[#7A6F5D] cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Multi-task interpreted voice preview if 2+ tasks were spoken */}
        {voiceDrafts.length > 0 ? (
          <VoicePreviewCard
            drafts={voiceDrafts}
            todayKey={todayKey}
            defaultArea={effectiveArea}
            onChangeDrafts={setVoiceDrafts}
            onConfirm={handleConfirmVoiceDrafts}
            onCancel={() => setVoiceDrafts([])}
          />
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleCreate(false);
            }}
          >
            {/* Input + Voice Dictation Mic Button */}
            <div className="flex items-center gap-2 border-b border-[#CBBBA2] dark:border-[#463F37] focus-within:border-[#F97316] pb-2 transition-colors">
              <input
                ref={inputRef}
                type="text"
                value={rawTitle}
                onChange={(e) => setRawTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && e.shiftKey) {
                    e.preventDefault();
                    handleCreate(true);
                  }
                }}
                placeholder="..."
                className="flex-1 min-w-0 font-display text-[18px] font-normal bg-transparent text-[#111111] dark:text-[#F5EDE0] placeholder:text-[#A39580] outline-none"
              />
              <VoiceDictationButton
                size="md"
                todayKey={todayKey}
                defaultArea={effectiveArea}
                onResult={handleVoiceResult}
                onError={onVoiceError}
              />
            </div>

            {/* Active detected time/custom-date HUD badges */}
            {effectiveTime || (dateChoice === "custom" && customDate) ? (
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                {dateChoice === "custom" && customDate ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#F2F2F2] dark:bg-[#312C26] text-[#111111] dark:text-[#E5A47B] font-semibold">
                    <Calendar className="w-3 h-3" />
                    {customDate.slice(8, 10)}/{customDate.slice(5, 7)}
                  </span>
                ) : null}
                {effectiveTime ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#F97316]/15 text-[#EA580C] dark:text-[#FB923C] font-semibold">
                    <Clock className="w-3 h-3" />
                    {effectiveTime}
                    <button
                      type="button"
                      onClick={() => setTime("")}
                      aria-label="Quitar hora"
                      className="ml-0.5 opacity-70 hover:opacity-100 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ) : null}
              </div>
            ) : null}

            {/* Multi-task manual comma split preview */}
            {splitParts.length > 1 ? (
              <div className="mt-2.5 rounded-2xl bg-[#FFFFFF] dark:bg-[#1B1B1B] border border-[#E8E8E8] dark:border-[#262626] p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2 px-1">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-[#111111] dark:text-[#E5A47B]">
                    <Split className="w-3.5 h-3.5" />
                    <span>×{splitParts.length}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSplitMultiple((v) => !v)}
                    className={`px-2 py-0.5 rounded-lg text-[10.5px] font-mono font-semibold cursor-pointer transition-colors ${
                      splitMultiple
                        ? "bg-[#F97316] text-[#FFFFFF]"
                        : "bg-[#F2F2F2] dark:bg-[#262626] text-[#666666] dark:text-[#A3A3A3]"
                    }`}
                  >
                    {splitMultiple ? `×${splitParts.length}` : "×1"}
                  </button>
                </div>
                {splitMultiple ? (
                  <div className="space-y-1 max-h-28 overflow-y-auto">
                    {splitParts.map((part, idx) => (
                      <div
                        key={`${idx}-${part}`}
                        className="flex items-center gap-2 px-2 py-1 rounded-xl bg-[#F5F5F5] dark:bg-[#211E1B] text-xs text-[#111111] dark:text-[#F5EDE0]"
                      >
                        <span className="font-mono text-[10px] text-[#7A7A7A] w-3.5 shrink-0">
                          {idx + 1}
                        </span>
                        <span className="truncate">{part}</span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : parsed.detectedTokens.length > 0 ? (
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-[#111111] dark:text-[#E5A47B]">
                {parsed.detectedTokens.map((tok, i) => (
                  <span
                    key={`${tok}-${i}`}
                    className="px-2 py-0.5 rounded-lg bg-[#F2F2F2] dark:bg-[#312C26]"
                  >
                    {tok}
                  </span>
                ))}
              </div>
            ) : null}

            {/* Horizontally Scrollable Category Selector */}
            <div className="mt-4 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {categoryList.map((cat) => {
                const active = effectiveArea === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setArea(cat.id)}
                    aria-label={cat.label}
                    title={cat.label}
                    className={`h-11 min-w-[52px] px-3 rounded-2xl flex items-center justify-center gap-1.5 shrink-0 cursor-pointer active:scale-95 transition-all ${
                      active
                        ? "bg-[#111111] text-[#FFFFFF] dark:bg-[#FFFFFF] dark:text-[#111111] shadow-xs"
                        : "bg-[#F2F2F2]/80 dark:bg-[#2C2722] text-[#666666] dark:text-[#A3A3A3] hover:bg-[#E7DAC4]"
                    }`}
                  >
                    <AreaIcon
                      area={cat.id}
                      categories={categoryList}
                      className="w-4 h-4"
                    />
                    <span className="text-[11px] font-medium">
                      {cat.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* 4-Slot Schedule Hotbar: Sun (Today) · +1d · Inbox · Date Picker */}
            <div className="mt-2.5 grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setDateChoice("today");
                  setCustomDate(todayKey);
                }}
                aria-label="Hoy"
                title="Hoy"
                className={`h-10 rounded-xl text-xs font-mono font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  dateChoice === "today"
                    ? "bg-[#F97316] text-[#FFFFFF]"
                    : "bg-[#F2F2F2]/80 dark:bg-[#2C2722] text-[#666666] dark:text-[#A3A3A3]"
                }`}
              >
                <Sun className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setDateChoice("tomorrow");
                  setCustomDate(addDays(todayKey, 1));
                }}
                aria-label="+1d"
                title="+1d"
                className={`h-10 rounded-xl text-xs font-mono font-semibold flex items-center justify-center gap-0.5 cursor-pointer transition-all ${
                  dateChoice === "tomorrow"
                    ? "bg-[#F97316] text-[#FFFFFF]"
                    : "bg-[#F2F2F2]/80 dark:bg-[#2C2722] text-[#666666] dark:text-[#A3A3A3]"
                }`}
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>1d</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDateChoice("inbox");
                  setCustomDate(null);
                }}
                aria-label="Inbox"
                title="Inbox"
                className={`h-10 rounded-xl flex items-center justify-center cursor-pointer transition-all ${
                  dateChoice === "inbox"
                    ? "bg-[#F97316] text-[#FFFFFF]"
                    : "bg-[#F2F2F2]/80 dark:bg-[#2C2722] text-[#666666] dark:text-[#A3A3A3]"
                }`}
              >
                <Inbox className="w-4 h-4" />
              </button>

              <button
                type="button"
                aria-label="Fecha"
                onClick={() => {
                  const el = dateInputRef.current;
                  if (!el) return;
                  if (typeof el.showPicker === "function") {
                    try {
                      el.showPicker();
                      return;
                    } catch {
                      // Fallback below
                    }
                  }
                  el.focus();
                  el.click();
                }}
                className={`relative h-10 px-2 rounded-xl text-xs font-mono font-semibold flex items-center justify-center gap-1 cursor-pointer transition-all ${
                  dateChoice === "custom"
                    ? "bg-[#F97316] text-[#FFFFFF]"
                    : "bg-[#F2F2F2]/80 dark:bg-[#2C2722] text-[#666666] dark:text-[#A3A3A3]"
                }`}
              >
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                {dateChoice === "custom" && customDate ? (
                  <span className="text-[10.5px]">
                    {customDate.slice(8, 10)}/{customDate.slice(5, 7)}
                  </span>
                ) : null}
                <input
                  ref={dateInputRef}
                  type="date"
                  tabIndex={-1}
                  value={customDate ?? ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) return;
                    setCustomDate(val);
                    if (val === todayKey) setDateChoice("today");
                    else if (val === addDays(todayKey, 1))
                      setDateChoice("tomorrow");
                    else setDateChoice("custom");
                  }}
                  className="sr-only"
                />
              </button>
            </div>

            {/* Numeric Duration Pills + Extra HUD Sliders Icon */}
            <div className="mt-2.5 flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5">
                {DURATION_PRESETS.slice(0, 5).map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => setDurationMin(min)}
                    className={`h-8 px-2.5 rounded-xl text-xs font-mono font-medium cursor-pointer transition-all ${
                      effectiveDuration === min
                        ? "bg-[#111111] text-[#FFFFFF]"
                        : "bg-[#F2F2F2]/80 dark:bg-[#2C2722] text-[#666666] dark:text-[#A3A3A3]"
                    }`}
                  >
                    {min >= 60 ? "1h" : `${min}m`}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowMoreOptions((v) => !v)}
                aria-label="Más opciones"
                className={`w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer transition-colors ${
                  showMoreOptions
                    ? "bg-[#111111] text-[#FFFFFF] dark:bg-[#FFFFFF] dark:text-[#111111]"
                    : "bg-[#F2F2F2]/80 dark:bg-[#2C2722] text-[#7D705D]"
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
            </div>

            {showMoreOptions ? (
              <div className="mt-2.5 p-3 rounded-2xl bg-[#FFFFFF] dark:bg-[#1B1B1B] border border-[#E8E8E8] dark:border-[#262626] space-y-2.5">
                <div className="flex items-center justify-between">
                  <Repeat className="w-4 h-4 text-[#7A7A7A]" />
                  <div className="flex items-center gap-1.5">
                    {(
                      ["none", "daily", "weekdays", "weekly"] as RecurrenceRule[]
                    ).map((rule) => (
                      <button
                        key={rule}
                        type="button"
                        onClick={() => setRecurrence(rule)}
                        className={`h-8 px-2.5 rounded-lg text-xs font-mono font-semibold cursor-pointer ${
                          recurrence === rule
                            ? "bg-[#F97316] text-[#FFFFFF]"
                            : "bg-[#F2F2F2]/70 dark:bg-[#262626] text-[#666666] dark:text-[#A3A3A3]"
                        }`}
                      >
                        {RECURRENCE_SHORT[rule]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Clock className="w-4 h-4 text-[#7A7A7A]" />
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setTimePickerOpen((v) => !v)}
                        className={`h-8 px-3 rounded-lg text-xs font-mono font-semibold cursor-pointer transition-all ${
                          timePickerOpen
                            ? "bg-[#F97316] text-[#FFFFFF]"
                            : "bg-[#F5F5F5] dark:bg-[#141414] border border-[#E5E5E5] dark:border-[#262626] text-[#111111] dark:text-[#F5EDE0]"
                        }`}
                      >
                        {time || "--:--"}
                      </button>
                      {time ? (
                        <button
                          type="button"
                          onClick={() => setTime("")}
                          aria-label="Limpiar hora"
                          className="w-7 h-7 rounded-lg bg-[#F2F2F2]/70 dark:bg-[#262626] text-[#7A7A7A] flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                  {timePickerOpen ? (
                    <CompactTimePickerPanel
                      value={time || null}
                      onChange={(next) => setTime(next ?? "")}
                      onClose={() => setTimePickerOpen(false)}
                    />
                  ) : null}
                </div>
              </div>
            ) : null}

            {/* Pure Iconic Submit Row: [ + ] and [ ✓ (count) ] */}
            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCreate(true)}
                disabled={!rawTitle.trim()}
                aria-label="Guardar y añadir otra"
                title="Shift+Enter"
                className="w-12 h-12 rounded-2xl bg-[#F2F2F2] dark:bg-[#222222] text-[#111111] dark:text-[#F5EDE0] flex items-center justify-center disabled:opacity-35 cursor-pointer active:scale-95 transition-all"
              >
                <Plus className="w-5 h-5" />
              </button>
              <button
                type="submit"
                disabled={!rawTitle.trim()}
                aria-label="Guardar"
                className="flex-1 h-12 rounded-2xl bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-35 text-[#FFFFFF] font-mono font-bold text-sm inline-flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] cursor-pointer transition-all"
              >
                <Check className="w-5 h-5 stroke-[2.6]" />
                {willSplitCount > 1 ? <span>{willSplitCount}</span> : null}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
