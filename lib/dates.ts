import { RecurrenceRule } from "./types";

const pad2 = (n: number) => String(n).padStart(2, "0");

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(
    date.getDate()
  )}`;
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function addDays(dateKey: string, days: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

export function isPastDate(dateKey: string | null, todayKey: string): boolean {
  if (!dateKey) return false;
  return dateKey < todayKey;
}

export function getGreeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return "Buenos días";
  if (hour < 19) return "Buenas tardes";
  return "Buenas noches";
}

export function formatHeaderDateEs(dateKey: string): string {
  const date = parseDateKey(dateKey);
  const formatted = new Intl.DateTimeFormat("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatShortDateEs(dateKey: string, todayKey: string): string {
  if (dateKey === todayKey) return "Hoy";
  if (dateKey === addDays(todayKey, 1)) return "Mañana";
  if (dateKey === addDays(todayKey, -1)) return "Ayer";
  const date = parseDateKey(dateKey);
  return new Intl.DateTimeFormat("es-ES", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(date);
}

export interface WeekDayInfo {
  dateKey: string;
  weekdayShort: string;
  dayNumber: number;
  isToday: boolean;
  isTomorrow: boolean;
  monthShort: string;
}

export function getUpcomingDays(startKey: string, count = 7): WeekDayInfo[] {
  const todayKey = getTodayKey();
  const tomorrowKey = addDays(todayKey, 1);
  const result: WeekDayInfo[] = [];

  for (let i = 0; i < count; i++) {
    const dateKey = addDays(startKey, i);
    const date = parseDateKey(dateKey);
    const weekdayRaw = new Intl.DateTimeFormat("es-ES", {
      weekday: "short",
    }).format(date);
    const monthShort = new Intl.DateTimeFormat("es-ES", {
      month: "short",
    }).format(date);
    result.push({
      dateKey,
      weekdayShort:
        weekdayRaw.replace(".", "").charAt(0).toUpperCase() +
        weekdayRaw.replace(".", "").slice(1),
      dayNumber: date.getDate(),
      isToday: dateKey === todayKey,
      isTomorrow: dateKey === tomorrowKey,
      monthShort: monthShort.replace(".", ""),
    });
  }
  return result;
}

export function getNextRecurrenceDate(
  baseDateKey: string,
  rule: RecurrenceRule
): string | null {
  if (rule === "none") return null;
  if (rule === "daily") return addDays(baseDateKey, 1);
  if (rule === "weekly") return addDays(baseDateKey, 7);

  let next = parseDateKey(baseDateKey);
  do {
    next.setDate(next.getDate() + 1);
  } while (next.getDay() === 0 || next.getDay() === 6);
  return toDateKey(next);
}

export function formatMinutesCompact(totalMin: number): string {
  if (totalMin <= 0) return "0m";
  if (totalMin < 60) return `${totalMin}m`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
