"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Zap,
  Check,
  Inbox,
  RotateCcw,
  Eraser,
  GalleryHorizontalEnd,
  Clock,
  Repeat,
  Layers,
} from "lucide-react";
import { AREA_META, LIFE_AREAS, LifeArea, Task } from "../lib/types";
import { formatMinutesCompact, isPastDate, parseDateKey } from "../lib/dates";
import { InterpretedVoiceTask, TranscribeApiResponse } from "../lib/voiceTypes";
import { AreaArtTile, BotanicalLeafSprig } from "./BotanicalArt";
import { CATEGORY_THEME } from "./CategoryTheme";
import { AreaIcon } from "./AreaIcon";
import { TaskCard } from "./TaskCard";
import { NewTaskPayload, QuickCaptureDefaults } from "./QuickCaptureSheet";
import { DualTaskAddBar } from "./DualTaskAddBar";
import { VoicePreviewCard } from "./VoicePreviewCard";

export type TodayViewMode = "summary" | "slide";

export interface TodayViewProps {
  tasks: Task[];
  todayKey: string;
  isDemoData: boolean;
  showCompleted: boolean;
  viewMode: TodayViewMode;
  onChangeViewMode: (mode: TodayViewMode) => void;
  activeArea: LifeArea;
  onChangeActiveArea: (area: LifeArea) => void;
  onToggleComplete: (taskId: string) => void;
  onStartFocus: (task: Task) => void;
  onSelectTask: (task: Task) => void;
  onMoveToToday: (taskId: string) => void;
  onMoveToTomorrow: (taskId: string) => void;
  onOpenQuickCapture: (defaults?: QuickCaptureDefaults) => void;
  onCreateTasks: (payloads: NewTaskPayload[]) => void;
  onRolloverAllToToday: () => void;
  onRolloverAllToInbox: () => void;
  onClearDemoData: () => void;
  onVoiceError: (message: string) => void;
}

export function TodayView({
  tasks,
  todayKey,
  isDemoData,
  showCompleted,
  viewMode,
  onChangeViewMode,
  activeArea,
  onChangeActiveArea,
  onToggleComplete,
  onStartFocus,
  onSelectTask,
  onMoveToToday,
  onMoveToTomorrow,
  onOpenQuickCapture,
  onCreateTasks,
  onRolloverAllToToday,
  onRolloverAllToInbox,
  onClearDemoData,
  onVoiceError,
}: TodayViewProps) {
  const [onlyQuickWins, setOnlyQuickWins] = useState(false);
  const [completedOpen, setCompletedOpen] = useState(showCompleted);
  const [voiceDrafts, setVoiceDrafts] = useState<InterpretedVoiceTask[]>([]);

  const touchStartRef = useRef<{
    x: number;
    y: number;
    lockedAxis: "x" | "y" | null;
  } | null>(null);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [transitioningIndex, setTransitioningIndex] = useState<number | null>(
    null
  );
  const wheelCooldownRef = useRef<number>(0);

  const activeIndex = Math.max(0, LIFE_AREAS.indexOf(activeArea));

  const goToSlide = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(LIFE_AREAS.length - 1, index));
      if (clamped !== activeIndex) {
        setTransitioningIndex(activeIndex);
      }
      onChangeActiveArea(LIFE_AREAS[clamped]);
    },
    [activeIndex, onChangeActiveArea]
  );

  const openCategorySlide = useCallback(
    (area: LifeArea) => {
      onChangeActiveArea(area);
      onChangeViewMode("slide");
    },
    [onChangeActiveArea, onChangeViewMode]
  );

  useEffect(() => {
    if (transitioningIndex === null) return;
    const t = window.setTimeout(() => setTransitioningIndex(null), 320);
    return () => window.clearTimeout(t);
  }, [transitioningIndex, activeIndex]);

  const goPrev = useCallback(() => {
    goToSlide(activeIndex > 0 ? activeIndex - 1 : LIFE_AREAS.length - 1);
  }, [activeIndex, goToSlide]);

  const goNext = useCallback(() => {
    goToSlide(activeIndex < LIFE_AREAS.length - 1 ? activeIndex + 1 : 0);
  }, [activeIndex, goToSlide]);

  useEffect(() => {
    if (viewMode !== "slide") return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.isContentEditable)
      ) {
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [viewMode, goPrev, goNext]);

  const {
    totalToday,
    doneToday,
    remainingMinutesToday,
    overdueTasks,
    completedAllToday,
    slidesByArea,
  } = useMemo(() => {
    let total = 0;
    let done = 0;
    let remMin = 0;
    const overdue: Task[] = [];
    const completedAll: Task[] = [];

    const byArea: Record<
      LifeArea,
      {
        active: Task[];
        completed: Task[];
        inbox: Task[];
        pendingCount: number;
        totalCount: number;
        remainingMin: number;
      }
    > = {
      casa: { active: [], completed: [], inbox: [], pendingCount: 0, totalCount: 0, remainingMin: 0 },
      trabajo: { active: [], completed: [], inbox: [], pendingCount: 0, totalCount: 0, remainingMin: 0 },
      estudios: { active: [], completed: [], inbox: [], pendingCount: 0, totalCount: 0, remainingMin: 0 },
      personal: { active: [], completed: [], inbox: [], pendingCount: 0, totalCount: 0, remainingMin: 0 },
      proyectos: { active: [], completed: [], inbox: [], pendingCount: 0, totalCount: 0, remainingMin: 0 },
    };

    for (const t of tasks) {
      const bucket = byArea[t.area];
      if (!bucket) continue;

      if (t.scheduledDate === todayKey) {
        total += 1;
        bucket.totalCount += 1;
        if (t.completed) {
          done += 1;
          bucket.completed.push(t);
          completedAll.push(t);
        } else {
          remMin += t.durationMin;
          bucket.pendingCount += 1;
          bucket.remainingMin += t.durationMin;
          if (!onlyQuickWins || t.energy === "low" || t.durationMin <= 15) {
            bucket.active.push(t);
          }
        }
      } else if (!t.completed && t.scheduledDate === null) {
        bucket.inbox.push(t);
      } else if (!t.completed && isPastDate(t.scheduledDate, todayKey)) {
        overdue.push(t);
      }
    }

    for (const areaId of LIFE_AREAS) {
      byArea[areaId].active.sort((a, b) => {
        if (a.time && b.time) return a.time.localeCompare(b.time);
        if (a.time) return -1;
        if (b.time) return 1;
        return a.durationMin - b.durationMin;
      });
    }

    return {
      totalToday: total,
      doneToday: done,
      remainingMinutesToday: remMin,
      overdueTasks: overdue,
      completedAllToday: completedAll,
      slidesByArea: byArea,
    };
  }, [tasks, todayKey, onlyQuickWins]);

  const progressPct =
    totalToday > 0 ? Math.round((doneToday / totalToday) * 100) : 0;

  const compactDateLabel = useMemo(() => {
    const d = parseDateKey(todayKey);
    const mon = new Intl.DateTimeFormat("es-ES", { month: "short" })
      .format(d)
      .replace(".", "")
      .toUpperCase();
    return `${d.getDate()} ${mon}`;
  }, [todayKey]);

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY, lockedAxis: null };
    setIsDragging(true);
    setDragOffsetPx(0);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    if (!start) return;
    const t = e.touches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;

    if (!start.lockedAxis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      start.lockedAxis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    }

    if (start.lockedAxis === "x") {
      const atStart = activeIndex === 0 && dx > 0;
      const atEnd = activeIndex === LIFE_AREAS.length - 1 && dx < 0;
      setDragOffsetPx(atStart || atEnd ? dx * 0.32 : dx);
    }
  };

  const handleTouchEnd = () => {
    const start = touchStartRef.current;
    const finalDx = dragOffsetPx;
    touchStartRef.current = null;
    setIsDragging(false);
    setDragOffsetPx(0);

    if (!start || start.lockedAxis !== "x") return;
    if (finalDx <= -46 && activeIndex < LIFE_AREAS.length - 1) {
      goToSlide(activeIndex + 1);
    } else if (finalDx >= 46 && activeIndex > 0) {
      goToSlide(activeIndex - 1);
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 28) {
      return;
    }
    const now = Date.now();
    if (now - wheelCooldownRef.current < 420) return;
    wheelCooldownRef.current = now;

    if (e.deltaX > 0 && activeIndex < LIFE_AREAS.length - 1) {
      goToSlide(activeIndex + 1);
    } else if (e.deltaX < 0 && activeIndex > 0) {
      goToSlide(activeIndex - 1);
    }
  };

  const handleVoiceResult = (
    result: TranscribeApiResponse,
    fallbackArea: LifeArea
  ) => {
    if (result.tasks.length > 0) {
      setVoiceDrafts(result.tasks);
    } else if (result.text) {
      onOpenQuickCapture({
        scheduledDate: todayKey,
        area: fallbackArea,
        initialText: result.text,
      });
    }
  };

  const handleVoiceConfirm = () => {
    const payloads: NewTaskPayload[] = voiceDrafts
      .map((d) => ({
        title: d.title.trim(),
        notes: (d.notes ?? "").trim(),
        area: d.area,
        scheduledDate: d.scheduledDate,
        time: d.time,
        durationMin: d.durationMin,
        energy: d.energy ?? "medium",
        recurrence: d.recurrence ?? "none",
        subtasks: (d.subtasks ?? [])
          .map((s) => s.trim())
          .filter((s) => s.length > 0),
      }))
      .filter((p) => p.title.length > 0);
    if (payloads.length > 0) {
      onCreateTasks(payloads);
      if (
        viewMode === "slide" &&
        payloads.length === 1 &&
        payloads[0].scheduledDate === todayKey &&
        payloads[0].area !== activeArea
      ) {
        onChangeActiveArea(payloads[0].area);
      }
    }
    setVoiceDrafts([]);
  };

  return (
    <div className="space-y-4">
      {/* High-Contrast Ivory Top HUD Card */}
      <section className="flex items-center gap-2.5 rounded-2xl bg-[#FFFDF9] dark:bg-[#2F2822] border border-[#F3E9DA] dark:border-[#4A3F35] shadow-[0_10px_24px_-6px_rgba(22,10,2,0.34)] px-3.5 py-2.5">
        {viewMode === "slide" ? (
          <button
            type="button"
            onClick={() => onChangeViewMode("summary")}
            aria-label="Volver a la pantalla principal"
            title="Volver"
            className="w-8 h-8 -ml-1 rounded-xl bg-[#D16D3A] hover:bg-[#B85B2C] text-[#FFFDF9] flex items-center justify-center shrink-0 cursor-pointer active:scale-90 transition-all shadow-xs"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.4]" />
          </button>
        ) : null}

        <span className="text-[11px] font-mono font-bold tracking-wider text-[#4A3E31] dark:text-[#E8DCCB] shrink-0">
          {compactDateLabel}
        </span>

        <div className="flex-1 h-[6px] rounded-full bg-[#E9DEC9] dark:bg-[#1E1915] overflow-hidden">
          <div
            style={{ width: `${progressPct}%` }}
            className="h-full rounded-full bg-[#D16D3A] transition-all duration-500 ease-out"
          />
        </div>

        <span className="text-xs font-mono font-bold text-[#171615] dark:text-[#FFFBF4] shrink-0">
          {doneToday}/{totalToday}
        </span>

        {remainingMinutesToday > 0 ? (
          <span className="text-[11px] font-mono font-medium text-[#6B5D4B] dark:text-[#C5B8A5] shrink-0 hidden xs:inline">
            {formatMinutesCompact(remainingMinutesToday)}
          </span>
        ) : null}

        {/* 1-Tap Switch to Slide View when on Summary Overview */}
        {viewMode === "summary" ? (
          <button
            type="button"
            onClick={() => onChangeViewMode("slide")}
            aria-label="Vista Slide"
            title="Slide"
            className="w-7 h-7 rounded-lg bg-[#191715] dark:bg-[#FFFDF9] text-[#FFFDF9] dark:text-[#191715] flex items-center justify-center shrink-0 cursor-pointer active:scale-90 transition-all"
          >
            <GalleryHorizontalEnd className="w-3.5 h-3.5" />
          </button>
        ) : null}

        {isDemoData ? (
          <button
            type="button"
            onClick={onClearDemoData}
            title="Clear demo"
            aria-label="Limpiar ejemplo"
            className="w-7 h-7 rounded-full bg-[#F3E9D8] dark:bg-[#3F362E] text-[#5C4E3C] dark:text-[#E5D8C5] hover:text-[#D16D3A] flex items-center justify-center shrink-0 cursor-pointer active:scale-90 transition-all"
          >
            <Eraser className="w-3.5 h-3.5" />
          </button>
        ) : null}
      </section>

      {/* Compact Iconic Rollover Pill (only when past items exist) */}
      {overdueTasks.length > 0 ? (
        <section className="rounded-2xl bg-[#FFFDF9] dark:bg-[#2F2822] border border-[#F2E7D6] dark:border-[#4A3F35] shadow-[0_8px_20px_-6px_rgba(22,10,2,0.3)] px-3.5 py-2 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#88583B] dark:text-[#E59E73]">
            <RotateCcw className="w-3.5 h-3.5" />
            {overdueTasks.length}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRolloverAllToToday}
              className="w-8 h-8 rounded-xl bg-[#D16D3A] text-[#FFFDF9] flex items-center justify-center cursor-pointer"
              aria-label="Mover a Hoy"
            >
              <Check className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onRolloverAllToInbox}
              className="w-8 h-8 rounded-xl bg-[#EFE5D4] dark:bg-[#3F362E] text-[#5C5141] dark:text-[#D5C8B4] flex items-center justify-center cursor-pointer"
              aria-label="Enviar a Bandeja"
            >
              <Inbox className="w-4 h-4" />
            </button>
          </div>
        </section>
      ) : null}

      {/* ============================================================
          MODE A: DAY SUMMARY OVERVIEW (ALL TODAY'S ACTIVITIES + 1-TAP CATEGORY ENTRY)
      ============================================================ */}
      {viewMode === "summary" ? (
        <div className="space-y-3.5 animate-fade-in">
          {/* Dual Task Creation Buttons (Notepad+Pencil & Notepad+Mic) + Quick-Win Filter */}
          <DualTaskAddBar
            todayKey={todayKey}
            defaultArea={activeArea}
            onManualAdd={() =>
              onOpenQuickCapture({
                scheduledDate: todayKey,
                area: activeArea,
              })
            }
            onVoiceResult={(result) => handleVoiceResult(result, activeArea)}
            onVoiceError={onVoiceError}
            rightSlot={
              <button
                type="button"
                onClick={() => setOnlyQuickWins((v) => !v)}
                aria-label="≤15m"
                title="≤15m"
                className={`w-12 h-12 rounded-2xl flex items-center justify-center cursor-pointer active:scale-95 transition-all shrink-0 shadow-[0_8px_18px_-4px_rgba(20,9,2,0.32)] ${
                  onlyQuickWins
                    ? "bg-[#D16D3A] text-[#FFFDF9] ring-2 ring-[#FFFDF9]/80"
                    : "bg-[#FAF2E4]/95 dark:bg-[#2F2822]/95 border border-[#EFE3D0] dark:border-[#463C32] text-[#3B3024] dark:text-[#E5D8C6]"
                }`}
              >
                <Zap className="w-4 h-4" />
              </button>
            }
          />

          {/* Interpreted Voice Preview Card */}
          {voiceDrafts.length > 0 ? (
            <VoicePreviewCard
              drafts={voiceDrafts}
              todayKey={todayKey}
              defaultArea={activeArea}
              onChangeDrafts={setVoiceDrafts}
              onConfirm={handleVoiceConfirm}
              onCancel={() => setVoiceDrafts([])}
            />
          ) : null}

          {/* All 5 Categories Summary Cards — Each with its own unique tactile identity */}
          <section className="space-y-3.5">
            {LIFE_AREAS.map((areaId) => {
              const meta = AREA_META[areaId];
              const theme = CATEGORY_THEME[areaId];
              const data = slidesByArea[areaId];
              const doneCount = data.completed.length;
              const areaPct =
                data.totalCount > 0
                  ? Math.round((doneCount / data.totalCount) * 100)
                  : 0;
              const hasActive = data.active.length > 0;

              return (
                <div
                  key={areaId}
                  style={theme.cardStyle}
                  className={`relative overflow-hidden transition-all ${theme.cardClass}`}
                >
                  {/* Subtle thematic motif per category */}
                  {areaId === "personal" ? (
                    <BotanicalLeafSprig className="w-16 h-16 text-[#5E7A52]/14 dark:text-[#9BC28C]/12 absolute -right-2 -top-2 rotate-12" />
                  ) : null}

                  {/* Clickable Category Header -> Opens this Category's Slide */}
                  <button
                    type="button"
                    onClick={() => openCategorySlide(areaId)}
                    className={`relative z-10 w-full flex items-center gap-3 p-3.5 text-left cursor-pointer transition-colors ${theme.headerHoverClass}`}
                  >
                    <AreaArtTile area={areaId} size="sm" />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2">
                        <h2
                          className={`font-display text-[17px] font-medium leading-tight ${theme.titleClass}`}
                        >
                          {meta.shortLabel}
                        </h2>
                        <span
                          className={`text-[11px] font-mono ${theme.subtextClass}`}
                        >
                          {doneCount}/{data.totalCount}
                        </span>
                        {data.remainingMin > 0 ? (
                          <span
                            className={`text-[11px] font-mono opacity-80 ${theme.subtextClass}`}
                          >
                            · {formatMinutesCompact(data.remainingMin)}
                          </span>
                        ) : null}
                      </div>

                      <div
                        className={`mt-1.5 h-[4px] w-full max-w-[170px] rounded-full overflow-hidden ${theme.trackClass}`}
                      >
                        <div
                          style={{ width: `${areaPct}%` }}
                          className={`h-full rounded-full transition-all duration-500 ${theme.barClass}`}
                        />
                      </div>
                    </div>

                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${theme.chevronClass}`}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </span>
                  </button>

                  {/* Compact Pending Tasks List (no Play button on first view — tap row for Detail/Play) */}
                  {hasActive ? (
                    <div
                      className={`relative z-10 px-3 pb-3 pt-2 space-y-1.5 border-t ${theme.dividerClass}`}
                    >
                      {data.active.map((task) => {
                        const subTotal = task.subtasks.length;
                        const subDone = task.subtasks.filter(
                          (s) => s.completed
                        ).length;

                        return (
                          <div
                            key={task.id}
                            className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 transition-colors ${theme.rowClass}`}
                          >
                            {/* 1-tap Check Circle */}
                            <button
                              type="button"
                              onClick={() => onToggleComplete(task.id)}
                              aria-label={task.title}
                              className="w-7 h-7 -ml-1 flex items-center justify-center rounded-full shrink-0 cursor-pointer active:scale-90 transition-transform"
                            >
                              <span
                                className={`w-[20px] h-[20px] rounded-full border-2 flex items-center justify-center ${theme.checkRingClass}`}
                              />
                            </button>

                            {/* Task Title + Compact Time/Duration HUD (opens Detail with Play) */}
                            <button
                              type="button"
                              onClick={() => onSelectTask(task)}
                              className="flex-1 min-w-0 text-left cursor-pointer"
                            >
                              <p
                                className={`font-display text-[14.5px] font-medium leading-snug break-words ${theme.rowTitleClass}`}
                              >
                                {task.title}
                              </p>
                              <div
                                className={`mt-0.5 flex items-center gap-2 text-[11px] font-mono ${theme.rowMetaClass}`}
                              >
                                {task.time ? (
                                  <span
                                    className={`inline-flex items-center gap-0.5 font-semibold ${theme.rowTimeClass}`}
                                  >
                                    <Clock className="w-2.5 h-2.5" />
                                    {task.time}
                                  </span>
                                ) : null}
                                <span>
                                  {formatMinutesCompact(task.durationMin)}
                                </span>
                                {subTotal > 0 ? (
                                  <span className="inline-flex items-center gap-0.5">
                                    <Layers className="w-2.5 h-2.5 opacity-80" />
                                    {subDone}/{subTotal}
                                  </span>
                                ) : null}
                                {task.recurrence !== "none" ? (
                                  <Repeat className="w-2.5 h-2.5 opacity-80" />
                                ) : null}
                              </div>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </section>

          {/* All Completed Today (Collapsible Parchment Pill) */}
          {completedAllToday.length > 0 ? (
            <div className="pt-0.5">
              <button
                type="button"
                onClick={() => setCompletedOpen((v) => !v)}
                className="w-full flex items-center justify-between py-2 px-3.5 rounded-xl bg-[#EADCC7]/90 dark:bg-[#26201B]/90 border border-[#D8C6AC] dark:border-[#3D332B] shadow-xs text-xs font-mono font-semibold text-[#4A3E31] dark:text-[#D5C7B4] cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#D16D3A] stroke-[2.6]" />
                  {completedAllToday.length}
                </span>
                {completedOpen ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {completedOpen ? (
                <div className="mt-2 space-y-2">
                  {completedAllToday.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      todayKey={todayKey}
                      onToggleComplete={onToggleComplete}
                      onStartFocus={onStartFocus}
                      onSelectTask={onSelectTask}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : (
        /* ============================================================
           MODE B: SWIPEABLE 5-CATEGORY SLIDE CAROUSEL
        ============================================================ */
        <div className="space-y-4 animate-fade-in">
          {/* Pure Icon HUD Bar across the 5 Categories + Lightning Quick-Win Toggle */}
          <nav
            aria-label="Categorías"
            className="flex items-center justify-between gap-1.5"
          >
            <div className="flex items-center gap-1.5">
              {LIFE_AREAS.map((areaId, idx) => {
                const slideStats = slidesByArea[areaId];
                const isActive = idx === activeIndex;

                return (
                  <button
                    key={areaId}
                    type="button"
                    onClick={() => goToSlide(idx)}
                    aria-label={AREA_META[areaId].label}
                    title={AREA_META[areaId].label}
                    className={`h-10 px-3 rounded-xl inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all ${
                      isActive
                        ? "bg-[#191715] dark:bg-[#FFFDF9] text-[#FFFDF9] dark:text-[#191715] ring-2 ring-[#FFFDF9]/85 dark:ring-[#D16D3A] shadow-[0_8px_18px_-4px_rgba(20,9,2,0.45)]"
                        : "bg-[#FAF2E4]/95 dark:bg-[#2F2822]/95 border border-[#EFE3D0] dark:border-[#463C32] text-[#2C241B] dark:text-[#E5D8C6] shadow-[0_6px_14px_-4px_rgba(20,9,2,0.28)] hover:bg-[#FFFDF9]"
                    }`}
                  >
                    <AreaIcon area={areaId} className="w-4 h-4" />
                    {slideStats.pendingCount > 0 ? (
                      <span className="text-[11px] font-mono font-semibold">
                        {slideStats.pendingCount}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setOnlyQuickWins((v) => !v)}
              aria-label="≤15m"
              title="≤15m"
              className={`w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer active:scale-95 transition-all shrink-0 shadow-[0_6px_14px_-4px_rgba(20,9,2,0.28)] ${
                onlyQuickWins
                  ? "bg-[#D16D3A] text-[#FFFDF9] ring-2 ring-[#FFFDF9]/80"
                  : "bg-[#FAF2E4]/95 dark:bg-[#2F2822]/95 border border-[#EFE3D0] dark:border-[#463C32] text-[#3B3024] dark:text-[#E5D8C6]"
              }`}
            >
              <Zap className="w-4 h-4" />
            </button>
          </nav>

          {/* SWIPEABLE 5-SLIDE CAROUSEL with flanking Prev / Next buttons on each side of the card */}
          <div className="relative">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Categoría anterior"
              title="Anterior"
              className="absolute -left-3.5 sm:-left-12 top-[58px] -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#FFFDF9]/95 dark:bg-[#221E1B]/95 border border-[#E5D9C6] dark:border-[#4A4138] text-[#171615] dark:text-[#FFFBF4] shadow-[0_8px_20px_-4px_rgba(0,0,0,0.45)] backdrop-blur-sm flex items-center justify-center cursor-pointer hover:scale-105 active:scale-90 transition-all"
            >
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            <button
              type="button"
              onClick={goNext}
              aria-label="Categoría siguiente"
              title="Siguiente"
              className="absolute -right-3.5 sm:-right-12 top-[58px] -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#FFFDF9]/95 dark:bg-[#221E1B]/95 border border-[#E5D9C6] dark:border-[#4A4138] text-[#171615] dark:text-[#FFFBF4] shadow-[0_8px_20px_-4px_rgba(0,0,0,0.45)] backdrop-blur-sm flex items-center justify-center cursor-pointer hover:scale-105 active:scale-90 transition-all"
            >
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            <section
              aria-roledescription="carousel"
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onTouchCancel={handleTouchEnd}
              onWheel={handleWheel}
              className="overflow-hidden -mx-1 px-1"
            >
            <div
              style={{
                transform: `translate3d(calc(${-activeIndex * 100}% + ${dragOffsetPx}px), 0, 0)`,
              }}
              className={`flex items-start ${
                isDragging
                  ? ""
                  : "transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              }`}
            >
              {LIFE_AREAS.map((areaId, idx) => {
                const meta = AREA_META[areaId];
                const theme = CATEGORY_THEME[areaId];
                const data = slidesByArea[areaId];
                const areaDoneCount = data.completed.length;
                const areaPct =
                  data.totalCount > 0
                    ? Math.round((areaDoneCount / data.totalCount) * 100)
                    : 0;
                const keepHeight =
                  idx === activeIndex ||
                  idx === transitioningIndex ||
                  (isDragging && Math.abs(idx - activeIndex) <= 1);

                return (
                  <div
                    key={areaId}
                    aria-hidden={idx !== activeIndex}
                    className={`w-full shrink-0 px-0.5 space-y-3.5 ${
                      keepHeight ? "" : "h-0 overflow-hidden pointer-events-none"
                    }`}
                  >
                    {/* Unique Category-Themed Slide Header Card */}
                    <div
                      style={theme.cardStyle}
                      className={`relative overflow-hidden py-4 px-6 sm:px-4 ${theme.cardClass}`}
                    >
                      {areaId === "personal" ? (
                        <BotanicalLeafSprig className="w-16 h-16 text-[#5E7A52]/14 dark:text-[#9BC28C]/12 absolute -right-2 -top-2 rotate-12" />
                      ) : null}

                      <div className="relative z-10 flex items-center gap-3.5">
                        <AreaArtTile area={areaId} size="md" />

                        <div className="flex-1 min-w-0">
                          <div className="flex items-baseline gap-2">
                            <h2
                              className={`font-display text-xl font-medium leading-tight ${theme.titleClass}`}
                            >
                              {meta.shortLabel}
                            </h2>
                            <span
                              className={`text-xs font-mono ${theme.subtextClass}`}
                            >
                              {areaDoneCount}/{data.totalCount}
                            </span>
                          </div>

                          <div
                            className={`mt-2.5 h-[4px] w-full max-w-[200px] rounded-full overflow-hidden ${theme.trackClass}`}
                          >
                            <div
                              style={{ width: `${areaPct}%` }}
                              className={`h-full rounded-full transition-all duration-500 ${theme.barClass}`}
                            />
                          </div>
                        </div>
                      </div>

                      {/* 5 Dots + Remaining Time */}
                      <div className="relative z-10 mt-3.5 flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          {LIFE_AREAS.map((dotArea, dotIdx) => (
                            <button
                              key={dotArea}
                              type="button"
                              onClick={() => goToSlide(dotIdx)}
                              aria-label={AREA_META[dotArea].shortLabel}
                              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                                dotIdx === activeIndex
                                  ? "w-6 bg-[#D16D3A]"
                                  : theme.isDarkCard
                                  ? "w-1.5 bg-[#574D44] hover:bg-[#8C7D6B]"
                                  : "w-1.5 bg-[#D8CBB5] dark:bg-[#433C34] hover:bg-[#B9AA92]"
                              }`}
                            />
                          ))}
                        </div>

                        {data.remainingMin > 0 ? (
                          <span
                            className={`text-[11px] font-mono ${theme.subtextClass}`}
                          >
                            {formatMinutesCompact(data.remainingMin)}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {/* Dual Task Creation Buttons (Notepad+Pencil & Notepad+Mic) for this Category */}
                    <DualTaskAddBar
                      todayKey={todayKey}
                      defaultArea={areaId}
                      onManualAdd={() =>
                        onOpenQuickCapture({
                          scheduledDate: todayKey,
                          area: areaId,
                        })
                      }
                      onVoiceResult={(result) =>
                        handleVoiceResult(result, areaId)
                      }
                      onVoiceError={onVoiceError}
                    />

                    {/* Interpreted Voice Preview Card */}
                    {idx === activeIndex && voiceDrafts.length > 0 ? (
                      <VoicePreviewCard
                        drafts={voiceDrafts}
                        todayKey={todayKey}
                        defaultArea={areaId}
                        onChangeDrafts={setVoiceDrafts}
                        onConfirm={handleVoiceConfirm}
                        onCancel={() => setVoiceDrafts([])}
                      />
                    ) : null}

                    {/* Active Tasks */}
                    {data.active.length > 0 ? (
                      <div className="space-y-2.5">
                        {data.active.map((task) => (
                          <TaskCard
                            key={task.id}
                            task={task}
                            todayKey={todayKey}
                            hideAreaLabel
                            showMoveToTomorrow
                            onToggleComplete={onToggleComplete}
                            onStartFocus={onStartFocus}
                            onSelectTask={onSelectTask}
                            onMoveToTomorrow={onMoveToTomorrow}
                          />
                        ))}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenQuickCapture({
                            area: areaId,
                            scheduledDate: todayKey,
                          })
                        }
                        aria-label="Nueva"
                        className="w-full rounded-[24px] bg-[#FAF2E4]/90 hover:bg-[#FFFDF9] dark:bg-[#2B241E]/90 border border-[#E7D8C3] dark:border-[#463C32] shadow-[0_8px_20px_-6px_rgba(22,10,2,0.28)] py-8 flex items-center justify-center text-[#5C4E3C] dark:text-[#E5D8C6] hover:text-[#D16D3A] cursor-pointer transition-all"
                      >
                        <Plus className="w-6 h-6 stroke-[2]" />
                      </button>
                    )}

                    {/* Unscheduled Inbox items for this category */}
                    {data.inbox.length > 0 ? (
                      <div className="rounded-[22px] bg-[#F5EBDC]/92 dark:bg-[#28221D]/92 border border-[#E6D7C0] dark:border-[#42382F] shadow-[0_8px_22px_-6px_rgba(22,10,2,0.3)] p-3 space-y-2">
                        <div className="flex items-center gap-1.5 px-1 text-[#5C4E3C] dark:text-[#D5C7B4]">
                          <Inbox className="w-3.5 h-3.5" />
                          <span className="text-[11px] font-mono font-bold">
                            {data.inbox.length}
                          </span>
                        </div>
                        <div className="space-y-2">
                          {data.inbox.map((inboxTask) => (
                            <TaskCard
                              key={inboxTask.id}
                              task={inboxTask}
                              todayKey={todayKey}
                              hideAreaLabel
                              showMoveToToday
                              onToggleComplete={onToggleComplete}
                              onStartFocus={onStartFocus}
                              onSelectTask={onSelectTask}
                              onMoveToToday={onMoveToToday}
                            />
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {/* Completed items toggle */}
                    {areaDoneCount > 0 ? (
                      <div className="pt-0.5">
                        <button
                          type="button"
                          onClick={() => setCompletedOpen((v) => !v)}
                          className="w-full flex items-center justify-between py-2 px-3.5 rounded-xl bg-[#EADCC7]/90 dark:bg-[#26201B]/90 border border-[#D8C6AC] dark:border-[#3D332B] shadow-xs text-xs font-mono font-semibold text-[#4A3E31] dark:text-[#D5C7B4] cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-[#D16D3A] stroke-[2.6]" />
                            {areaDoneCount}
                          </span>
                          {completedOpen ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>

                        {completedOpen ? (
                          <div className="mt-2 space-y-2">
                            {data.completed.map((task) => (
                              <TaskCard
                                key={task.id}
                                task={task}
                                todayKey={todayKey}
                                hideAreaLabel
                                onToggleComplete={onToggleComplete}
                                onStartFocus={onStartFocus}
                                onSelectTask={onSelectTask}
                              />
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>
          </div>
        </div>
      )}
    </div>
  );
}
