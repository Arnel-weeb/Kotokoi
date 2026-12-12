"use client";

import React from "react";
import { RotateCcw, X } from "lucide-react";
import { UndoToastState } from "../lib/types";

export interface UndoToastProps {
  toast: UndoToastState | null;
  onDismiss: () => void;
}

export function UndoToast({ toast, onDismiss }: UndoToastProps) {
  if (!toast) return null;

  return (
    <div className="fixed bottom-[88px] left-1/2 -translate-x-1/2 z-50 w-[calc(100%-32px)] max-w-sm pointer-events-none animate-slide-up flex justify-center">
      <div className="pointer-events-auto rounded-2xl bg-[#1E1E1C] dark:bg-[#FCF3E3] text-[#FCF3E3] dark:text-[#1E1E1C] pl-4 pr-2.5 py-2.5 shadow-float flex items-center gap-2.5 max-w-full">
        <p className="text-xs font-mono leading-snug line-clamp-2">
          {toast.message}
        </p>
        <div className="flex items-center gap-1 shrink-0">
          {toast.undoAction ? (
            <button
              type="button"
              onClick={() => {
                toast.undoAction?.();
                onDismiss();
              }}
              aria-label="Deshacer"
              className="w-7 h-7 rounded-full bg-[#D16D3A] hover:bg-[#B85B2C] text-[#FFFDF9] flex items-center justify-center cursor-pointer active:scale-90 transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={onDismiss}
            className="w-6 h-6 rounded-full flex items-center justify-center opacity-65 hover:opacity-100 cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
