"use client";

import React, { memo } from "react";
import {
  Check,
  Play,
  ArrowRight,
  Repeat,
  Clock,
  Layers,
  Sun,
} from "lucide-react";
import { AREA_META, Task } from "../lib/types";
import { formatMinutesCompact } from "../lib/dates";
import { AreaIcon } from "./AreaIcon";

export interface TaskCardProps {
  task: Task;
  todayKey: string;
  hideAreaLabel?: boolean;
  showDateBadge?: boolean;
  showMoveToToday?: boolean;
  showMoveToTomorrow?: boolean;
  onToggleComplete: (taskId: string) => void;
  onStartFocus: (task: Task) => void;
  onSelectTask: (task: Task) => void;
  onMoveToToday?: (taskId: string) => void;
  onMoveToTomorrow?: (taskId: string) => void;
}

export const TaskCard = memo(function TaskCard({
  task,
  hideAreaLabel = false,
  showDateBadge = false,
  showMoveToToday = false,
  showMoveToTomorrow = false,
  onToggleComplete,
  onStartFocus,
  onSelectTask,
  onMoveToToday,
  onMoveToTomorrow,
}: TaskCardProps) {
  const area = AREA_META[task.area];
  const subtasksTotal = task.subtasks.length;
  const subtasksDone = task.subtasks.filter((s) => s.completed).length;

  const shortDayNum =
    showDateBadge && task.scheduledDate
      ? task.scheduledDate.slice(8, 10) + "/" + task.scheduledDate.slice(5, 7)
      : null;

  return (
    <div
      className={`group flex items-center gap-3 rounded-[22px] border transition-all duration-200 px-4 py-3.5 ${
        task.completed
          ? "bg-[#EADCC7]/85 dark:bg-[#241D18]/85 border-[#D6C3A7] dark:border-[#3A2F27] shadow-[0_4px_12px_-3px_rgba(20,9,2,0.26)] opacity-85 scale-[0.99]"
          : "bg-[#FFFDF9] dark:bg-[#2F2822] border-[#F5ECE0] dark:border-[#4A3F35] shadow-[0_12px_28px_-6px_rgba(22,10,2,0.38),0_3px_8px_-2px_rgba(22,10,2,0.22)] hover:-translate-y-[1px] hover:shadow-[0_16px_34px_-6px_rgba(22,10,2,0.44),0_4px_10px_-2px_rgba(22,10,2,0.26)]"
      }`}
    >
      {/* Tactile completion circle */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleComplete(task.id);
        }}
        aria-label={task.title}
        className="w-9 h-9 -ml-1.5 flex items-center justify-center rounded-full shrink-0 cursor-pointer active:scale-90 transition-transform"
      >
        <span
          className={`w-[22px] h-[22px] rounded-full border-2 flex items-center justify-center transition-all ${
            task.completed
              ? "bg-[#D16D3A] border-[#D16D3A] text-[#FFFDF9] animate-check-pop"
              : "border-[#9C8B73] dark:border-[#8C7D69] group-hover:border-[#D16D3A] bg-[#FAF4EA]/60 dark:bg-transparent"
          }`}
        >
          {task.completed ? <Check className="w-3.5 h-3.5 stroke-[2.8]" /> : null}
        </span>
      </button>

      {/* Task Title + crisp high-contrast micro-HUD */}
      <button
        type="button"
        onClick={() => onSelectTask(task)}
        className="flex-1 min-w-0 text-left cursor-pointer"
      >
        <p
          className={`font-display text-[15.5px] leading-snug tracking-[-0.01em] break-words ${
            task.completed
              ? "line-through text-[#6E604D] dark:text-[#8E8170] font-normal"
              : "text-[#171615] dark:text-[#FFFBF4] font-medium"
          }`}
        >
          {task.title}
        </p>

        <div className="mt-1 flex items-center gap-2.5 text-[11.5px] font-mono text-[#6E614F] dark:text-[#BBAFA0]">
          {!hideAreaLabel ? (
            <span className="inline-flex items-center gap-1">
              <span className={`w-2 h-2 rounded-full ${area.dotClass}`} />
              <AreaIcon area={task.area} className="w-3 h-3" />
            </span>
          ) : (
            <span className={`w-2 h-2 rounded-full ${area.dotClass}`} />
          )}

          {task.time ? (
            <span className="inline-flex items-center gap-0.5">
              <Clock className="w-3 h-3 opacity-80" />
              {task.time}
            </span>
          ) : null}

          <span>{formatMinutesCompact(task.durationMin)}</span>

          {subtasksTotal > 0 ? (
            <span className="inline-flex items-center gap-0.5">
              <Layers className="w-3 h-3 opacity-80" />
              {subtasksDone}/{subtasksTotal}
            </span>
          ) : null}

          {task.recurrence !== "none" ? (
            <Repeat className="w-3 h-3 opacity-85" />
          ) : null}

          {shortDayNum ? <span>{shortDayNum}</span> : null}
        </div>
      </button>

      {/* Iconic Quick Actions */}
      {!task.completed ? (
        <div className="flex items-center gap-1.5 shrink-0">
          {showMoveToToday && onMoveToToday ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onMoveToToday(task.id);
              }}
              className="w-8 h-8 rounded-full bg-[#EFE5D4] hover:bg-[#E5D7C0] dark:bg-[#3F362E] dark:hover:bg-[#4D4238] text-[#171615] dark:text-[#FFFBF4] flex items-center justify-center cursor-pointer active:scale-90 transition-all"
              aria-label="Hoy"
            >
              <Sun className="w-3.5 h-3.5" />
            </button>
          ) : null}

          {showMoveToTomorrow && onMoveToTomorrow ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onMoveToTomorrow(task.id);
              }}
              className="w-8 h-8 rounded-full text-[#7A6B57] dark:text-[#C5B7A5] hover:text-[#171615] dark:hover:text-[#FFFBF4] hover:bg-[#F2E8D7] dark:hover:bg-[#3F362E] flex items-center justify-center cursor-pointer active:scale-90 transition-all"
              aria-label="+1d"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : null}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onStartFocus(task);
            }}
            className="w-9 h-9 rounded-full bg-[#D16D3A] hover:bg-[#B85B2C] text-[#FFFDF9] flex items-center justify-center shadow-sm cursor-pointer active:scale-90 transition-all"
            aria-label="Play"
          >
            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
          </button>
        </div>
      ) : null}
    </div>
  );
});
