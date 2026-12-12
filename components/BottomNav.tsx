"use client";

import React from "react";
import { Sun, Inbox, CalendarDays } from "lucide-react";
import { AppTab } from "../lib/types";

export interface BottomNavProps {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  inboxCount: number;
}

export function BottomNav({
  activeTab,
  setActiveTab,
  inboxCount,
}: BottomNavProps) {
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-40px)] max-w-[236px] pointer-events-none pb-[env(safe-area-inset-bottom)]">
      <nav
        aria-label="Navegación"
        className="pointer-events-auto h-[62px] rounded-full bg-[#1E1E1C]/90 dark:bg-[#2B2621]/90 backdrop-blur-lg border border-white/10 px-2.5 flex items-center justify-between shadow-float"
      >
        <button
          type="button"
          onClick={() => setActiveTab("today")}
          aria-label="Hoy"
          className={`w-[50px] h-[50px] rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
            activeTab === "today"
              ? "bg-[#FCF3E3] text-[#1E1E1C]"
              : "text-[#C9BCA8] hover:text-[#FCF3E3]"
          }`}
        >
          <Sun className="w-5 h-5 stroke-[2]" />
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("areas")}
          aria-label="Backlog"
          title="Backlog"
          className={`relative w-[50px] h-[50px] rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
            activeTab === "areas"
              ? "bg-[#FCF3E3] text-[#1E1E1C]"
              : "text-[#C9BCA8] hover:text-[#FCF3E3]"
          }`}
        >
          <Inbox className="w-5 h-5 stroke-[2]" />
          {inboxCount > 0 ? (
            <span className="absolute top-2 right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#D16D3A] text-[#FFFDF9] text-[9px] font-mono font-bold flex items-center justify-center">
              {inboxCount > 9 ? "9+" : inboxCount}
            </span>
          ) : null}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("week")}
          aria-label="Semana"
          className={`w-[50px] h-[50px] rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
            activeTab === "week"
              ? "bg-[#FCF3E3] text-[#1E1E1C]"
              : "text-[#C9BCA8] hover:text-[#FCF3E3]"
          }`}
        >
          <CalendarDays className="w-5 h-5 stroke-[2]" />
        </button>
      </nav>
    </div>
  );
}
