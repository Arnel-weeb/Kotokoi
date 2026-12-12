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
      className={`group flex items-center gap-3.5 rounded-2xl border transition-all duration-200 px-4 py-3.5 ${
        task.completed
          ? "bg-white/75 dark:bg-[#1B1B1B]/75 border-[#F0F0F0] dark:border-[#262626] opacity-70"
          : "bg-white dark:bg-[#1B1B1B] border-[#F0F0F0] dark:border-[#262626] shadow-[0_6px_22px_-4px_rgba(0,0,0,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_8px_22px_-4px_rgba(0,0,0,0.5)] hover:border-[#F97316]/35"
      }`}
    >
      {/* Left: Clean stroke category icon */}
      {!hideAreaLabel ? (
        <button
          type="button"
          onClick={() => onSelectTask(task)}
          aria-label={area.shortLabel}
          className="text-[#111111] dark:text-white shrink-0 cursor-pointer"
        >
          <AreaIcon area={task.area} className="w-5 h-5 stroke-[1.8]" />
        </button>
      ) : null}

      {/* Task Title + subtle KOTOKOI metadata */}
      <button
        type="button"
        onClick={() => onSelectTask(task)}
        className="flex-1 min-w-0 text-left cursor-pointer"
      >
        <p
          className={`text-[15px] leading-snug break-words ${
            task.completed
              ? "line-through text-[#7A7A7A] dark:text-[#8E8E93] font-normal"
              : "text-[#111111] dark:text-white font-semibold"
          }`}
        >
          {task.title}
        </p>

        <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-[#7A7A7A] dark:text-[#8E8E93]">
          {shortDayNum ? <span>{shortDayNum}</span> : null}

          {task.time ? (
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3 opacity-80" />
              {task.time}
            </span>
          ) : null}

          <span>{formatMinutesCompact(task.durationMin)}</span>

          {subtasksTotal > 0 ? (
            <span className="inline-flex items-center gap-0.5 text-[#F97316] font-medium">
              <Layers className="w-3 h-3" />
              {subtasksDone}/{subtasksTotal}
            </span>
          ) : null}

          {task.recurrence !== "none" ? (
            <Repeat className="w-3 h-3 opacity-85" />
          ) : null}
        </div>
      </button>

      {/* Right: Optional quick actions + Signature Koi Orange Check Ring */}
      <div className="flex items-center gap-2 shrink-0">
        {!task.completed && showMoveToToday && onMoveToToday ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onMoveToToday(task.id);
            }}
            className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#EAEAEA] dark:bg-[#262626] text-[#111111] dark:text-white flex items-center justify-center cursor-pointer active:scale-90 transition-all"
            aria-label="Hoy"
          >
            <Sun className="w-3.5 h-3.5" />
          </button>
        ) : null}

        {!task.completed && showMoveToTomorrow && onMoveToTomorrow ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onMoveToTomorrow(task.id);
            }}
            className="w-8 h-8 rounded-full text-[#7A7A7A] hover:text-[#111111] dark:hover:text-white hover:bg-[#F5F5F5] dark:hover:bg-[#262626] flex items-center justify-center cursor-pointer active:scale-90 transition-all"
            aria-label="+1d"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : null}

        {!task.completed ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onStartFocus(task);
            }}
            className="w-8 h-8 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white flex items-center justify-center shadow-xs cursor-pointer active:scale-90 transition-all"
            aria-label="Play"
          >
            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
          </button>
        ) : null}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleComplete(task.id);
          }}
          aria-label={task.title}
          className={`w-8 h-8 rounded-full border-[2.5px] flex items-center justify-center cursor-pointer active:scale-90 transition-all ${
            task.completed
              ? "bg-[#F97316] border-[#F97316] text-white"
              : "border-[#F97316] hover:bg-[#F97316]/12 bg-transparent"
          }`}
        >
          {task.completed ? <Check className="w-4 h-4 stroke-[2.8]" /> : null}
        </button>
      </div>
    </div>
  );
});
