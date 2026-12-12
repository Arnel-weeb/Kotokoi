"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Inbox,
  ArrowUpRight,
  Trash2,
} from "lucide-react";
import {
  CategoryConfig,
  LifeArea,
  Task,
  getCategoryLabel,
  resolveCategories,
} from "../lib/types";
import { formatMinutesCompact } from "../lib/dates";
import { InterpretedVoiceTask, TranscribeApiResponse } from "../lib/voiceTypes";
import { AreaIcon } from "./AreaIcon";
import { NewTaskPayload, QuickCaptureDefaults } from "./QuickCaptureSheet";
import { DualTaskAddBar } from "./DualTaskAddBar";
import { VoicePreviewCard } from "./VoicePreviewCard";

export interface AreasInboxViewProps {
  tasks: Task[];
  todayKey: string;
  categories?: CategoryConfig[];
  onSelectTask: (task: Task) => void;
  onMoveToToday: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onOpenQuickCapture: (defaults?: QuickCaptureDefaults) => void;
  onCreateTasks: (payloads: NewTaskPayload[]) => void;
  onVoiceError: (message: string) => void;
}

/**
 * Dedicated Backlog ("ideas / tareas en pausa"):
 * Holds unscheduled tasks (`scheduledDate === null`) you're still deciding whether to do,
 * with a 1-tap button to promote any item straight into today's active task flow.
 */
export function AreasInboxView({
  tasks,
  todayKey,
  categories,
  onSelectTask,
  onMoveToToday,
  onDeleteTask,
  onOpenQuickCapture,
  onCreateTasks,
  onVoiceError,
}: AreasInboxViewProps) {
  const categoryList = resolveCategories(categories);
  const [selectedScope, setSelectedScope] = useState<"all" | LifeArea>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [voiceDrafts, setVoiceDrafts] = useState<InterpretedVoiceTask[]>([]);

  const { allBacklog, countsByArea, visibleBacklog } = useMemo(() => {
    const backlog: Task[] = [];
    const counts: Record<string, number> = {};

    for (const t of tasks) {
      if (!t.completed && t.scheduledDate === null) {
        backlog.push(t);
        counts[t.area] = (counts[t.area] ?? 0) + 1;
      }
    }

    const q = searchQuery.trim().toLowerCase();
    const list = backlog.filter((t) => {
      if (q) {
        return (
          t.title.toLowerCase().includes(q) ||
          t.notes.toLowerCase().includes(q)
        );
      }
      if (selectedScope === "all") return true;
      return t.area === selectedScope;
    });

    list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return {
      allBacklog: backlog,
      countsByArea: counts,
      visibleBacklog: list,
    };
  }, [tasks, selectedScope, searchQuery]);

  const targetArea: LifeArea =
    selectedScope === "all" ? "casa" : selectedScope;

  return (
    <div className="space-y-4">
      {/* Compact Backlog HUD Header */}
      <section className="flex items-center justify-between gap-2.5 rounded-2xl bg-[#FFFFFF] dark:bg-[#1B1B1B] border border-[#EAEAEA] dark:border-[#2A2A2A] shadow-[0_10px_24px_-6px_rgba(22,10,2,0.34)] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Inbox className="w-4 h-4 text-[#F97316]" />
          <h1 className="font-display text-sm font-semibold tracking-wide text-[#111111] dark:text-[#FFFFFF]">
            Backlog
          </h1>
        </div>
        <span className="text-xs font-mono font-bold text-[#666666] dark:text-[#A3A3A3]">
          {allBacklog.length}
        </span>
      </section>

      {/* Search Pill + Add-to-Backlog (+) Button */}
      <section className="flex items-center gap-2.5">
        <div className="flex-1 flex items-center gap-2.5 rounded-2xl bg-[#FFFFFF] dark:bg-[#1B1B1B] border border-[#EAEAEA] dark:border-[#2A2A2A] shadow-[0_8px_20px_-6px_rgba(22,10,2,0.34)] px-4 py-2.5 focus-within:ring-2 focus-within:ring-[#F97316]">
          <Search className="w-4 h-4 text-[#737373] dark:text-[#A3A3A3] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="..."
            aria-label="Buscar en backlog"
            className="w-full bg-transparent text-sm font-medium text-[#111111] dark:text-[#FFFFFF] placeholder:text-[#8A8A8A] outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() =>
            onOpenQuickCapture({
              scheduledDate: null,
              area: selectedScope === "all" ? "casa" : selectedScope,
            })
          }
          className="w-11 h-11 rounded-2xl bg-[#F97316] hover:bg-[#EA580C] text-[#FFFFFF] flex items-center justify-center shadow-[0_8px_18px_-4px_rgba(22,10,2,0.38)] shrink-0 cursor-pointer active:scale-95 transition-all"
          aria-label="Nueva idea en backlog"
        >
          <Plus className="w-5 h-5" />
        </button>
      </section>

      {/* Horizontally Scrollable Backlog Category Filter */}
      {!searchQuery.trim() ? (
        <nav className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedScope("all")}
            aria-label="Todo el backlog"
            title="Todo"
            className={`h-11 min-w-[54px] px-3 rounded-2xl flex items-center justify-center gap-1 shrink-0 cursor-pointer active:scale-95 transition-all ${
              selectedScope === "all"
                ? "bg-[#111111] dark:bg-[#FFFFFF] text-[#FFFFFF] dark:text-[#111111]"
                : "bg-white dark:bg-[#1B1B1B] border border-[#EAEAEA] dark:border-[#2A2A2A] text-[#111111] dark:text-[#E5E5E5]"
            }`}
          >
            <Inbox className="w-4 h-4" />
            {allBacklog.length > 0 ? (
              <span className="text-[11px] font-mono font-semibold">
                {allBacklog.length}
              </span>
            ) : null}
          </button>

          {categoryList.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedScope(cat.id)}
              aria-label={cat.label}
              title={cat.label}
              className={`h-11 min-w-[54px] px-3 rounded-2xl flex items-center justify-center gap-1.5 shrink-0 cursor-pointer active:scale-95 transition-all ${
                selectedScope === cat.id
                  ? "bg-[#111111] dark:bg-[#FFFFFF] text-[#FFFFFF] dark:text-[#111111]"
                  : "bg-white dark:bg-[#1B1B1B] border border-[#EAEAEA] dark:border-[#2A2A2A] text-[#111111] dark:text-[#E5E5E5]"
              }`}
            >
              <AreaIcon
                area={cat.id}
                categories={categoryList}
                className="w-4 h-4"
              />
              {(countsByArea[cat.id] ?? 0) > 0 ? (
                <span className="text-[11px] font-mono font-semibold">
                  {countsByArea[cat.id]}
                </span>
              ) : null}
            </button>
          ))}
        </nav>
      ) : null}

      {/* Selected Backlog Category Header */}
      {!searchQuery.trim() && selectedScope !== "all" ? (
        <section className="flex items-center gap-3 p-3.5 rounded-2xl bg-white dark:bg-[#1B1B1B] border border-[#EAEAEA] dark:border-[#262626] shadow-xs">
          <span className="w-9 h-9 rounded-xl bg-[#F97316]/12 text-[#F97316] flex items-center justify-center">
            <AreaIcon
              area={selectedScope}
              categories={categoryList}
              className="w-4 h-4"
            />
          </span>
          <h2 className="font-display text-base font-semibold text-[#111111] dark:text-white">
            {getCategoryLabel(selectedScope, categoryList).label}
          </h2>
          <span className="ml-auto px-2.5 py-1 rounded-xl text-xs font-mono font-semibold bg-[#F5F5F5] dark:bg-[#262626] text-[#111111] dark:text-white">
            {countsByArea[selectedScope] ?? 0}
          </span>
        </section>
      ) : null}

      {/* Dual Task Creation Buttons (Notepad+Pencil & Notepad+Mic) straight into Backlog */}
      {!searchQuery.trim() ? (
        <DualTaskAddBar
          todayKey={todayKey}
          defaultArea={targetArea}
          onManualAdd={() =>
            onOpenQuickCapture({
              scheduledDate: null,
              area: targetArea,
            })
          }
          onVoiceResult={(result: TranscribeApiResponse) => {
            if (result.tasks.length > 0) {
              setVoiceDrafts(
                result.tasks.map((d) => ({
                  ...d,
                  scheduledDate:
                    d.scheduledDate === todayKey ? null : d.scheduledDate,
                }))
              );
            } else if (result.text) {
              onOpenQuickCapture({
                scheduledDate: null,
                area: targetArea,
                initialText: result.text,
              });
            }
          }}
          onVoiceError={onVoiceError}
        />
      ) : null}

      {/* Interpreted Voice Preview Card */}
      {!searchQuery.trim() && voiceDrafts.length > 0 ? (
        <VoicePreviewCard
          drafts={voiceDrafts}
          todayKey={todayKey}
          defaultArea={selectedScope === "all" ? "casa" : selectedScope}
          onChangeDrafts={setVoiceDrafts}
          onConfirm={() => {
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
            }
            setVoiceDrafts([]);
          }}
          onCancel={() => setVoiceDrafts([])}
        />
      ) : null}

      {/* Backlog Items List with 1-Tap "Al flujo" Promote Button */}
      <section className="space-y-2.5">
        {visibleBacklog.length > 0 ? (
          visibleBacklog.map((task) => {
            const catMeta = getCategoryLabel(task.area, categoryList);

            return (
              <div
                key={task.id}
                className="group rounded-2xl bg-white dark:bg-[#1B1B1B] border border-dashed border-[#E5E5E5] dark:border-[#2A2A2A] hover:border-solid hover:border-[#F97316]/60 shadow-xs px-3.5 py-3 flex items-center gap-3 transition-all"
              >
                {/* Category Icon Pill */}
                <button
                  type="button"
                  onClick={() => onSelectTask(task)}
                  aria-label={catMeta.shortLabel}
                  className="w-9 h-9 rounded-xl bg-[#F5F5F5] dark:bg-[#262626] text-[#111111] dark:text-white flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95"
                >
                  <AreaIcon
                    area={task.area}
                    categories={categoryList}
                    className="w-4 h-4"
                  />
                </button>

                {/* Title + Compact Metadata (tap to edit/schedule) */}
                <button
                  type="button"
                  onClick={() => onSelectTask(task)}
                  className="flex-1 min-w-0 text-left cursor-pointer"
                >
                  <p className="text-[14px] font-medium leading-snug text-[#111111] dark:text-[#FFFFFF] truncate">
                    {task.title}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] font-mono text-[#737373] dark:text-[#8E8E93]">
                    <span>{catMeta.shortLabel}</span>
                    <span>{formatMinutesCompact(task.durationMin)}</span>
                    {task.time ? (
                      <span className="text-[#F97316] font-semibold">
                        {task.time}
                      </span>
                    ) : null}
                  </div>
                </button>

                {/* 1-Tap Promote into Active Flow + Subtle Discard */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onMoveToToday(task.id)}
                    aria-label="Añadir al flujo de hoy"
                    title="Añadir al flujo"
                    className="h-9 px-3 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-[#FFFFFF] text-xs font-mono font-semibold inline-flex items-center gap-1 shadow-xs cursor-pointer active:scale-95 transition-all"
                  >
                    <span>Hoy</span>
                    <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.4]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    aria-label="Descartar del backlog"
                    title="Descartar"
                    className="w-8 h-9 rounded-xl bg-[#F2F2F2]/80 dark:bg-[#262626] text-[#7A7A7A] hover:text-[#B84A2C] flex items-center justify-center cursor-pointer active:scale-90 transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <button
            type="button"
            onClick={() =>
              onOpenQuickCapture({
                scheduledDate: null,
                area: selectedScope === "all" ? "casa" : selectedScope,
              })
            }
            aria-label="Añadir idea al backlog"
            className="w-full rounded-[24px] bg-[#F5F5F5]/92 hover:bg-[#FFFFFF] dark:bg-[#1B1B1B]/92 border border-dashed border-[#E5E5E5] dark:border-[#2A2A2A] shadow-[0_8px_20px_-6px_rgba(22,10,2,0.3)] py-10 flex items-center justify-center text-[#525252] dark:text-[#E5E5E5] hover:text-[#F97316] cursor-pointer transition-all"
          >
            <Plus className="w-6 h-6 stroke-[1.75]" />
          </button>
        )}
      </section>
    </div>
  );
}
