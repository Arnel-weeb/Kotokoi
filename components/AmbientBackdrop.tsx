"use client";

import React from "react";
import { LifeArea } from "../lib/types";

export interface AmbientBackdropProps {
  activeArea: LifeArea;
  bannerImage?: string | null;
}

/**
 * KOTOKOI minimalist canvas + customizable top hero banner with lowered
 * contrast & exposure filter matching the reference header composition.
 */
export function AmbientBackdrop({
  activeArea: _activeArea,
  bannerImage,
}: AmbientBackdropProps) {
  void _activeArea;
  const resolvedBanner =
    bannerImage === "" ? null : bannerImage || "/default-banner.jpg";

  return (
    <>
      {/* Solid minimalist full-viewport canvas */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 select-none bg-[#FAFAFA] dark:bg-[#111111] transition-colors duration-300"
      />

      {/* Customizable Top Hero Banner (scrolls naturally with header & progress card) */}
      {resolvedBanner ? (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 top-0 z-[1] flex justify-center"
        >
          <div className="relative w-full max-w-xl h-[276px] sm:rounded-b-[30px] rounded-b-[28px] overflow-hidden">
            {/* Dark-mode low-contrast, low-exposure filtered banner */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolvedBanner}
              alt=""
              decoding="async"
              className="hidden dark:block w-full h-full object-cover object-[center_22%]"
              style={{
                filter: "contrast(0.78) brightness(0.42) saturate(0.85)",
              }}
            />
            <div
              className="hidden dark:block absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(17,17,17,0.32) 0%, rgba(17,17,17,0.52) 62%, rgba(17,17,17,0.96) 100%)",
              }}
            />

            {/* Light-mode low-contrast, soft-exposure filtered banner */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolvedBanner}
              alt=""
              decoding="async"
              className="block dark:hidden w-full h-full object-cover object-[center_22%] opacity-30"
              style={{
                filter: "contrast(0.72) brightness(1.08) saturate(0.75)",
              }}
            />
            <div
              className="block dark:hidden absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(250,250,250,0.45) 0%, rgba(250,250,250,0.62) 65%, rgba(250,250,250,0.98) 100%)",
              }}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
