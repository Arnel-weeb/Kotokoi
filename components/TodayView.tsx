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
import {
  CategoryConfig,
  LifeArea,
  Task,
  getCategoryLabel,
} from "../lib/types";
import { isPastDate, parseDateKey } from "../lib/dates";
import { AreaIcon } from "./AreaIcon";
import { QuickCaptureDefaults } from "./QuickCaptureSheet";

export type TodayViewMode = "summary" | "slide";

export interface TodayViewProps {
  tasks: Task[];
  todayKey: string;
  userName?: string;
  avatarImage?: string;
  categories: CategoryConfig[];
  isDemoData: boolean;
  showCompleted: boolean;
  viewMode: TodayViewMode;
  onChangeViewMode: (mode: TodayViewMode) => void;
  activeArea: LifeArea;
  onChangeActiveArea: (area: LifeArea) => void;
  onReorderCategories: (next: CategoryConfig[]) => void;
  onOpenAddCategory: () => void;
  onToggleComplete: (taskId: string) => void;
  onSelectTask: (task: Task) => void;
  onOpenQuickCapture: (defaults?: QuickCaptureDefaults) => void;
  onRolloverAllToToday: () => void;
  onRolloverAllToInbox: () => void;
  onClearDemoData: () => void;
}

function formatTime12h(time24: string): string {
  const [hStr, mStr] = time24.split(":");
  const h = Number.parseInt(hStr, 10);
  const m = Number.parseInt(mStr, 10);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return time24;
  const suffix = h >= 12 ? "pm" : "am";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0
    ? `${h12} ${suffix}`
    : `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

function buildSubtitle(task: Task): string {
  const parts: string[] = ["Hoy"];
  if (task.time) {
    parts.push(formatTime12h(task.time));
  }
  return parts.join(" | ");
}

const HOLD_TO_DRAG_MS = 300;

export function TodayView({
  tasks,
  todayKey,
  userName = "Koi Torres",
  avatarImage = "/avatar.png",
  categories,
  isDemoData,
  showCompleted,
  viewMode,
  onChangeViewMode,
  activeArea,
  onChangeActiveArea,
  onReorderCategories,
  onOpenAddCategory,
  onToggleComplete,
  onSelectTask,
  onOpenQuickCapture,
  onRolloverAllToToday,
  onRolloverAllToInbox,
  onClearDemoData,
}: TodayViewProps) {
  const [completedOpen, setCompletedOpen] = useState(showCompleted);
  const [draggingCatId, setDraggingCatId] = useState<string | null>(null);

  const touchStartRef = useRef<{
    x: number;
    y: number;
  } | null>(null);
  const wheelCooldownRef = useRef<number>(0);

  // Press-and-hold drag-to-reorder refs
  const tileRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const holdTimerRef = useRef<number | null>(null);
  const holdStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const justDraggedRef = useRef<boolean>(false);
  const categoriesRef = useRef<CategoryConfig[]>(categories);

  useEffect(() => {
    categoriesRef.current = categories;
  }, [categories]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
      }
    };
  }, []);

  const activeIndex = Math.max(
    0,
    categories.findIndex((c) => c.id === activeArea)
  );

  const goToSlide = useCallback(
    (idx: number) => {
      if (categories.length === 0) return;
      const clamped = Math.max(0, Math.min(categories.length - 1, idx));
      onChangeActiveArea(categories[clamped].id);
      onChangeViewMode("slide");
    },
    [categories, onChangeActiveArea, onChangeViewMode]
  );

  const goPrev = useCallback(() => {
    if (categories.length === 0) return;
    const prevIdx = activeIndex > 0 ? activeIndex - 1 : categories.length - 1;
    goToSlide(prevIdx);
  }, [activeIndex, categories.length, goToSlide]);

  const goNext = useCallback(() => {
    if (categories.length === 0) return;
    const nextIdx = activeIndex < categories.length - 1 ? activeIndex + 1 : 0;
    goToSlide(nextIdx);
  }, [activeIndex, categories.length, goToSlide]);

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

    const pByArea: Record<string, Task[]> = {};
    const cByArea: Record<string, Task[]> = {};

    for (const t of pendingAll) {
      if (!pByArea[t.area]) pByArea[t.area] = [];
      pByArea[t.area].push(t);
    }
    for (const t of completedAll) {
      if (!cByArea[t.area]) cByArea[t.area] = [];
      cByArea[t.area].push(t);
    }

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
    viewMode === "summary" ? pendingTodayAll : pendingByArea[activeArea] ?? [];
  const visibleCompleted =
    viewMode === "summary"
      ? completedTodayAll
      : completedByArea[activeArea] ?? [];

  // Press-and-hold handlers for category tiles
  const cancelHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const handleTilePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    catId: string
  ) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    holdStartPosRef.current = { x: e.clientX, y: e.clientY };
    justDraggedRef.current = false;
    const targetEl = e.currentTarget;
    const pointerId = e.pointerId;

    cancelHoldTimer();
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      justDraggedRef.current = true;
      setDraggingCatId(catId);
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        try {
          navigator.vibrate(18);
        } catch {
          // Ignore unsupported vibrate
        }
      }
      try {
        targetEl.setPointerCapture(pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
    }, HOLD_TO_DRAG_MS);
  };

  const handleTilePointerMove = (
    e: React.PointerEvent<HTMLButtonElement>,
    catId: string
  ) => {
    if (draggingCatId !== catId) {
      const start = holdStartPosRef.current;
      if (start) {
        const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
        if (dist > 10) {
          cancelHoldTimer();
        }
      }
      return;
    }

    // Actively dragging: check if pointer crossed a neighbor tile's horizontal center
    const list = categoriesRef.current;
    const currentIdx = list.findIndex((c) => c.id === catId);
    if (currentIdx === -1) return;

    if (currentIdx > 0) {
      const prevEl = tileRefs.current[list[currentIdx - 1].id];
      if (prevEl) {
        const rect = prevEl.getBoundingClientRect();
        if (e.clientX < rect.left + rect.width * 0.55) {
          const next = [...list];
          [next[currentIdx - 1], next[currentIdx]] = [
            next[currentIdx],
            next[currentIdx - 1],
          ];
          onReorderCategories(next);
          return;
        }
      }
    }

    if (currentIdx < list.length - 1) {
      const nextEl = tileRefs.current[list[currentIdx + 1].id];
      if (nextEl) {
        const rect = nextEl.getBoundingClientRect();
        if (e.clientX > rect.left + rect.width * 0.45) {
          const next = [...list];
          [next[currentIdx], next[currentIdx + 1]] = [
            next[currentIdx + 1],
            next[currentIdx],
          ];
          onReorderCategories(next);
        }
      }
    }
  };

  const handleTilePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    cancelHoldTimer();
    holdStartPosRef.current = null;
    if (draggingCatId) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      setDraggingCatId(null);
      window.setTimeout(() => {
        justDraggedRef.current = false;
      }, 60);
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (viewMode !== "slide" || draggingCatId) return;
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (viewMode !== "slide" || draggingCatId || !touchStartRef.current) return;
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
    if (viewMode !== "slide" || draggingCatId) return;
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 28) {
      return;
    }
    const now = Date.now();
    if (now - wheelCooldownRef.current < 420) return;
    wheelCooldownRef.current = now;
    if (e.deltaX > 0) goNext();
    else goPrev();
  };

  const activeCategoryMeta = getCategoryLabel(activeArea, categories);

  return (
    <div
      className="space-y-5"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onWheel={handleWheel}
    >
      {/* 1. KOTOKOI Greeting Row */}
      <section className="flex items-center gap-3.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={avatarImage || "/avatar.png"}
          alt={userName || "Koi Torres"}
          className="w-14 h-14 rounded-2xl object-cover shadow-[0_6px_18px_-4px_rgba(0,0,0,0.18)] border border-[#F0F0F0] dark:border-[#262626] shrink-0"
        />

        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-[#666666] dark:text-[#A3A3A3] truncate">
            {formattedDateEs}
          </p>
          <h1 className="font-display text-[21px] font-semibold tracking-tight text-[#111111] dark:text-white leading-tight truncate">
            Bienvenido, {userName || "Koi Torres"}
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

      {/* 2. KOTOKOI Progress + EXP Elevated Frosted Card over Hero Banner */}
      <section className="rounded-2xl bg-white/88 dark:bg-[#171717]/84 backdrop-blur-md border border-[#F0F0F0] dark:border-white/10 shadow-[0_6px_22px_-4px_rgba(0,0,0,0.08),0_2px_6px_-1px_rgba(0,0,0,0.04)] dark:shadow-[0_10px_28px_-4px_rgba(0,0,0,0.6)] px-4 py-3.5">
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

      {/* Overdue Rollover Pill */}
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

      {/* 3. Horizontally Scrollable + Long-Press Reorderable Category Strip + (+) Add Button */}
      <div className="pt-14 space-y-1.5">
        {draggingCatId ? (
          <p className="text-[11px] font-medium text-[#F97316] px-1 animate-fade-in">
            Arrastra a izquierda o derecha para mover la categoría
          </p>
        ) : null}

        <nav
          aria-label="Categorías"
          className="flex items-center gap-2.5 overflow-x-auto kotokoi-scrollbar pt-2 pb-3 -mt-2 px-0.5 -mx-0.5 select-none"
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

          {/* Draggable / Reorderable Category Tiles */}
          {categories.map((cat, idx) => {
            const isActive = viewMode === "slide" && activeArea === cat.id;
            const isDragging = draggingCatId === cat.id;
            const pendingCount = (pendingByArea[cat.id] ?? []).length;

            return (
              <button
                key={cat.id}
                ref={(el) => {
                  tileRefs.current[cat.id] = el;
                }}
                type="button"
                onPointerDown={(e) => handleTilePointerDown(e, cat.id)}
                onPointerMove={(e) => handleTilePointerMove(e, cat.id)}
                onPointerUp={handleTilePointerUp}
                onPointerCancel={handleTilePointerUp}
                onContextMenu={(e) => e.preventDefault()}
                onClick={() => {
                  if (justDraggedRef.current) return;
                  goToSlide(idx);
                }}
                style={{ touchAction: isDragging ? "none" : "pan-x" }}
                title="Mantén presionado para mover"
                className={`relative min-w-[68px] h-[68px] px-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-all ${
                  isDragging
                    ? "scale-105 z-20 ring-2 ring-[#F97316] shadow-xl bg-[#111111] text-white dark:bg-white dark:text-[#111111] cursor-grabbing"
                    : isActive
                    ? "bg-[#111111] text-white dark:bg-white dark:text-[#111111] shadow-[0_8px_20px_-4px_rgba(0,0,0,0.28)] active:scale-95"
                    : "bg-white dark:bg-[#1B1B1B] text-[#111111] dark:text-white border border-[#F0F0F0] dark:border-[#262626] shadow-[0_4px_16px_-4px_rgba(0,0,0,0.08)] dark:shadow-[0_6px_18px_-4px_rgba(0,0,0,0.45)] active:scale-95"
                }`}
              >
                <AreaIcon
                  area={cat.id}
                  categories={categories}
                  className="w-5 h-5 stroke-[1.8]"
                />
                <span className="text-[11px] font-medium leading-none max-w-[60px] truncate">
                  {cat.shortLabel}
                </span>
                {pendingCount > 0 ? (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full bg-[#F97316] text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                    {pendingCount}
                  </span>
                ) : null}
              </button>
            );
          })}

          {/* (+) Create Custom Category Tile */}
          <button
            type="button"
            onClick={onOpenAddCategory}
            aria-label="Añadir categoría"
            title="Crear categoría personalizada"
            className="min-w-[66px] h-[68px] px-2.5 rounded-2xl bg-white/80 dark:bg-[#1B1B1B]/80 hover:bg-white dark:hover:bg-[#222222] border border-dashed border-[#D4D4D4] dark:border-[#333333] hover:border-[#F97316] text-[#737373] dark:text-[#A3A3A3] hover:text-[#F97316] flex flex-col items-center justify-center gap-1 shrink-0 cursor-pointer active:scale-95 transition-all"
          >
            <Plus className="w-5 h-5 stroke-[2]" />
            <span className="text-[10px] font-medium leading-none">Nueva</span>
          </button>
        </nav>
      </div>

      {/* 4. Section Title + Prev/Next Category Controls when Filtered */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <h2 className="font-display text-[18px] font-semibold text-[#111111] dark:text-white">
          {viewMode === "summary"
            ? "Mis pendientes"
            : activeCategoryMeta.label}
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
                <button
                  type="button"
                  onClick={() => onSelectTask(task)}
                  aria-label={getCategoryLabel(task.area, categories).shortLabel}
                  className="text-[#111111] dark:text-white shrink-0 cursor-pointer"
                >
                  <AreaIcon
                    area={task.area}
                    categories={categories}
                    className="w-5 h-5 stroke-[1.8]"
                  />
                </button>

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
                area:
                  viewMode === "slide"
                    ? activeArea
                    : categories[0]?.id ?? "casa",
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
                    categories={categories}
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
