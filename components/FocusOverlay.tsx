"use client";

import React, { useEffect, useState } from "react";
import {
  ChevronLeft,
  Play,
  Pause,
  RotateCcw,
  Check,
  Plus,
} from "lucide-react";
import { Task } from "../lib/types";
import { BotanicalLeafSprig } from "./BotanicalArt";
import { AreaIcon } from "./AreaIcon";

export interface FocusOverlayProps {
  task: Task | null;
  onClose: () => void;
  onCompleteTask: (taskId: string, focusedMinutes: number) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onLogSession: (task: Task, minutes: number) => void;
}

const PRESET_NUMS = [
  { min: 5, num: "05" },
  { min: 15, num: "15" },
  { min: 25, num: "25" },
  { min: 45, num: "45" },
];

export function FocusOverlay({
  task,
  onClose,
  onCompleteTask,
  onToggleSubtask,
  onLogSession,
}: FocusOverlayProps) {
  const [totalSeconds, setTotalSeconds] = useState(25 * 60);
  const [remainingSeconds, setRemainingSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!task) return;
    const initialMin = Math.min(Math.max(task.durationMin || 25, 5), 60);
    setTotalSeconds(initialMin * 60);
    setRemainingSeconds(initialMin * 60);
    setElapsedSeconds(0);
    setRunning(false);
  }, [task?.id]);

  useEffect(() => {
    if (!task || !running) return;
    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          setRunning(false);
          const minsLogged = Math.max(1, Math.round(totalSeconds / 60));
          onLogSession(task, minsLogged);
          return 0;
        }
        return prev - 1;
      });
      setElapsedSeconds((e) => e + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [task, running, totalSeconds, onLogSession]);

  useEffect(() => {
    if (!task) return;
    const origTitle = document.title;
    if (running) {
      const m = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
      const s = String(remainingSeconds % 60).padStart(2, "0");
      document.title = `${m}:${s} · Kairo`;
    }
    return () => {
      document.title = origTitle;
    };
  }, [task, running, remainingSeconds]);

  if (!task) return null;

  const remMin = Math.floor(remainingSeconds / 60);
  const remSec = remainingSeconds % 60;
  const formattedRemaining = `${String(remMin).padStart(2, "0")}:${String(
    remSec
  ).padStart(2, "0")}`;

  const usedSec = Math.max(0, totalSeconds - remainingSeconds);
  const usedMin = Math.floor(usedSec / 60);
  const usedRemSec = usedSec % 60;
  const formattedUsed = `${usedMin}:${String(usedRemSec).padStart(2, "0")}`;

  const progressPct =
    totalSeconds > 0
      ? Math.min(100, ((totalSeconds - remainingSeconds) / totalSeconds) * 100)
      : 0;

  const selectPreset = (minutes: number) => {
    setRunning(false);
    setTotalSeconds(minutes * 60);
    setRemainingSeconds(minutes * 60);
  };

  const addFiveMinutes = () => {
    setTotalSeconds((t) => t + 5 * 60);
    setRemainingSeconds((r) => r + 5 * 60);
  };

  const handleFinishTask = () => {
    const logged = Math.max(
      1,
      Math.round(elapsedSeconds / 60) || Math.min(task.durationMin, 15)
    );
    onCompleteTask(task.id, logged);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#6E452C]/80 dark:bg-[#14110E]/82 backdrop-blur-xl text-[#FFFFFF] overflow-y-auto animate-fade-in">
      {/* Diffused ambient bokeh glow behind the sharp Focus card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] rounded-full bg-[#F97316]/30 blur-[96px]"
      />
      <svg
        viewBox="0 0 220 140"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 w-56 h-36"
      >
        <path
          d="M0 0H176C142 52 94 102 0 132V0Z"
          className="fill-[#111111] dark:fill-[#28231E]"
        />
      </svg>

      <div className="relative max-w-lg mx-auto px-5 pt-5 pb-safe min-h-screen flex flex-col justify-between">
        {/* Silent Icon Header */}
        <header className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#FFFFFF] hover:bg-white/10 cursor-pointer transition-colors"
            aria-label="Volver"
          >
            <ChevronLeft className="w-6 h-6 stroke-[1.75]" />
          </button>

          <span className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-[#FFFFFF]">
            <AreaIcon area={task.area} className="w-4 h-4" />
          </span>

          <div className="w-10" />
        </header>

        <main className="space-y-6 my-auto">
          {/* Pure Visual Cream Stage Card */}
          <section className="relative overflow-hidden rounded-[34px] bg-[#FFFFFF] dark:bg-[#26221E] text-[#111111] dark:text-[#FFFFFF] px-6 pt-14 pb-12 shadow-float">
            <svg
              viewBox="0 0 120 88"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 w-28 h-20"
            >
              <path d="M0 0H74C74 41 41 74 0 74V0Z" fill="#F97316" />
              <circle cx="80" cy="34" r="16" fill="#111111" />
              <line
                x1="26"
                y1="32"
                x2="102"
                y2="32"
                stroke="#FFFFFF"
                strokeWidth="1.8"
              />
              <line
                x1="64"
                y1="38"
                x2="96"
                y2="38"
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
            </svg>

            <svg
              viewBox="0 0 80 48"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute top-4 right-4 w-16 h-10 opacity-85"
            >
              <ellipse cx="24" cy="18" rx="6" ry="3.5" fill="#111111" />
              <ellipse cx="44" cy="14" rx="5" ry="3" fill="#111111" />
              <ellipse cx="60" cy="22" rx="7" ry="3.8" fill="#111111" />
              <ellipse cx="36" cy="28" rx="5.5" ry="3" fill="#111111" />
              <ellipse cx="14" cy="30" rx="4.5" ry="2.5" fill="#111111" />
            </svg>

            <svg
              viewBox="0 0 140 100"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 right-0 w-32 h-24 opacity-85"
            >
              <path
                d="M140 12C108 26 98 62 56 76C34 83 16 91 0 100H140V12Z"
                fill="#A99872"
              />
            </svg>

            <BotanicalLeafSprig className="w-16 h-18 text-[#111111] dark:text-[#E5DAC5] absolute left-3 bottom-1 opacity-90" />

            <div className="relative z-10 text-center max-w-sm mx-auto">
              <h1 className="font-display font-normal text-2xl leading-snug text-[#111111] dark:text-[#FFFFFF]">
                {task.title}
              </h1>

              <p className="mt-4 font-display font-light text-5xl tracking-tight tabular-nums text-[#111111] dark:text-[#FFFFFF]">
                {formattedRemaining}
              </p>

              <div className="mt-5 px-2">
                <div className="h-[3px] w-full rounded-full bg-[#DFD3BE] dark:bg-[#3D3730] overflow-hidden">
                  <div
                    style={{ width: `${progressPct}%` }}
                    className="h-full rounded-full bg-[#F97316] transition-all duration-700 ease-linear"
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono text-[#7D705D] dark:text-[#B5A894]">
                  <span>{formattedUsed}</span>
                  <span>-{formattedRemaining}</span>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-center gap-5">
                <button
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setRemainingSeconds(totalSeconds);
                  }}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[#111111] dark:text-[#FFFFFF] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  aria-label="Reiniciar"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  aria-label={running ? "Pausar" : "Iniciar"}
                  className="w-14 h-14 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-[#FFFFFF] flex items-center justify-center shadow-md cursor-pointer active:scale-95 transition-all"
                >
                  {running ? (
                    <Pause className="w-6 h-6 fill-current" />
                  ) : (
                    <Play className="w-6 h-6 fill-current ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={addFiveMinutes}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-mono font-semibold text-[#111111] dark:text-[#FFFFFF] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  aria-label="+5m"
                >
                  <Plus className="w-3.5 h-3.5" />5
                </button>
              </div>
            </div>
          </section>

          {/* 4 Pure Numeral Tiles: 05 · 15 · 25 · 45 */}
          <section className="grid grid-cols-4 gap-2.5">
            {PRESET_NUMS.map((item) => {
              const active = totalSeconds === item.min * 60;
              return (
                <button
                  key={item.min}
                  type="button"
                  onClick={() => selectPreset(item.min)}
                  aria-label={`${item.min}m`}
                  className={`relative rounded-[20px] p-1.5 pb-3.5 transition-all cursor-pointer active:scale-95 ${
                    active
                      ? "bg-[#FFFFFF] shadow-md"
                      : "bg-[#FFFFFF]/80 hover:bg-[#FFFFFF]"
                  }`}
                >
                  <div className="rounded-[14px] bg-[#A99872] py-3.5 px-1 text-center">
                    <span className="font-display text-xl font-normal text-[#FFFFFF] block leading-none">
                      {item.num}
                    </span>
                  </div>
                  <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-[#F97316] text-white flex items-center justify-center shadow-xs">
                    {active && running ? (
                      <Pause className="w-2.5 h-2.5 fill-current" />
                    ) : (
                      <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                    )}
                  </span>
                </button>
              );
            })}
          </section>

          {task.subtasks.length > 0 ? (
            <section className="rounded-[24px] bg-[#FFFFFF]/95 dark:bg-[#26221E] text-[#111111] dark:text-[#FFFFFF] p-4 space-y-2">
              {task.subtasks.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onToggleSubtask(task.id, st.id)}
                  className="w-full flex items-center gap-2.5 text-left py-1 cursor-pointer"
                >
                  <span
                    className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                      st.completed
                        ? "bg-[#F97316] border-[#F97316] text-white"
                        : "border-[#B9AA92]"
                    }`}
                  >
                    {st.completed ? (
                      <Check className="w-3 h-3 stroke-[2.8]" />
                    ) : null}
                  </span>
                  <span
                    className={`text-sm ${
                      st.completed ? "line-through opacity-55" : ""
                    }`}
                  >
                    {st.title}
                  </span>
                </button>
              ))}
            </section>
          ) : null}
        </main>

        {/* Pure Checkmark Complete Button */}
        <footer className="pt-5 flex justify-center">
          <button
            type="button"
            onClick={handleFinishTask}
            aria-label="Completar"
            className="w-full h-13 py-3.5 rounded-2xl bg-[#111111] hover:bg-[#2C2B28] text-[#FFFFFF] flex items-center justify-center shadow-md cursor-pointer active:scale-[0.98] transition-all"
          >
            <Check className="w-6 h-6 stroke-[2.6] text-[#F97316]" />
          </button>
        </footer>
      </div>
    </div>
  );
}
