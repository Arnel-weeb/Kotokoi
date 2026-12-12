"use client";

import React from "react";

/**
 * Official KOTOKOI brand logo switching cleanly between light and dark PNG assets.
 */
export function KotokoiLogo({ isDark }: { isDark: boolean }) {
  return (
    <span className="inline-flex items-center select-none">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={isDark ? "/logo-dark.png" : "/logo-light.png"}
        alt="KOTOKOI"
        className="h-7 w-auto object-contain"
      />
    </span>
  );
}
