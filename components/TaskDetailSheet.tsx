"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  X,
  Play,
  Trash2,
  Plus,
  Check,
  Clock,
  Repeat,
  Calendar,
  Sun,
  ArrowRight,
  Inbox,
  Timer,
} from "lucide-react";
import {
  AREA_META,
  DURATION_PRESETS,
  LIFE_AREAS,
  LifeArea,
  RecurrenceRule,
  SubTask,
  Task,
} from "../lib/types";
import { addDays, formatMinutesCompact } from "../lib/dates";
import { createId } from "../lib/storage";
import { AreaIcon } from "./AreaIcon";
import { CompactTimePickerPanel } from "./CompactTimePicker";

export interface TaskDetailSheetProps {
  task: Task | null;
  todayKey: string;
  onClose: () => void;
  onUpdate: (taskId: string, patch: Partial<Task>) => void;
  onDelete: (taskId: string) => void;
  onStartFocus: (task: Task) => void;
}

const RECURRENCE_SHORT: Record<RecurrenceRule, string> = {
  none: "1×",
  daily: "1d",
  weekdays: "L-V",
  weekly: "7d",
};

export function TaskDetailSheet({
  task,
  todayKey,
  onClose,
  onUpdate,
  onDelete,
  onStartFocus,
}: TaskDetailSheetProps) {
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [newSubtask, setNewSubtask] = useState("");
  const [timePickerOpen, setTimePickerOpen] = useState(false);
  const dateInputRef = useRef<HTMLInputElement>(null);

  const taskId = task?.id ?? null;
  const taskTitle = task?.title ?? "";
  const taskNotes = task?.notes ?? "";

  useEffect(() => {
    setNewSubtask("");
    setTimePickerOpen(false);
  }, [taskId]);

  useEffect(() => {
    if (!taskId) return;
    setTitle(taskTitle);
    setNotes(taskNotes);
  }, [taskId, taskTitle, taskNotes]);

  if (!task) return null;

  const commitTitle = () => {
    const trimmed = title.trim();
    if (trimmed && trimmed !== task.title) {
      onUpdate(task.id, { title: trimmed });
    } else if (!trimmed) {
      setTitle(task.title);
    }
  };

  const commitNotes = () => {
    if (notes !== task.notes) {
      onUpdate(task.id, { notes });
    }
  };

  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    const text = newSubtask.trim();
    if (!text) return;
    const item: SubTask = {
      id: createId("st"),
      title: text,
      completed: false,
    };
    onUpdate(task.id, { subtasks: [...task.subtasks, item] });
    setNewSubtask("");
  };

  const toggleSubtask = (subId: string) => {
    onUpdate(task.id, {
      subtasks: task.subtasks.map((s) =>
        s.id === subId ? { ...s, completed: !s.completed } : s
      ),
    });
  };

  const removeSubtask = (subId: string) => {
    onUpdate(task.id, {
      subtasks: task.subtasks.filter((s) => s.id !== subId),
    });
  };

  const tomorrowKey = addDays(todayKey, 1);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111111]/35 dark:bg-black/55 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-[#F5F5F5]/95 dark:bg-[#211E1B]/95 backdrop-blur-xl rounded-t-[32px] sm:rounded-[32px] border border-white/80 dark:border-[#3A342E] shadow-float p-5 pb-safe animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-[#D8CBB5] dark:bg-[#3E3831] mx-auto mb-3 sm:hidden" />

        {/* Minimal HUD Top Bar */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="inline-flex items-center gap-2 text-[#111111] dark:text-[#FFFFFF]">
            <span
              className={`w-7 h-7 rounded-xl flex items-center justify-center ${AREA_META[task.area].softBgClass} ${AREA_META[task.area].textClass}`}
            >
              <AreaIcon area={task.area} className="w-4 h-4" />
            </span>
            <span className="font-display text-sm font-medium">
              {AREA_META[task.area].shortLabel}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                onDelete(task.id);
                onClose();
              }}
              className="w-8 h-8 rounded-full hover:bg-[#F2F2F2] dark:hover:bg-[#312C26] text-[#7A7A7A] hover:text-[#B84A2C] flex items-center justify-center cursor-pointer transition-colors"
              aria-label="Eliminar"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full hover:bg-[#F2F2F2] dark:hover:bg-[#312C26] text-[#7A6F5D] flex items-center justify-center cursor-pointer"
              aria-label="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Title & Notes */}
        <textarea
          rows={2}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={commitTitle}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
          className="w-full font-display text-xl font-medium leading-snug text-[#111111] dark:text-[#F5EDE0] bg-transparent outline-none border-b border-[#D8CBB5] dark:border-[#3D3730] focus:border-[#F97316] pb-1.5 resize-none"
        />

        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={commitNotes}
          rows={2}
          placeholder="..."
          className="mt-2.5 w-full text-sm text-[#5C5243] dark:text-[#D5C9B6] placeholder:text-[#A39580] bg-[#FFFFFF] dark:bg-[#1B1B1B] border border-[#E8E8E8] dark:border-[#262626] rounded-2xl p-3 outline-none focus:border-[#F97316] resize-none"
        />

        {/* Subtasks Checklist (zero heading text) */}
        <div className="mt-3 space-y-1.5">
          {task.subtasks.map((st) => (
            <div
              key={st.id}
              className="flex items-center gap-2.5 bg-[#FFFFFF] dark:bg-[#1B1B1B] border border-[#E8E8E8] dark:border-[#262626] rounded-xl px-3 py-2"
            >
              <button
                type="button"
                onClick={() => toggleSubtask(st.id)}
                className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 cursor-pointer ${
                  st.completed
                    ? "bg-[#F97316] border-[#F97316] text-white"
                    : "border-[#B9AA92] dark:border-[#6A6053]"
                }`}
              >
                {st.completed ? <Check className="w-3 h-3 stroke-[2.8]" /> : null}
              </button>
              <span
                className={`flex-1 text-sm ${
                  st.completed
                    ? "line-through text-[#9A8E7A]"
                    : "text-[#111111] dark:text-[#F5EDE0]"
                }`}
              >
                {st.title}
              </span>
              <button
                type="button"
                onClick={() => removeSubtask(st.id)}
                className="text-[#9A8E7A] hover:text-[#B84A2C] p-1 cursor-pointer"
                aria-label="Quitar"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}

          <form onSubmit={handleAddSubtask} className="flex gap-2">
            <input
              type="text"
              value={newSubtask}
              onChange={(e) => setNewSubtask(e.target.value)}
              placeholder="+"
              className="flex-1 text-sm bg-[#FFFFFF] dark:bg-[#1B1B1B] border border-[#E5E5E5] dark:border-[#262626] rounded-xl px-3 py-2 text-[#111111] dark:text-[#F5EDE0] placeholder:text-[#A39580] outline-none focus:border-[#F97316]"
            />
            <button
              type="submit"
              disabled={!newSubtask.trim()}
              aria-label="Añadir paso"
              className="w-10 rounded-xl bg-[#111111] dark:bg-[#FFFFFF] text-[#FFFFFF] dark:text-[#111111] flex items-center justify-center disabled:opacity-35 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* 5-Icon Category Hotbar */}
        <div className="mt-3.5 grid grid-cols-5 gap-1.5">
          {LIFE_AREAS.map((a: LifeArea) => {
            const meta = AREA_META[a];
            const active = task.area === a;
            return (
              <button
                key={a}
                type="button"
                onClick={() => onUpdate(task.id, { area: a })}
                aria-label={meta.label}
                title={meta.label}
                className={`h-10 rounded-xl flex items-center justify-center cursor-pointer transition-all ${
                  active
                    ? "bg-[#111111] text-[#FFFFFF] dark:bg-[#FFFFFF] dark:text-[#111111]"
                    : "bg-[#F2F2F2]/80 dark:bg-[#2C2722] text-[#666666] dark:text-[#A3A3A3]"
                }`}
              >
                <AreaIcon area={a} className="w-4 h-4" />
              </button>
            );
          })}
        </div>

        {/* 4-Slot Date Hotbar: Sun · +1d · Inbox · Date Picker */}
        <div className="mt-2.5 grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => onUpdate(task.id, { scheduledDate: todayKey })}
            aria-label="Hoy"
            className={`h-10 rounded-xl flex items-center justify-center cursor-pointer ${
              task.scheduledDate === todayKey
                ? "bg-[#F97316] text-[#FFFFFF]"
                : "bg-[#F2F2F2]/80 dark:bg-[#2C2722] text-[#666666] dark:text-[#A3A3A3]"
            }`}
          >
            <Sun className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onUpdate(task.id, { scheduledDate: tomorrowKey })}
            aria-label="+1d"
            className={`h-10 rounded-xl text-xs font-mono font-semibold flex items-center justify-center gap-0.5 cursor-pointer ${
              task.scheduledDate === tomorrowKey
                ? "bg-[#F97316] text-[#FFFFFF]"
                : "bg-[#F2F2F2]/80 dark:bg-[#2C2722] text-[#666666] dark:text-[#A3A3A3]"
            }`}
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>1d</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdate(task.id, { scheduledDate: null })}
            aria-label="Bandeja"
            className={`h-10 rounded-xl flex items-center justify-center cursor-pointer ${
              task.scheduledDate === null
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
            className={`h-10 px-2 rounded-xl flex items-center justify-center gap-1 cursor-pointer overflow-hidden ${
              task.scheduledDate &&
              task.scheduledDate !== todayKey &&
              task.scheduledDate !== tomorrowKey
                ? "bg-[#F97316] text-[#FFFFFF]"
                : "bg-[#F2F2F2]/80 dark:bg-[#2C2722] text-[#666666] dark:text-[#A3A3A3]"
            }`}
          >
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <input
              ref={dateInputRef}
              type="date"
              tabIndex={-1}
              value={task.scheduledDate ?? ""}
              onChange={(e) =>
                onUpdate(task.id, { scheduledDate: e.target.value || null })
              }
              className="sr-only"
            />
            {task.scheduledDate &&
            task.scheduledDate !== todayKey &&
            task.scheduledDate !== tomorrowKey ? (
              <span className="text-[10px] font-mono">
                {task.scheduledDate.slice(8, 10)}/{task.scheduledDate.slice(5, 7)}
              </span>
            ) : null}
          </button>
        </div>

        {/* Icon-Only Parameter Grid: Duration, Routine, Time */}
        <div className="mt-3 p-3.5 rounded-2xl bg-[#FFFFFF] dark:bg-[#1B1B1B] border border-[#E8E8E8] dark:border-[#262626] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <Timer className="w-4 h-4 text-[#7A7A7A] shrink-0" />
            <div className="flex flex-wrap items-center justify-end gap-1">
              {DURATION_PRESETS.map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => onUpdate(task.id, { durationMin: min })}
                  className={`h-7 px-2 rounded-lg text-xs font-mono font-medium cursor-pointer ${
                    task.durationMin === min
                      ? "bg-[#111111] text-[#FFFFFF]"
                      : "bg-[#F2F2F2]/70 dark:bg-[#262626] text-[#666666] dark:text-[#A3A3A3]"
                  }`}
                >
                  {formatMinutesCompact(min)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <Repeat className="w-4 h-4 text-[#7A7A7A] shrink-0" />
            <div className="flex items-center gap-1.5">
              {(["none", "daily", "weekdays", "weekly"] as RecurrenceRule[]).map(
                (rule) => (
                  <button
                    key={rule}
                    type="button"
                    onClick={() => onUpdate(task.id, { recurrence: rule })}
                    className={`h-7 px-2.5 rounded-lg text-xs font-mono font-semibold cursor-pointer ${
                      task.recurrence === rule
                        ? "bg-[#F97316] text-[#FFFFFF]"
                        : "bg-[#F2F2F2]/70 dark:bg-[#262626] text-[#666666] dark:text-[#A3A3A3]"
                    }`}
                  >
                    {RECURRENCE_SHORT[rule]}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Clock className="w-4 h-4 text-[#7A7A7A] shrink-0" />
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
                  {task.time ?? "--:--"}
                </button>
                {task.time ? (
                  <button
                    type="button"
                    onClick={() => onUpdate(task.id, { time: null })}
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
                value={task.time}
                onChange={(next) => onUpdate(task.id, { time: next })}
                onClose={() => setTimePickerOpen(false)}
              />
            ) : null}
          </div>
        </div>

        {/* Pure Iconic Play / Done Footer */}
        <div className="mt-4">
          {!task.completed ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onStartFocus(task);
              }}
              aria-label="Play"
              className="w-full h-12 rounded-2xl bg-[#F97316] hover:bg-[#EA580C] text-[#FFFFFF] font-mono font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer active:scale-[0.98] transition-all"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{formatMinutesCompact(task.durationMin)}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              aria-label="Listo"
              className="w-full h-12 rounded-2xl bg-[#111111] dark:bg-[#FFFFFF] text-[#FFFFFF] dark:text-[#111111] flex items-center justify-center cursor-pointer"
            >
              <Check className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
