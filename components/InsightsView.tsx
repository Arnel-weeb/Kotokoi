"use client";

import React, { useMemo, useRef } from "react";
import {
  Download,
  Upload,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  Smartphone,
  Repeat,
  Trash2,
  RotateCcw,
  Check,
  Circle,
  Timer,
} from "lucide-react";
import {
  AREA_META,
  AppSettings,
  FocusSessionRecord,
  LIFE_AREAS,
  RecurrenceRule,
  Task,
  ThemePreference,
} from "../lib/types";
import { formatMinutesCompact } from "../lib/dates";
import { AreaIcon } from "./AreaIcon";

export interface InsightsViewProps {
  tasks: Task[];
  focusHistory: FocusSessionRecord[];
  todayKey: string;
  settings: AppSettings;
  theme: ThemePreference;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  onToggleTheme: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onSelectTask: (task: Task) => void;
  onExportJson: () => void;
  onImportJson: (text: string) => void;
  onClearAllTasks: () => void;
  onLoadStarterDemo: () => void;
}

const RECURRENCE_CODE: Record<RecurrenceRule, string> = {
  none: "1×",
  daily: "1d",
  weekdays: "L-V",
  weekly: "7d",
};

export function InsightsView({
  tasks,
  focusHistory,
  settings,
  theme,
  canInstallPwa,
  onInstallPwa,
  onToggleTheme,
  onUpdateSettings,
  onSelectTask,
  onExportJson,
  onImportJson,
  onClearAllTasks,
  onLoadStarterDemo,
}: InsightsViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(() => {
    const areaStats = LIFE_AREAS.map((areaId) => {
      const all = tasks.filter((t) => t.area === areaId);
      const done = all.filter((t) => t.completed).length;
      return { areaId, total: all.length, done };
    });

    const totalCompleted = tasks.filter((t) => t.completed).length;
    const totalActive = tasks.length - totalCompleted;
    const recurringTasks = tasks.filter(
      (t) => t.recurrence !== "none" && !t.completed
    );
    const totalFocusMinutes = focusHistory.reduce(
      (acc, s) => acc + s.minutes,
      0
    );

    return {
      areaStats,
      totalCompleted,
      totalActive,
      recurringTasks,
      totalFocusMinutes,
    };
  }, [tasks, focusHistory]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onImportJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-5">
      {/* 3 Pure Icon + Number Stat Tiles on the Wood Desk */}
      <section className="grid grid-cols-3 gap-2.5">
        <div className="rounded-[22px] bg-[#FFFDF9] dark:bg-[#2F2822] p-1.5 border border-[#F2E7D6] dark:border-[#4A3F35] shadow-[0_10px_24px_-6px_rgba(22,10,2,0.34)]">
          <div className="rounded-[16px] bg-[#F3E9D8] dark:bg-[#241E19] py-3.5 px-2 flex flex-col items-center justify-center gap-1.5">
            <Check className="w-4 h-4 text-[#D16D3A] stroke-[2.5]" />
            <span className="font-display text-2xl font-medium text-[#171615] dark:text-[#FFFBF4] leading-none">
              {stats.totalCompleted}
            </span>
          </div>
        </div>

        <div className="rounded-[22px] bg-[#FFFDF9] dark:bg-[#2F2822] p-1.5 border border-[#F2E7D6] dark:border-[#4A3F35] shadow-[0_10px_24px_-6px_rgba(22,10,2,0.34)]">
          <div className="rounded-[16px] bg-[#F3E9D8] dark:bg-[#241E19] py-3.5 px-2 flex flex-col items-center justify-center gap-1.5">
            <Circle className="w-4 h-4 text-[#7A6B57] stroke-[2.2]" />
            <span className="font-display text-2xl font-medium text-[#171615] dark:text-[#FFFBF4] leading-none">
              {stats.totalActive}
            </span>
          </div>
        </div>

        <div className="rounded-[22px] bg-[#FFFDF9] dark:bg-[#2F2822] p-1.5 border border-[#F2E7D6] dark:border-[#4A3F35] shadow-[0_10px_24px_-6px_rgba(22,10,2,0.34)]">
          <div className="rounded-[16px] bg-[#F6E4D8] dark:bg-[#3A251C] py-3.5 px-2 flex flex-col items-center justify-center gap-1.5">
            <Timer className="w-4 h-4 text-[#B85728] dark:text-[#EB9E73]" />
            <span className="font-display text-2xl font-medium text-[#B85728] dark:text-[#EB9E73] leading-none">
              {formatMinutesCompact(stats.totalFocusMinutes)}
            </span>
          </div>
        </div>
      </section>

      {/* 5 Visual Category Meters */}
      <section className="rounded-[26px] bg-[#FFFDF9] dark:bg-[#2F2822] border border-[#F2E7D6] dark:border-[#4A3F35] shadow-[0_12px_28px_-6px_rgba(22,10,2,0.36)] p-5 space-y-3.5">
        {stats.areaStats.map(({ areaId, total, done }) => {
          const meta = AREA_META[areaId];
          const pct = total > 0 ? Math.round((done / total) * 100) : 0;
          return (
            <div key={areaId} className="flex items-center gap-3">
              <span
                title={meta.label}
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${meta.softBgClass} ${meta.textClass}`}
              >
                <AreaIcon area={areaId} className="w-4 h-4" />
              </span>

              <div className="flex-1 h-[6px] rounded-full bg-[#EFE5D4] dark:bg-[#332E28] overflow-hidden">
                <div
                  style={{ width: `${done > 0 ? Math.max(pct, 6) : 0}%` }}
                  className={`h-full rounded-full ${meta.barClass} transition-all duration-500`}
                />
              </div>

              <span className="w-10 text-right font-mono text-xs text-[#847764] dark:text-[#A39683] shrink-0">
                {done}/{total}
              </span>
            </div>
          );
        })}
      </section>

      {/* Recurring Routines */}
      {stats.recurringTasks.length > 0 ? (
        <section className="rounded-[26px] bg-[#FFFDF9] dark:bg-[#2F2822] border border-[#F2E7D6] dark:border-[#4A3F35] shadow-[0_12px_28px_-6px_rgba(22,10,2,0.36)] p-4 space-y-2">
          <div className="flex items-center gap-1.5 px-1 text-[#8C7D67]">
            <Repeat className="w-4 h-4 text-[#D16D3A]" />
            <span className="text-xs font-mono font-semibold">
              {stats.recurringTasks.length}
            </span>
          </div>

          <div className="space-y-1.5">
            {stats.recurringTasks.map((t) => {
              const area = AREA_META[t.area];
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTask(t)}
                  className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#FAF3E6] dark:bg-[#2A2622] hover:bg-[#EFE5D4] dark:hover:bg-[#322D28] text-left cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${area.dotClass}`}
                    />
                    <span className="text-xs font-medium text-[#1E1E1C] dark:text-[#F5EDE0] truncate">
                      {t.title}
                    </span>
                  </div>
                  <span className="shrink-0 text-[11px] font-mono text-[#847764]">
                    {RECURRENCE_CODE[t.recurrence]}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Videogame Icon Control Grid */}
      <section className="rounded-[26px] bg-[#FFFDF9] dark:bg-[#2F2822] border border-[#F2E7D6] dark:border-[#4A3F35] shadow-[0_12px_28px_-6px_rgba(22,10,2,0.36)] p-4">
        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Tema"
            title="Tema"
            className="h-12 rounded-2xl bg-[#EFE5D4]/85 dark:bg-[#2E2923] text-[#1E1E1C] dark:text-[#FCF3E3] flex items-center justify-center cursor-pointer active:scale-95 transition-all"
          >
            {theme === "dark" ? (
              <Moon className="w-5 h-5 text-[#D16D3A]" />
            ) : (
              <Sun className="w-5 h-5 text-[#D16D3A]" />
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ soundEnabled: !settings.soundEnabled })
            }
            aria-label="Sonido"
            title="Sonido"
            className={`h-12 rounded-2xl flex items-center justify-center cursor-pointer active:scale-95 transition-all ${
              settings.soundEnabled
                ? "bg-[#D16D3A]/15 text-[#B85728] dark:text-[#E79A6F]"
                : "bg-[#EFE5D4]/85 dark:bg-[#2E2923] text-[#847764]"
            }`}
          >
            {settings.soundEnabled ? (
              <Volume2 className="w-5 h-5" />
            ) : (
              <VolumeX className="w-5 h-5" />
            )}
          </button>

          <button
            type="button"
            onClick={onExportJson}
            aria-label="Exportar JSON"
            title="Export JSON"
            className="h-12 rounded-2xl bg-[#EFE5D4]/85 dark:bg-[#2E2923] text-[#1E1E1C] dark:text-[#FCF3E3] flex items-center justify-center cursor-pointer active:scale-95 transition-all"
          >
            <Download className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Importar JSON"
            title="Import JSON"
            className="h-12 rounded-2xl bg-[#EFE5D4]/85 dark:bg-[#2E2923] text-[#1E1E1C] dark:text-[#FCF3E3] flex items-center justify-center cursor-pointer active:scale-95 transition-all"
          >
            <Upload className="w-5 h-5" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={onLoadStarterDemo}
            aria-label="Restaurar ejemplo"
            title="Demo"
            className="h-12 rounded-2xl bg-[#EFE5D4]/85 dark:bg-[#2E2923] text-[#6B5F4E] dark:text-[#C5B8A4] flex items-center justify-center cursor-pointer active:scale-95 transition-all"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onClearAllTasks}
            aria-label="Limpiar todo"
            title="Reset"
            className="h-12 rounded-2xl bg-[#F6E4DC] dark:bg-[#3A251F] text-[#A94628] dark:text-[#EA9B82] flex items-center justify-center cursor-pointer active:scale-95 transition-all"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>

        {canInstallPwa ? (
          <button
            type="button"
            onClick={onInstallPwa}
            aria-label="Instalar PWA"
            className="mt-2.5 w-full h-11 rounded-2xl bg-[#D16D3A] text-[#FFFDF9] flex items-center justify-center cursor-pointer active:scale-98 transition-all"
          >
            <Smartphone className="w-5 h-5" />
          </button>
        ) : null}
      </section>
    </div>
  );
}
