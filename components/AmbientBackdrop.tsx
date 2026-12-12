"use client";

import React from "react";
import { LifeArea } from "../lib/types";

/**
 * Clean minimalist KOTOKOI canvas (crisp white in light mode, deep obsidian in dark mode).
 */
export function AmbientBackdrop({ activeArea: _activeArea }: { activeArea: LifeArea }) {
  void _activeArea;
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 select-none bg-[#FAFAFA] dark:bg-[#111111] transition-colors duration-300"
    />
  );
}
