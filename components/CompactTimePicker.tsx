"use client";

import React, { useEffect, useRef } from "react";
import { Check, X } from "lucide-react";

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES_STEP_15 = ["00", "15", "30", "45"] as const;

const ITEM_HEIGHT = 36; // 3 visible rows => 108px compact vertical wheel

export interface CompactTimePickerPanelProps {
  value: string | null;
  onChange: (next: string | null) => void;
  onClose: () => void;
}

function parseHourMinute(value: string | null): {
  hour: string;
  minute: string;
  hasValue: boolean;
} {
  if (!value || !/^\d{2}:\d{2}$/.test(value)) {
    return { hour: "09", minute: "00", hasValue: false };
  }
  const [h, m] = value.split(":");
  const hNum = Math.max(0, Math.min(23, Number.parseInt(h, 10) || 0));
  const mNum = Number.parseInt(m, 10) || 0;
  const snapped = Math.round(mNum / 15) * 15;
  const snappedStr = String(snapped >= 60 ? 45 : snapped).padStart(2, "0");
  return {
    hour: String(hNum).padStart(2, "0"),
    minute: snappedStr,
    hasValue: true,
  };
}

interface VerticalWheelColumnProps {
  items: readonly string[];
  selected: string;
  ariaLabel: string;
  prefix?: string;
  onSelect: (val: string) => void;
}

function VerticalWheelColumn({
  items,
  selected,
  ariaLabel,
  prefix = "",
  onSelect,
}: VerticalWheelColumnProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startY: number;
    startScrollTop: number;
    moved: boolean;
  }>({ active: false, startY: 0, startScrollTop: 0, moved: false });
  const skipSyncRef = useRef(false);

  const selectedIndex = Math.max(0, items.indexOf(selected));

  // Keep scroll position aligned when mounted or updated externally
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (skipSyncRef.current) {
      skipSyncRef.current = false;
      return;
    }
    const targetTop = selectedIndex * ITEM_HEIGHT;
    if (Math.abs(el.scrollTop - targetTop) > 2) {
      el.scrollTop = targetTop;
    }
  }, [selectedIndex]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const rawIdx = Math.round(el.scrollTop / ITEM_HEIGHT);
    const clampedIdx = Math.max(0, Math.min(items.length - 1, rawIdx));
    const nextVal = items[clampedIdx];
    if (nextVal !== selected) {
      skipSyncRef.current = true;
      onSelect(nextVal);
    }
  };

  const handleItemClick = (idx: number) => {
    if (dragStateRef.current.moved) return;
    const el = scrollRef.current;
    if (el) {
      el.scrollTo({ top: idx * ITEM_HEIGHT, behavior: "smooth" });
    }
    const nextVal = items[idx];
    if (nextVal !== selected) {
      skipSyncRef.current = true;
      onSelect(nextVal);
    }
  };

  // Mouse drag-to-slide support on desktop (touch uses native momentum scroll)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = scrollRef.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      startY: e.clientY,
      startScrollTop: el.scrollTop,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const el = scrollRef.current;
    if (!el) return;
    const dy = e.clientY - dragStateRef.current.startY;
    if (Math.abs(dy) > 4) {
      dragStateRef.current.moved = true;
    }
    el.scrollTop = dragStateRef.current.startScrollTop - dy;
  };

  const handlePointerUp = () => {
    if (!dragStateRef.current.active) return;
    const el = scrollRef.current;
    dragStateRef.current.active = false;
    if (el && dragStateRef.current.moved) {
      const snappedIdx = Math.max(
        0,
        Math.min(items.length - 1, Math.round(el.scrollTop / ITEM_HEIGHT))
      );
      el.scrollTo({ top: snappedIdx * ITEM_HEIGHT, behavior: "smooth" });
    }
    window.setTimeout(() => {
      dragStateRef.current.moved = false;
    }, 0);
  };

  return (
    <div
      ref={scrollRef}
      role="listbox"
      aria-label={ariaLabel}
      onScroll={handleScroll}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
      style={{ height: ITEM_HEIGHT * 3 }}
      className="relative z-10 w-16 overflow-y-auto snap-y snap-mandatory no-scrollbar select-none cursor-grab active:cursor-grabbing"
    >
      {/* Top spacer so item 0 centers */}
      <div style={{ height: ITEM_HEIGHT }} aria-hidden="true" />

      {items.map((item, idx) => {
        const isSelected = idx === selectedIndex;
        return (
          <button
            key={item}
            type="button"
            role="option"
            aria-selected={isSelected}
            onClick={() => handleItemClick(idx)}
            style={{ height: ITEM_HEIGHT }}
            className={`w-full snap-center flex items-center justify-center font-mono tabular-nums transition-all cursor-pointer ${
              isSelected
                ? "text-base font-bold text-[#171615] dark:text-[#FFFBF4] scale-105"
                : "text-xs font-medium text-[#7A6B57]/55 dark:text-[#B8AA96]/45 hover:text-[#4A3E31] dark:hover:text-[#E5D8C5]"
            }`}
          >
            {prefix}
            {item}
          </button>
        );
      })}

      {/* Bottom spacer so last item centers */}
      <div style={{ height: ITEM_HEIGHT }} aria-hidden="true" />
    </div>
  );
}

/**
 * Compact vertical slide (wheel/drum) time picker with 24h & 15-minute intervals.
 * Works smoothly via touch swipe, mouse wheel, mouse drag, or clicking adjacent items.
 */
export function CompactTimePickerPanel({
  value,
  onChange,
  onClose,
}: CompactTimePickerPanelProps) {
  const { hour: selectedHour, minute: selectedMinute, hasValue } =
    parseHourMinute(value);

  const pickHour = (h: string) => {
    onChange(`${h}:${selectedMinute}`);
  };

  const pickMinute = (m: string) => {
    onChange(`${selectedHour}:${m}`);
  };

  const handleConfirm = () => {
    if (!hasValue) {
      onChange(`${selectedHour}:${selectedMinute}`);
    }
    onClose();
  };

  return (
    <div className="rounded-2xl bg-[#FFFDF9] dark:bg-[#2F2822] border border-[#E5D8C3] dark:border-[#4A3F35] p-2.5 space-y-2 shadow-soft animate-fade-in">
      {/* Compact Header: live HH:mm + clear + confirm */}
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="font-mono text-sm font-bold text-[#D16D3A] tabular-nums">
          {hasValue ? `${selectedHour}:${selectedMinute}` : `${selectedHour}:${selectedMinute}`}
        </span>

        <div className="flex items-center gap-1">
          {hasValue ? (
            <button
              type="button"
              onClick={() => {
                onChange(null);
                onClose();
              }}
              aria-label="Quitar hora"
              className="w-7 h-7 rounded-lg bg-[#EFE5D4]/80 dark:bg-[#3F362E] text-[#7A6B57] hover:text-[#B84A2C] flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={handleConfirm}
            aria-label="Listo"
            className="h-7 px-2.5 rounded-lg bg-[#D16D3A] text-[#FFFDF9] flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
          >
            <Check className="w-3.5 h-3.5 stroke-[2.6]" />
          </button>
        </div>
      </div>

      {/* Compact Dual Vertical Slide Wheel (Hours : 15-Min Steps) */}
      <div className="relative rounded-xl bg-[#FAF3E6] dark:bg-[#241E19] border border-[#EDE2CF] dark:border-[#3D352D] overflow-hidden flex items-center justify-center gap-2 px-3">
        {/* Center selection highlight bar */}
        <div
          aria-hidden="true"
          style={{ height: ITEM_HEIGHT }}
          className="pointer-events-none absolute inset-x-2 top-1/2 -translate-y-1/2 rounded-lg bg-[#FFFDF9] dark:bg-[#352E28] border border-[#D16D3A]/35 shadow-2xs z-0"
        />

        {/* Top & bottom depth fades */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-[#FAF3E6] dark:from-[#241E19] to-transparent z-20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#FAF3E6] dark:from-[#241E19] to-transparent z-20"
        />

        <VerticalWheelColumn
          items={HOURS}
          selected={selectedHour}
          ariaLabel="Hora"
          onSelect={pickHour}
        />

        <span
          aria-hidden="true"
          className="relative z-10 font-mono text-base font-bold text-[#D16D3A] pb-0.5 select-none"
        >
          :
        </span>

        <VerticalWheelColumn
          items={MINUTES_STEP_15}
          selected={selectedMinute}
          ariaLabel="Minutos"
          onSelect={pickMinute}
        />
      </div>
    </div>
  );
}
