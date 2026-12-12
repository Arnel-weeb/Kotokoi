"use client";

import React from "react";
import { LifeArea } from "../lib/types";

/**
 * Top-right organic charcoal wave inspired directly by the reference mockup.
 */
export function CornerOrganicWave({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 120"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <path
        d="M28 0C52 44 92 86 180 98V0H28Z"
        className="fill-[#1E1E1C] dark:fill-[#2B2621]"
      />
    </svg>
  );
}

/**
 * Minimal botanical leaf sprig matching the reference editorial illustrations.
 */
export function BotanicalLeafSprig({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 88 96"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <path
        d="M52 92C44 68 36 44 18 18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M18 18C12 30 16 40 28 42C32 30 28 21 18 18Z"
        fill="currentColor"
      />
      <path
        d="M35 48C20 46 11 53 10 65C23 68 33 60 35 48Z"
        fill="currentColor"
      />
      <path
        d="M36 45C40 31 50 24 63 26C61 39 50 46 36 45Z"
        fill="currentColor"
      />
      <path
        d="M44 66C50 55 60 50 72 53C68 65 57 70 44 66Z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * Minimal two-line + terracotta dot icon from the top-right header.
 */
export function MinimalMenuDotIcon({ isDark }: { isDark: boolean }) {
  return (
    <svg
      viewBox="0 0 32 20"
      fill="none"
      aria-hidden="true"
      className="w-7 h-5"
    >
      <line
        x1="10"
        y1="6"
        x2="28"
        y2="6"
        stroke={isDark ? "#FCF3E3" : "#FCF3E3"}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <line
        x1="14"
        y1="13"
        x2="24"
        y2="13"
        stroke={isDark ? "#FCF3E3" : "#FCF3E3"}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="8" cy="13" r="3.8" fill="#D16D3A" />
    </svg>
  );
}

/**
 * Handcrafted, immediately recognizable editorial SVG emblems tailored to each
 * of the 5 life categories (Casa, Trabajo, Estudios, Personal, Proyectos).
 */
export function AreaArtTile({
  area,
  size = "md",
}: {
  area: LifeArea;
  size?: "sm" | "md";
}) {
  const dims =
    size === "sm"
      ? "w-11 h-11 rounded-2xl p-1"
      : "w-16 h-16 rounded-2xl p-1.5";

  const frameClass =
    area === "proyectos"
      ? "bg-[#312B26] border border-[#4A4139]"
      : area === "personal"
      ? "bg-[#EAF2E3] dark:bg-[#2A362B] border border-[#D2E2C6] dark:border-[#3D513E]"
      : area === "estudios"
      ? "bg-[#F5EEDB] dark:bg-[#333027] border border-[#E2D4B4] dark:border-[#4B4535]"
      : area === "trabajo"
      ? "bg-[#F2E9DF] dark:bg-[#352C26] border border-[#DFCFC0] dark:border-[#4D4036]"
      : "bg-[#FCEEE2] dark:bg-[#3A2920] border border-[#EED3BE] dark:border-[#593D2F]";

  return (
    <div className={`${dims} ${frameClass} shrink-0 overflow-hidden shadow-xs`}>
      {area === "casa" ? (
        /* CASA: Warm pitched-roof house + glowing window + indoor leaf */
        <svg viewBox="0 0 64 64" className="w-full h-full rounded-xl" fill="none">
          <rect width="64" height="64" rx="10" fill="#FDF4EC" />
          {/* Warm sun halo behind roof */}
          <circle cx="48" cy="16" r="10" fill="#F2C8A8" />
          {/* Chimney */}
          <rect x="42" y="16" width="6" height="12" rx="1.5" fill="#88583B" />
          {/* House body */}
          <path d="M16 31H48V54C48 55.1 47.1 56 46 56H18C16.9 56 16 55.1 16 54V31Z" fill="#E8D7C3" />
          {/* Terracotta roof */}
          <path d="M10 33L32 14L54 33" stroke="#D16D3A" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Arched door */}
          <path d="M27 56V44C27 41.2 29.2 39 32 39C34.8 39 37 41.2 37 44V56H27Z" fill="#D16D3A" />
          {/* Round attic window */}
          <circle cx="32" cy="28" r="3.6" fill="#1E1E1C" />
          {/* Cozy potted leaf beside door */}
          <path d="M15 56C11 51 11 45 15 41C18 45 18 51 15 56Z" fill="#5E7A52" />
        </svg>
      ) : area === "trabajo" ? (
        /* TRABAJO: Structured leather briefcase + brass clasp + progress bars */
        <svg viewBox="0 0 64 64" className="w-full h-full rounded-xl" fill="none">
          <rect width="64" height="64" rx="10" fill="#F6EFE7" />
          {/* Subtle architectural ledger lines */}
          <line x1="0" y1="20" x2="64" y2="20" stroke="#E4D6C6" strokeWidth="1" />
          <line x1="0" y1="44" x2="64" y2="44" stroke="#E4D6C6" strokeWidth="1" />
          {/* Handle */}
          <path d="M25 22V18C25 16.3 26.3 15 28 15H36C37.7 15 39 16.3 39 18V22" stroke="#1E1E1C" strokeWidth="3.2" strokeLinecap="round" />
          {/* Briefcase main body */}
          <rect x="11" y="22" width="42" height="29" rx="6" fill="#2A2420" />
          {/* Top leather flap */}
          <path d="M11 28C11 24.7 13.7 22 17 22H47C50.3 22 53 24.7 53 28V33C53 34.7 51.7 36 50 36H14C12.3 36 11 34.7 11 33V28Z" fill="#88583B" />
          {/* Brass clasp */}
          <rect x="28.5" y="32" width="7" height="7" rx="2" fill="#E6BE8A" />
          {/* Minimal bar chart accent inside corner */}
          <rect x="18" y="44" width="4" height="3" rx="1" fill="#D16D3A" />
          <rect x="24" y="42" width="4" height="5" rx="1" fill="#E6BE8A" />
        </svg>
      ) : area === "estudios" ? (
        /* ESTUDIOS: Open academic notebook + bookmark ribbon + knowledge spark */
        <svg viewBox="0 0 64 64" className="w-full h-full rounded-xl" fill="none">
          <rect width="64" height="64" rx="10" fill="#FBF5E4" />
          {/* Open book cover */}
          <path d="M9 22C9 20.3 10.3 19 12 19H52C53.7 19 55 20.3 55 22V48C55 49.7 53.7 51 52 51H12C10.3 51 9 49.7 9 48V22Z" fill="#3A546C" />
          {/* Left page */}
          <path d="M13 21H29C30.7 21 32 22.3 32 24V48C30 46.8 27.5 46.5 25 46.5H13V21Z" fill="#FFFDF7" />
          {/* Right page */}
          <path d="M51 21H35C33.3 21 32 22.3 32 24V48C34 46.8 36.5 46.5 39 46.5H51V21Z" fill="#F6EEDC" />
          {/* Text lines on pages */}
          <line x1="17" y1="28" x2="27" y2="28" stroke="#A99872" strokeWidth="2" strokeLinecap="round" />
          <line x1="17" y1="34" x2="27" y2="34" stroke="#A99872" strokeWidth="2" strokeLinecap="round" />
          <line x1="17" y1="40" x2="24" y2="40" stroke="#A99872" strokeWidth="2" strokeLinecap="round" />
          <line x1="37" y1="28" x2="47" y2="28" stroke="#A99872" strokeWidth="2" strokeLinecap="round" />
          <line x1="37" y1="34" x2="45" y2="34" stroke="#A99872" strokeWidth="2" strokeLinecap="round" />
          {/* Terracotta bookmark ribbon */}
          <path d="M42 19V32L44.5 29.8L47 32V19H42Z" fill="#D16D3A" />
          {/* Small star spark above book */}
          <path d="M32 7L33.6 11.4L38 13L33.6 14.6L32 19L30.4 14.6L26 13L30.4 11.4L32 7Z" fill="#D16D3A" />
        </svg>
      ) : area === "personal" ? (
        /* PERSONAL: Rising calm sun + sage botanical leaves + wellness heart */
        <svg viewBox="0 0 64 64" className="w-full h-full rounded-xl" fill="none">
          <rect width="64" height="64" rx="10" fill="#F1F6EC" />
          {/* Calm rising sun */}
          <circle cx="32" cy="30" r="14" fill="#E9B882" />
          {/* Soft sage hills */}
          <path d="M0 44C14 36 28 38 42 46C50 50 58 50 64 46V64H0V44Z" fill="#5E7A52" />
          <path d="M18 64C28 48 44 42 64 40V64H18Z" fill="#465E3D" />
          {/* Botanical sprig */}
          <path d="M22 48C21 38 25 28 32 22" stroke="#1E1E1C" strokeWidth="2" strokeLinecap="round" />
          <path d="M32 22C25 24 23 30 27 34C32 32 34 27 32 22Z" fill="#2E4229" />
          <path d="M26 36C33 34 38 38 38 44C32 45 27 42 26 36Z" fill="#7D9B6E" />
          {/* Tiny warm heart accent */}
          <circle cx="48" cy="18" r="4.5" fill="#D16D3A" />
        </svg>
      ) : (
        /* PROYECTOS: Dark blueprint sky + stylized rocket + orbit stars */
        <svg viewBox="0 0 64 64" className="w-full h-full rounded-xl" fill="none">
          <rect width="64" height="64" rx="10" fill="#1E1B19" />
          {/* Blueprint dot grid */}
          <circle cx="12" cy="12" r="1.2" fill="#574D44" />
          <circle cx="52" cy="14" r="1.5" fill="#E6BE8A" />
          <circle cx="14" cy="50" r="1.3" fill="#E6BE8A" />
          <circle cx="50" cy="48" r="1.2" fill="#574D44" />
          {/* Orbit arc */}
          <path d="M12 46C22 38 42 24 54 16" stroke="#3E3630" strokeWidth="1.5" strokeDasharray="3 3" />
          {/* Rocket fins */}
          <path d="M21 38L16 45L25 43Z" fill="#D16D3A" />
          <path d="M31 44L27 52L35 47Z" fill="#D16D3A" />
          {/* Rocket hull */}
          <path d="M46 16C36 17 27 24 22 35L29 42C40 37 47 28 48 18C48 16.9 47.1 16 46 16Z" fill="#FCF3E3" />
          {/* Nose cone */}
          <path d="M46 16C42 16.5 38.5 18 35.5 20.5L43.5 28.5C46 25.5 47.5 22 48 18C48 16.9 47.1 16 46 16Z" fill="#D16D3A" />
          {/* Porthole */}
          <circle cx="34.5" cy="29.5" r="3.6" fill="#1E1B19" stroke="#88583B" strokeWidth="1.8" />
          {/* Exhaust spark */}
          <path d="M21 41L14 50L23 45Z" fill="#F2B86B" />
        </svg>
      )}
    </div>
  );
}
