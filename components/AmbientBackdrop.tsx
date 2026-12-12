"use client";

import React from "react";
import { LifeArea } from "../lib/types";

const AMBIENT_TINT_BY_AREA: Record<LifeArea, string> = {
  casa: "rgba(255, 222, 185, 0.14)",
  trabajo: "rgba(210, 224, 238, 0.12)",
  estudios: "rgba(235, 230, 198, 0.14)",
  personal: "rgba(195, 228, 200, 0.12)",
  proyectos: "rgba(255, 200, 165, 0.13)",
};

/**
 * Full-viewport photographic room backdrop with subtle depth-of-field blur
 * and atmospheric vignette so foreground cards retain sharp figure-ground contrast.
 */
export function AmbientBackdrop({ activeArea }: { activeArea: LifeArea }) {
  const ambientTint = AMBIENT_TINT_BY_AREA[activeArea];

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none bg-[#1E2326]"
    >
      {/* 1. User background image, gently blurred for depth-of-field focus */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/bg-room.jpg"
        alt=""
        decoding="async"
        className="w-full h-full object-cover object-[42%_center] scale-[1.04] blur-[2.5px] brightness-[0.92] dark:brightness-[0.68] transition-[filter] duration-500"
      />

      {/* 2. Subtle area-reactive light wash */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{
          background: `radial-gradient(ellipse 72% 55% at 50% 28%, ${ambientTint} 0%, transparent 72%)`,
        }}
      />

      {/* 3. Atmospheric readability veil + edge vignette (light & dark themes) */}
      <div
        className="absolute inset-0 dark:hidden"
        style={{
          background:
            "radial-gradient(circle at 50% 44%, rgba(16, 20, 24, 0.14) 0%, rgba(12, 16, 20, 0.44) 100%)",
        }}
      />
      <div
        className="hidden dark:block absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 44%, rgba(10, 13, 16, 0.34) 0%, rgba(6, 9, 12, 0.68) 100%)",
        }}
      />
    </div>
  );
}
