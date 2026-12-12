"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Check,
  Inbox,
  RotateCcw,
  Eraser,
  NotebookPen,
  Layers,
  Plus,
} from "lucide-react";
import { AREA_META, LIFE_AREAS, LifeArea, Task } from "../lib/types";
import { formatMinutesCompact, isPastDate, parseDateKey } from "../lib/dates";
import { AreaIcon } from "./AreaIcon";
import { NewTaskPayload, QuickCaptureDefaults } from "./QuickCaptureSheet";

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

function formatTime12h(time24: string): string {
  const [hStr, mStr] = time24.split(":");
  const h = Number.parseInt(hStr, 10);
  const m = Number.parseInt(mStr, 10);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return time24;
  const suffix = h >= 12 ? "pm" : "am";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${h12} ${suffix}` : `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

function buildSubtitle(task: Task): string {
  const parts: string[] = ["Hoy"];
  if (task.time) {
    parts.push(formatTime12h(task.time));
  }
  if (task.durationMin > 0) {
    parts.push(formatMinutesCompact(task.durationMin));
  }
  return parts.join(" | ");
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
  onSelectTask,
  onOpenQuickCapture,
  onRolloverAllToToday,
  onRolloverAllToInbox,
  onClearDemoData,
}: TodayViewProps) {
  const [completedOpen, setCompletedOpen] = useState(showCompleted);

  const touchStartRef = useRef<{
    x: number;
    y: number;
    lockedAxis: "x" | "y" | null;
  } | null>(null);
  const wheelCooldownRef = useRef<number>(0);

  const activeIndex = Math.max(0, LIFE_AREAS.indexOf(activeArea));

  const goToSlide = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(LIFE_AREAS.length - 1, idx));
      onChangeActiveArea(LIFE_AREAS[clamped]);
      onChangeViewMode("slide");
    },
    [onChangeActiveArea, onChangeViewMode]
  );

  const goPrev = useCallback(() => {
    const prevIdx =
      activeIndex > 0 ? activeIndex - 1 : LIFE_AREAS.length - 1;
    goToSlide(prevIdx);
  }, [activeIndex, goToSlide]);

  const goNext = useCallback(() => {
    const nextIdx =
      activeIndex < LIFE_AREAS.length - 1 ? activeIndex + 1 : 0;
    goToSlide(nextIdx);
  }, [activeIndex, goToSlide]);

  // Keyboard arrow navigation when in category slide view
  useEffect(() => {
    if (viewMode !== "slide") return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (isEditing) return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [viewMode, goNext, goPrev]);

  const {
    overdueTasks,
    pendingTodayAll,
    completedTodayAll,
    pendingByArea,
    completedByArea,
    totalToday,
    doneToday,
    progressPct,
    expPoints,
  } = useMemo(() => {
    const overdue: Task[] = [];
    const todayAll: Task[] = [];

    for (const task of tasks) {
      if (task.scheduledDate === todayKey) {
        todayAll.push(task);
      } else if (
        !task.completed &&
        task.scheduledDate &&
        isPastDate(task.scheduledDate, todayKey)
      ) {
        overdue.push(task);
      }
    }

    const byTimeThenCreated = (a: Task, b: Task) => {
      if (a.time && b.time) return a.time.localeCompare(b.time);
      if (a.time) return -1;
      if (b.time) return 1;
      return a.createdAt.localeCompare(b.createdAt);
    };

    const pendingAll = todayAll
      .filter((t) => !t.completed)
      .sort(byTimeThenCreated);
    const completedAll = todayAll
      .filter((t) => t.completed)
      .sort((a, b) => (b.completedAt || "").localeCompare(a.completedAt || ""));

    const pByArea: Record<LifeArea, Task[]> = {
      casa: [],
      trabajo: [],
      estudios: [],
      personal: [],
      proyectos: [],
    };
    const cByArea: Record<LifeArea, Task[]> = {
      casa: [],
      trabajo: [],
      estudios: [],
      personal: [],
      proyectos: [],
    };

    for (const t of pendingAll) pByArea[t.area].push(t);
    for (const t of completedAll) cByArea[t.area].push(t);

    const total = todayAll.length;
    const done = completedAll.length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    return {
      overdueTasks: overdue,
      pendingTodayAll: pendingAll,
      completedTodayAll: completedAll,
      pendingByArea: pByArea,
      completedByArea: cByArea,
      totalToday: total,
      doneToday: done,
      progressPct: pct,
      expPoints: done * 100,
    };
  }, [tasks, todayKey]);

  const formattedDateEs = useMemo(() => {
    const d = parseDateKey(todayKey);
    const raw = new Intl.DateTimeFormat("es-ES", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(d);
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [todayKey]);

  const visiblePending =
    viewMode === "summary" ? pendingTodayAll : pendingByArea[activeArea];
  const visibleCompleted =
    viewMode === "summary" ? completedTodayAll : completedByArea[activeArea];

  const handleTouchStart = (e: React.TouchEvent) => {
    if (viewMode !== "slide") return;
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY, lockedAxis: null };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (viewMode !== "slide" || !touchStartRef.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) >= 48) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (viewMode !== "slide") return;
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 28) {
      return;
    }
    const now = Date.now();
    if (now - wheelCooldownRef.current < 420) return;
    wheelCooldownRef.current = now;
    if (e.deltaX > 0) goNext();
    else goPrev();
  };

  return (
    <div
      className="space-y-5"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onWheel={handleWheel}
    >
      {/* 1. KOTOKOI Greeting Row */}
      <section className="flex items-center gap-3.5">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#F97316] to-[#EA580C] text-white flex items-center justify-center shadow-[0_6px_18px_-4px_rgba(249,115,22,0.45)] shrink-0">
          <svg
            viewBox="0 0 36 36"
            fill="none"
            aria-hidden="true"
            className="w-8 h-8"
          >
            <path
              d="M9 21c0-6 4.6-9.5 10.2-9.5 2.8 0 5 1.3 6 3.2-2.8-.4-5.9.9-8.1 3.6-2.2 2.5-4.9 3.8-8.1 2.7Z"
              fill="#FFFFFF"
            />
            <path
              d="M9 21c1.6 3.9 5.5 6.2 10.3 5.7 3.2-.4 5.7-2.5 6.2-5.3-2.1 2.2-5.5 2.8-8.9 1.2-3-1.4-5.5-2-7.6-1.6Z"
              fill="rgba(255,255,255,0.45)"
            />
            <circle cx="24" cy="9.5" r="1.8" fill="#FFFFFF" />
          </svg>
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-[#666666] dark:text-[#A3A3A3] truncate">
            {formattedDateEs}
          </p>
          <h1 className="font-display text-[22px] font-semibold tracking-tight text-[#111111] dark:text-white leading-tight">
            Bienvenido
          </h1>
        </div>

        {isDemoData ? (
          <button
            type="button"
            onClick={onClearDemoData}
            title="Limpiar tareas de ejemplo"
            aria-label="Limpiar ejemplo"
            className="w-9 h-9 rounded-xl bg-white dark:bg-[#1B1B1B] border border-[#EBEBEB] dark:border-[#262626] text-[#737373] hover:text-[#F97316] flex items-center justify-center shrink-0 cursor-pointer active:scale-90 transition-all shadow-xs"
          >
            <Eraser className="w-4 h-4" />
          </button>
        ) : null}
      </section>

      {/* 2. KOTOKOI Progress + EXP Elevated Card */}
      <section className="rounded-2xl bg-white dark:bg-[#1B1B1B] border border-[#F0F0F0] dark:border-[#262626] shadow-[0_6px_22px_-4px_rgba(0,0,0,0.08),0_2px_6px_-1px_rgba(0,0,0,0.04)] dark:shadow-[0_8px_24px_-4px_rgba(0,0,0,0.5)] px-4 py-3.5">
        <div className="flex items-center justify-between gap-2 text-[13px]">
          <span className="font-semibold text-[#111111] dark:text-white">
            {doneToday} de {totalToday} completados
          </span>
          <span className="font-semibold text-[#F97316] tabular-nums">
            {expPoints} EXP
          </span>
        </div>

        <div className="mt-2.5 h-3 w-full rounded-full bg-[#B8B8B8] dark:bg-[#A3A3A3]/75 overflow-hidden">
          <div
            style={{ width: `${progressPct}%` }}
            className="h-full rounded-full bg-[#F97316] transition-all duration-500 ease-out"
          />
        </div>
      </section>

      {/* Overdue Rollover Pill (only when past items exist) */}
      {overdueTasks.length > 0 ? (
        <section className="rounded-2xl bg-white dark:bg-[#1B1B1B] border border-[#F97316]/30 shadow-xs px-3.5 py-2.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F97316]">
            <RotateCcw className="w-3.5 h-3.5" />
            {overdueTasks.length} atrasadas
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRolloverAllToToday}
              className="h-7 px-3 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold cursor-pointer active:scale-95 transition-all"
            >
              Traer a hoy
            </button>
            <button
              type="button"
              onClick={onRolloverAllToInbox}
              aria-label="Mover a backlog"
              title="Mover a backlog"
              className="w-7 h-7 rounded-lg bg-[#F5F5F5] dark:bg-[#262626] text-[#525252] dark:text-[#D4D4D4] flex items-center justify-center cursor-pointer active:scale-95 transition-all"
            >
              <Inbox className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      ) : null}

      {/* 3. KOTOKOI Horizontal Category Tile Row (Todo + 5 Categories with Floating Orange Count Badges) */}
      <nav
        aria-label="Categorías"
        className="flex items-center gap-2.5 overflow-x-auto no-scrollbar py-2 -my-2 px-0.5 -mx-0.5"
      >
        {/* "Todo" Tile */}
        <button
          type="button"
          onClick={() => onChangeViewMode("summary")}
          className={`relative min-w-[66px] h-[68px] px-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 shrink-0 cursor-pointer active:scale-95 transition-all ${
            viewMode === "summary"
              ? "bg-[#111111] text-white dark:bg-white dark:text-[#111111] shadow-[0_8px_20px_-4px_rgba(0,0,0,0.28)]"
              : "bg-white dark:bg-[#1B1B1B] text-[#111111] dark:text-white border border-[#F0F0F0] dark:border-[#262626] shadow-[0_4px_16px_-4px_rgba(0,0,0,0.08)] dark:shadow-[0_6px_18px_-4px_rgba(0,0,0,0.45)]"
          }`}
        >
          <NotebookPen className="w-5 h-5 stroke-[1.8]" />
          <span className="text-[11px] font-medium leading-none">Todo</span>
        </button>

        {/* 5 Category Tiles */}
        {LIFE_AREAS.map((areaId, idx) => {
          const isActive = viewMode === "slide" && activeArea === areaId;
          const pendingCount = pendingByArea[areaId].length;
          const label =
            areaId === "estudios" ? "Estudio" : AREA_META[areaId].shortLabel;

          return (
            <button
              key={areaId}
              type="button"
              onClick={() => goToSlide(idx)}
              className={`relative min-w-[66px] h-[68px] px-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 shrink-0 cursor-pointer active:scale-95 transition-all ${
                isActive
                  ? "bg-[#111111] text-white dark:bg-white dark:text-[#111111] shadow-[0_8px_20px_-4px_rgba(0,0,0,0.28)]"
                  : "bg-white dark:bg-[#1B1B1B] text-[#111111] dark:text-white border border-[#F0F0F0] dark:border-[#262626] shadow-[0_4px_16px_-4px_rgba(0,0,0,0.08)] dark:shadow-[0_6px_18px_-4px_rgba(0,0,0,0.45)]"
              }`}
            >
              <AreaIcon area={areaId} className="w-5 h-5 stroke-[1.8]" />
              <span className="text-[11px] font-medium leading-none">
                {label}
              </span>
              {pendingCount > 0 ? (
                <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full bg-[#F97316] text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                  {pendingCount}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* 4. Section Title + Prev/Next Category Controls when Filtered */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <h2 className="font-display text-[18px] font-semibold text-[#111111] dark:text-white">
          {viewMode === "summary"
            ? "Mis pendientes"
            : AREA_META[activeArea].label}
        </h2>

        {viewMode === "slide" ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Categoría anterior"
              className="w-8 h-8 rounded-full bg-white dark:bg-[#1B1B1B] border border-[#EAEAEA] dark:border-[#2A2A2A] text-[#111111] dark:text-white flex items-center justify-center shadow-xs cursor-pointer active:scale-90 transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Categoría siguiente"
              className="w-8 h-8 rounded-full bg-white dark:bg-[#1B1B1B] border border-[#EAEAEA] dark:border-[#2A2A2A] text-[#111111] dark:text-white flex items-center justify-center shadow-xs cursor-pointer active:scale-90 transition-all"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        ) : null}
      </div>

      {/* 5. KOTOKOI "Mis pendientes" Elevated Task Cards */}
      <section className="space-y-3">
        {visiblePending.length > 0 ? (
          visiblePending.map((task) => {
            const subTotal = task.subtasks.length;
            const subDone = task.subtasks.filter((s) => s.completed).length;

            return (
              <div
                key={task.id}
                className="rounded-2xl bg-white dark:bg-[#1B1B1B] border border-[#F0F0F0] dark:border-[#262626] shadow-[0_6px_22px_-4px_rgba(0,0,0,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_8px_22px_-4px_rgba(0,0,0,0.5)] px-4 py-4 flex items-center gap-3.5 transition-all hover:border-[#F97316]/35"
              >
                {/* Left: Clean stroke category icon */}
                <button
                  type="button"
                  onClick={() => onSelectTask(task)}
                  aria-label={AREA_META[task.area].shortLabel}
                  className="text-[#111111] dark:text-white shrink-0 cursor-pointer"
                >
                  <AreaIcon area={task.area} className="w-5 h-5 stroke-[1.8]" />
                </button>

                {/* Center: Bold Title + Subtle Metadata */}
                <button
                  type="button"
                  onClick={() => onSelectTask(task)}
                  className="flex-1 min-w-0 text-left cursor-pointer"
                >
                  <p className="text-[15px] font-semibold leading-snug text-[#111111] dark:text-white">
                    {task.title}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-[#7A7A7A] dark:text-[#8E8E93]">
                    <span>{buildSubtitle(task)}</span>
                    {subTotal > 0 ? (
                      <span className="inline-flex items-center gap-1 text-[#F97316] font-medium">
                        <Layers className="w-3 h-3" />
                        {subDone}/{subTotal}
                      </span>
                    ) : null}
                  </div>
                </button>

                {/* Right: Signature Koi Orange Check Ring */}
                <button
                  type="button"
                  onClick={() => onToggleComplete(task.id)}
                  aria-label={`Completar ${task.title}`}
                  className="w-8 h-8 rounded-full border-[2.5px] border-[#F97316] hover:bg-[#F97316]/12 flex items-center justify-center shrink-0 cursor-pointer active:scale-90 transition-all"
                />
              </div>
            );
          })
        ) : (
          <button
            type="button"
            onClick={() =>
              onOpenQuickCapture({
                scheduledDate: todayKey,
                area: viewMode === "slide" ? activeArea : "casa",
              })
            }
            className="w-full rounded-2xl bg-white dark:bg-[#1B1B1B] border border-dashed border-[#DFDFDF] dark:border-[#2E2E2E] py-9 flex flex-col items-center justify-center gap-1.5 text-[#7A7A7A] dark:text-[#8E8E93] hover:text-[#F97316] hover:border-[#F97316]/50 cursor-pointer transition-all"
          >
            <Plus className="w-5 h-5" />
            <span className="text-xs font-medium">Sin pendientes aquí</span>
          </button>
        )}
      </section>

      {/* Collapsible Completed Tasks */}
      {visibleCompleted.length > 0 ? (
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setCompletedOpen((v) => !v)}
            className="w-full flex items-center justify-between px-4 py-2.5 rounded-2xl bg-white/80 dark:bg-[#1B1B1B]/80 border border-[#F0F0F0] dark:border-[#262626] text-xs font-medium text-[#737373] dark:text-[#9A9A9A] cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-[#F97316]" />
              Completadas ({visibleCompleted.length})
            </span>
            {completedOpen ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {completedOpen ? (
            <div className="mt-2.5 space-y-2.5">
              {visibleCompleted.map((task) => (
                <div
                  key={task.id}
                  className="rounded-2xl bg-white/75 dark:bg-[#1B1B1B]/75 border border-[#F0F0F0] dark:border-[#262626] px-4 py-3.5 flex items-center gap-3.5 opacity-70"
                >
                  <AreaIcon
                    area={task.area}
                    className="w-5 h-5 text-[#7A7A7A] shrink-0"
                  />
                  <button
                    type="button"
                    onClick={() => onSelectTask(task)}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <p className="text-[14px] font-medium line-through text-[#7A7A7A] dark:text-[#8E8E93] truncate">
                      {task.title}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleComplete(task.id)}
                    aria-label={`Desmarcar ${task.title}`}
                    className="w-8 h-8 rounded-full bg-[#F97316] text-white flex items-center justify-center shrink-0 cursor-pointer active:scale-90 transition-all"
                  >
                    <Check className="w-4 h-4 stroke-[2.8]" />
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
