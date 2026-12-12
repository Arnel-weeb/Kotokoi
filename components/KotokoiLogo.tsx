"use client";

import React from "react";

/**
 * KOTOKOI emblem + geometric tracked wordmark matching the light & dark brand mockups.
 */
export function KotokoiLogo({ isDark }: { isDark: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className="w-8 h-8 shrink-0"
      >
        <path
          d="M20 4C11.16 4 4 11.16 4 20c0 6.1 3.42 11.4 8.45 14.08"
          stroke={isDark ? "#FFFFFF" : "#111111"}
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <path
          d="M35.5 16.5C36.1 17.6 36.4 18.8 36.4 20c0 8.84-7.16 16-16 16"
          stroke={isDark ? "#FFFFFF" : "#111111"}
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        {/* Stylized Koi fish silhouette */}
        <path
          d="M11 23.5c0-6.8 5.2-10.8 11.4-10.8 3.2 0 5.6 1.4 6.8 3.6-3.2-.5-6.6 1-9.2 4-2.5 2.9-5.4 4.4-9 3.2Z"
          fill={isDark ? "#FFFFFF" : "#F97316"}
        />
        <path
          d="M11 23.5c1.8 4.4 6.2 7 11.6 6.4 3.6-.4 6.4-2.8 7-6-2.4 2.5-6.2 3.2-10 1.4-3.4-1.6-6.2-2.2-8.6-1.8Z"
          fill={isDark ? "rgba(255,255,255,0.45)" : "rgba(249,115,22,0.35)"}
        />
        <circle
          cx="28.5"
          cy="10"
          r="1.9"
          fill={isDark ? "#FFFFFF" : "#F97316"}
        />
        <circle
          cx="23.5"
          cy="15.8"
          r="1.1"
          fill={isDark ? "#111111" : "#FFFFFF"}
        />
      </svg>

      <span className="font-display text-[17px] font-medium tracking-[0.22em] text-[#111111] dark:text-[#FFFFFF]">
        KOTOKOI
      </span>
    </span>
  );
}
