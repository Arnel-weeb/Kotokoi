"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  ArrowRight,
  Sun,
  Inbox,
} from "lucide-react";
import { AREA_META, CategoryConfig, LifeArea, Task } from "../lib/types";
import {
  addDays,
  formatMinutesCompact,
  getUpcomingDays,
  parseDateKey,
} from "../lib/dates";
import { TaskCard } from "./TaskCard";
import { QuickCaptureDefaults } from "./QuickCaptureSheet";

export interface WeekViewProps {
  tasks: Task[];
  todayKey: string;
  categories?: CategoryConfig[];
  onToggleComplete: (taskId: string) => void;
  onSelectTask: (task: Task) => void;
  onScheduleTaskToDate: (taskId: string, dateKey: string) => void;
  onOpenQuickCapture: (defaults?: QuickCaptureDefaults) => void;
}

export function WeekView({
  tasks,
  todayKey,
  categories,
  onToggleComplete,
  onSelectTask,
  onScheduleTaskToDate,
  onOpenQuickCapture,
}: WeekViewProps) {
  const [windowStartKey, setWindowStartKey] = useState(todayKey);
  const [selectedDayKey, setSelectedDayKey] = useState(todayKey);

  const days = useMemo(
    () => getUpcomingDays(windowStartKey, 7),
    [windowStartKey]
  );

  const { byDay, inboxTasks } = useMemo(() => {
    const map = new Map<string, Task[]>();
    const inbox: Task[] = [];
    for (const t of tasks) {
      if (t.scheduledDate === null) {
        if (!t.completed) inbox.push(t);
        continue;
      }
      const list = map.get(t.scheduledDate) || [];
      list.push(t);
      map.set(t.scheduledDate, list);
    }
    return { byDay: map, inboxTasks: inbox };
  }, [tasks]);

  const selectedDayTasks = useMemo(() => {
    const list = [...(byDay.get(selectedDayKey) || [])];
    list.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (a.time && b.time) return a.time.localeCompare(b.time);
      return a.durationMin - b.durationMin;
    });
    return list;
  }, [byDay, selectedDayKey]);

  const selectedActiveMin = selectedDayTasks
    .filter((t) => !t.completed)
    .reduce((acc, t) => acc + t.durationMin, 0);

  const selectedCompactDate = useMemo(() => {
    const d = parseDateKey(selectedDayKey);
    const mon = new Intl.DateTimeFormat("es-ES", { month: "short" })
      .format(d)
      .replace(".", "")
      .toUpperCase();
    return `${d.getDate()} ${mon}`;
  }, [selectedDayKey]);

  return (
    <div className="space-y-5">
      {/* High-Contrast HUD Week Controls */}
      <section className="space-y-3">
        <div className="flex items-center justify-between rounded-2xl bg-[#FFFFFF] dark:bg-[#1B1B1B] border border-[#EAEAEA] dark:border-[#2A2A2A] shadow-[0_10px_24px_-6px_rgba(22,10,2,0.34)] px-4 py-2.5">
          <span className="font-mono text-xs font-bold tracking-wider text-[#111111] dark:text-[#FFFFFF]">
            {selectedCompactDate}
            {selectedActiveMin > 0
              ? ` · ${formatMinutesCompact(selectedActiveMin)}`
              : ""}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const prev = addDays(windowStartKey, -7);
                setWindowStartKey(prev);
                setSelectedDayKey(prev);
              }}
              className="w-8 h-8 rounded-full bg-[#F2F2F2] dark:bg-[#262626] text-[#2C241B] dark:text-[#E5E5E5] flex items-center justify-center cursor-pointer"
              aria-label="-7d"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setWindowStartKey(todayKey);
                setSelectedDayKey(todayKey);
              }}
              className="w-8 h-8 rounded-full bg-[#F2F2F2] dark:bg-[#262626] text-[#111111] dark:text-[#FFFFFF] flex items-center justify-center cursor-pointer"
              aria-label="Hoy"
            >
              <Sun className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const next = addDays(windowStartKey, 7);
                setWindowStartKey(next);
                setSelectedDayKey(next);
              }}
              className="w-8 h-8 rounded-full bg-[#F2F2F2] dark:bg-[#262626] text-[#2C241B] dark:text-[#E5E5E5] flex items-center justify-center cursor-pointer"
              aria-label="+7d"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 7-Day High-Contrast Tiles on the Wood Desk */}
        <div className="grid grid-cols-7 gap-1.5">
          {days.map((d) => {
            const list = byDay.get(d.dateKey) || [];
            const activeList = list.filter((t) => !t.completed);
            const mins = activeList.reduce((acc, t) => acc + t.durationMin, 0);
            const isSelected = d.dateKey === selectedDayKey;
            const uniqueAreas: LifeArea[] = Array.from(
              new Set(activeList.map((t) => t.area))
            ).slice(0, 3);
            const loadPct = Math.min(100, Math.round((mins / 300) * 100));

            return (
              <button
                key={d.dateKey}
                type="button"
                onClick={() => setSelectedDayKey(d.dateKey)}
                className={`flex flex-col items-center py-2.5 px-1 rounded-2xl border transition-all cursor-pointer active:scale-95 ${
                  isSelected
                    ? "bg-[#F97316] text-[#FFFFFF] border-[#FFFFFF]/80 ring-2 ring-[#FFFFFF]/75 shadow-[0_10px_22px_-4px_rgba(22,10,2,0.44)]"
                    : d.isToday
                    ? "bg-[#FFFFFF] dark:bg-[#383029] border-[#EAEAEA] dark:border-[#574A3E] text-[#111111] dark:text-[#FFFFFF] shadow-[0_8px_18px_-4px_rgba(22,10,2,0.32)]"
                    : "bg-[#F5F5F5]/95 dark:bg-[#1B1B1B]/95 border-[#EADCC8] dark:border-[#2A2A2A] text-[#3B3024] dark:text-[#D8CBB8] shadow-[0_6px_14px_-4px_rgba(22,10,2,0.26)]"
                }`}
              >
                <span
                  className={`text-[10px] font-mono font-semibold uppercase ${
                    isSelected ? "text-[#FFFFFF]/85" : "text-[#7A7A7A]"
                  }`}
                >
                  {d.weekdayShort.slice(0, 1)}
                </span>
                <span className="mt-1 font-display font-medium text-lg leading-none">
                  {d.dayNumber}
                </span>

                <div className="mt-2 h-1.5 flex items-center gap-0.5">
                  {uniqueAreas.length > 0 ? (
                    uniqueAreas.map((a) => (
                      <span
                        key={a}
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? "bg-[#FFFFFF]" : AREA_META[a].dotClass
                        }`}
                      />
                    ))
                  ) : (
                    <span
                      className={`w-1 h-1 rounded-full ${
                        isSelected ? "bg-white/40" : "bg-[#CBBBA2]"
                      }`}
                    />
                  )}
                </div>

                <div
                  className={`mt-1.5 w-6 h-[2.5px] rounded-full overflow-hidden ${
                    isSelected
                      ? "bg-white/30"
                      : "bg-[#DDD0BC] dark:bg-[#38322B]"
                  }`}
                >
                  <div
                    style={{ width: `${loadPct}%` }}
                    className={`h-full rounded-full ${
                      isSelected ? "bg-white" : "bg-[#111111]"
                    }`}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Day Tasks */}
      <section className="space-y-2.5">
        {selectedDayTasks.length > 0 ? (
          <>
            {selectedDayTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                todayKey={todayKey}
                categories={categories}
                showMoveToToday={selectedDayKey !== todayKey}
                onToggleComplete={onToggleComplete}
                onSelectTask={onSelectTask}
                onMoveToToday={(id) => onScheduleTaskToDate(id, todayKey)}
              />
            ))}
            <button
              type="button"
              onClick={() =>
                onOpenQuickCapture({ scheduledDate: selectedDayKey })
              }
              aria-label="Nueva"
              className="w-full py-3 rounded-2xl bg-[#F5F5F5]/92 hover:bg-[#FFFFFF] dark:bg-[#1B1B1B]/92 border border-[#E7D8C3] dark:border-[#2A2A2A] shadow-[0_6px_16px_-4px_rgba(22,10,2,0.28)] flex items-center justify-center text-[#525252] dark:text-[#E5E5E5] hover:text-[#F97316] cursor-pointer transition-all"
            >
              <Plus className="w-5 h-5" />
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() =>
              onOpenQuickCapture({ scheduledDate: selectedDayKey })
            }
            aria-label="Nueva"
            className="w-full rounded-[24px] bg-[#F5F5F5]/92 hover:bg-[#FFFFFF] dark:bg-[#1B1B1B]/92 border border-[#E7D8C3] dark:border-[#2A2A2A] shadow-[0_8px_20px_-6px_rgba(22,10,2,0.3)] py-10 flex items-center justify-center text-[#525252] dark:text-[#E5E5E5] hover:text-[#F97316] cursor-pointer transition-all"
          >
            <Plus className="w-6 h-6 stroke-[2]" />
          </button>
        )}
      </section>

      {/* Inbox Quick-Assign Strip */}
      {inboxTasks.length > 0 ? (
        <section className="rounded-[24px] bg-[#F5EBDC]/95 dark:bg-[#1B1B1B]/95 border border-[#E6D7C0] dark:border-[#2A2A2A] shadow-[0_10px_24px_-6px_rgba(22,10,2,0.32)] p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 px-1 text-[#84755E]">
            <Inbox className="w-3.5 h-3.5" />
            <span className="text-[11px] font-mono font-semibold">
              {inboxTasks.length}
            </span>
          </div>

          <div className="space-y-1.5">
            {inboxTasks.slice(0, 5).map((task) => {
              const area = AREA_META[task.area];
              return (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#2A2622] border border-[#E8E8E8] dark:border-[#262626]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${area.dotClass}`}
                    />
                    <span className="text-xs font-medium text-[#111111] dark:text-[#F5EDE0] truncate">
                      {task.title}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onScheduleTaskToDate(task.id, selectedDayKey)}
                    aria-label="Asignar"
                    className="w-7 h-7 rounded-lg bg-[#F97316] text-[#FFFFFF] flex items-center justify-center shrink-0 cursor-pointer active:scale-90 transition-transform"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}
