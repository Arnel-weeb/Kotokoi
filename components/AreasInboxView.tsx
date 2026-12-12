"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Inbox,
  ArrowUpRight,
  Trash2,
} from "lucide-react";
import { AREA_META, LIFE_AREAS, LifeArea, Task } from "../lib/types";
import { formatMinutesCompact } from "../lib/dates";
import { InterpretedVoiceTask, TranscribeApiResponse } from "../lib/voiceTypes";
import { AreaArtTile } from "./BotanicalArt";
import { CATEGORY_THEME } from "./CategoryTheme";
import { AreaIcon } from "./AreaIcon";
import { NewTaskPayload, QuickCaptureDefaults } from "./QuickCaptureSheet";
import { DualTaskAddBar } from "./DualTaskAddBar";
import { VoicePreviewCard } from "./VoicePreviewCard";

export interface AreasInboxViewProps {
  tasks: Task[];
  todayKey: string;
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
  onSelectTask,
  onMoveToToday,
  onDeleteTask,
  onOpenQuickCapture,
  onCreateTasks,
  onVoiceError,
}: AreasInboxViewProps) {
  const [selectedScope, setSelectedScope] = useState<"all" | LifeArea>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [voiceDrafts, setVoiceDrafts] = useState<InterpretedVoiceTask[]>([]);

  const { allBacklog, countsByArea, visibleBacklog } = useMemo(() => {
    const backlog: Task[] = [];
    const counts: Record<LifeArea, number> = {
      casa: 0,
      trabajo: 0,
      estudios: 0,
      personal: 0,
      proyectos: 0,
    };

    for (const t of tasks) {
      if (!t.completed && t.scheduledDate === null) {
        backlog.push(t);
        counts[t.area] += 1;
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
      <section className="flex items-center justify-between gap-2.5 rounded-2xl bg-[#FFFDF9] dark:bg-[#2F2822] border border-[#F3E9DA] dark:border-[#4A3F35] shadow-[0_10px_24px_-6px_rgba(22,10,2,0.34)] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Inbox className="w-4 h-4 text-[#D16D3A]" />
          <h1 className="font-display text-sm font-semibold tracking-wide text-[#171615] dark:text-[#FFFBF4]">
            Backlog
          </h1>
        </div>
        <span className="text-xs font-mono font-bold text-[#6B5D4B] dark:text-[#C5B8A5]">
          {allBacklog.length}
        </span>
      </section>

      {/* Search Pill + Add-to-Backlog (+) Button */}
      <section className="flex items-center gap-2.5">
        <div className="flex-1 flex items-center gap-2.5 rounded-2xl bg-[#FFFDF9] dark:bg-[#2F2822] border border-[#F2E7D6] dark:border-[#4A3F35] shadow-[0_8px_20px_-6px_rgba(22,10,2,0.34)] px-4 py-2.5 focus-within:ring-2 focus-within:ring-[#D16D3A]">
          <Search className="w-4 h-4 text-[#7A6B57] dark:text-[#C5B8A5] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="..."
            aria-label="Buscar en backlog"
            className="w-full bg-transparent text-sm font-medium text-[#171615] dark:text-[#FFFBF4] placeholder:text-[#9A8B76] outline-none"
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
          className="w-11 h-11 rounded-2xl bg-[#D16D3A] hover:bg-[#B85B2C] text-[#FFFDF9] flex items-center justify-center shadow-[0_8px_18px_-4px_rgba(22,10,2,0.38)] shrink-0 cursor-pointer active:scale-95 transition-all"
          aria-label="Nueva idea en backlog"
        >
          <Plus className="w-5 h-5" />
        </button>
      </section>

      {/* 6-Slot Backlog Category Filter Hotbar */}
      {!searchQuery.trim() ? (
        <nav className="grid grid-cols-6 gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedScope("all")}
            aria-label="Todo el backlog"
            title="Todo"
            className={`h-11 rounded-2xl flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all ${
              selectedScope === "all"
                ? "bg-[#191715] dark:bg-[#FFFDF9] text-[#FFFDF9] dark:text-[#191715] ring-2 ring-[#FFFDF9]/85 shadow-[0_8px_18px_-4px_rgba(20,9,2,0.45)]"
                : "bg-[#FAF2E4]/95 dark:bg-[#2F2822]/95 border border-[#EFE3D0] dark:border-[#463C32] text-[#2C241B] dark:text-[#E5D8C6] shadow-[0_6px_14px_-4px_rgba(20,9,2,0.28)]"
            }`}
          >
            <Inbox className="w-4 h-4" />
            {allBacklog.length > 0 ? (
              <span className="text-[11px] font-mono font-semibold">
                {allBacklog.length}
              </span>
            ) : null}
          </button>

          {LIFE_AREAS.map((areaId) => (
            <button
              key={areaId}
              type="button"
              onClick={() => setSelectedScope(areaId)}
              aria-label={AREA_META[areaId].label}
              title={AREA_META[areaId].label}
              className={`h-11 rounded-2xl flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all ${
                selectedScope === areaId
                  ? "bg-[#191715] dark:bg-[#FFFDF9] text-[#FFFDF9] dark:text-[#191715] ring-2 ring-[#FFFDF9]/85 shadow-[0_8px_18px_-4px_rgba(20,9,2,0.45)]"
                  : "bg-[#FAF2E4]/95 dark:bg-[#2F2822]/95 border border-[#EFE3D0] dark:border-[#463C32] text-[#2C241B] dark:text-[#E5D8C6] shadow-[0_6px_14px_-4px_rgba(20,9,2,0.28)]"
              }`}
            >
              <AreaIcon area={areaId} className="w-4 h-4" />
              {countsByArea[areaId] > 0 ? (
                <span className="text-[11px] font-mono font-semibold">
                  {countsByArea[areaId]}
                </span>
              ) : null}
            </button>
          ))}
        </nav>
      ) : null}

      {/* Unique Category-Themed Header when filtering Backlog by Category */}
      {!searchQuery.trim() && selectedScope !== "all" ? (
        <section
          style={CATEGORY_THEME[selectedScope].cardStyle}
          className={`flex items-center gap-3.5 p-3 ${CATEGORY_THEME[selectedScope].cardClass}`}
        >
          <AreaArtTile area={selectedScope} size="sm" />
          <h2
            className={`font-display text-lg font-medium ${CATEGORY_THEME[selectedScope].titleClass}`}
          >
            {AREA_META[selectedScope].shortLabel}
          </h2>
          <span
            className={`ml-auto px-2.5 py-1 rounded-xl text-xs font-mono font-semibold ${CATEGORY_THEME[selectedScope].chevronClass}`}
          >
            {countsByArea[selectedScope]}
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
            const areaMeta = AREA_META[task.area];
            const theme = CATEGORY_THEME[task.area];

            return (
              <div
                key={task.id}
                className="group rounded-2xl bg-[#FFFDF9] dark:bg-[#2F2822] border border-dashed border-[#DFD2BC] dark:border-[#4A3F35] hover:border-solid hover:border-[#D16D3A]/60 shadow-[0_8px_20px_-6px_rgba(22,10,2,0.3)] px-3.5 py-3 flex items-center gap-3 transition-all"
              >
                {/* Category Icon Pill */}
                <button
                  type="button"
                  onClick={() => onSelectTask(task)}
                  aria-label={areaMeta.shortLabel}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95 ${theme.chevronClass}`}
                >
                  <AreaIcon area={task.area} className="w-4 h-4" />
                </button>

                {/* Title + Compact Metadata (tap to edit/schedule) */}
                <button
                  type="button"
                  onClick={() => onSelectTask(task)}
                  className="flex-1 min-w-0 text-left cursor-pointer"
                >
                  <p className="text-[14px] font-medium leading-snug text-[#171615] dark:text-[#FFFBF4] truncate">
                    {task.title}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] font-mono text-[#7A6B57] dark:text-[#B8AA96]">
                    <span className="inline-flex items-center gap-1">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${areaMeta.dotClass}`}
                      />
                      {areaMeta.shortLabel}
                    </span>
                    <span>{formatMinutesCompact(task.durationMin)}</span>
                    {task.time ? (
                      <span className="text-[#D16D3A] font-semibold">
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
                    className="h-9 px-3 rounded-xl bg-[#D16D3A] hover:bg-[#B85B2C] text-[#FFFDF9] text-xs font-mono font-semibold inline-flex items-center gap-1 shadow-xs cursor-pointer active:scale-95 transition-all"
                  >
                    <span>Hoy</span>
                    <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.4]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    aria-label="Descartar del backlog"
                    title="Descartar"
                    className="w-8 h-9 rounded-xl bg-[#F3E9D8]/80 dark:bg-[#3A322B] text-[#8C7D67] hover:text-[#B84A2C] flex items-center justify-center cursor-pointer active:scale-90 transition-all"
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
            className="w-full rounded-[24px] bg-[#FAF2E4]/92 hover:bg-[#FFFDF9] dark:bg-[#2B241E]/92 border border-dashed border-[#DFD2BC] dark:border-[#463C32] shadow-[0_8px_20px_-6px_rgba(22,10,2,0.3)] py-10 flex items-center justify-center text-[#5C4E3C] dark:text-[#E5D8C6] hover:text-[#D16D3A] cursor-pointer transition-all"
          >
            <Plus className="w-6 h-6 stroke-[1.75]" />
          </button>
        )}
      </section>
    </div>
  );
}
