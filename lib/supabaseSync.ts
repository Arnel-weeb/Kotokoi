"use client";

import {
  AppSettings,
  EnergyLevel,
  FocusSessionRecord,
  LIFE_AREAS,
  LifeArea,
  RecurrenceRule,
  SubTask,
  Task,
} from "./types";
import { DEFAULT_SETTINGS } from "./storage";
import { getSupabaseBrowserClient } from "./supabaseClient";

export type CloudSyncState =
  | "local"
  | "connecting"
  | "synced"
  | "anonymous_disabled"
  | "offline";

interface DbTaskRow {
  id: string;
  user_id: string;
  title: string;
  notes: string;
  area: string;
  scheduled_date: string | null;
  scheduled_time: string | null;
  duration_min: number;
  energy: string;
  recurrence: string;
  subtasks: unknown;
  completed: boolean;
  completed_at: string | null;
  created_at: string;
}

interface DbFocusSessionRow {
  id: string;
  user_id: string;
  task_id: string | null;
  task_title: string;
  area: string;
  minutes: number;
  completed_at: string;
}

interface DbUserSettingsRow {
  user_id: string;
  user_name: string;
  sound_enabled: boolean;
  show_completed: boolean;
  daily_focus_goal_min: number;
}

function isLifeArea(v: string): v is LifeArea {
  return (LIFE_AREAS as readonly string[]).includes(v);
}

function isEnergy(v: string): v is EnergyLevel {
  return v === "low" || v === "medium" || v === "high";
}

function isRecurrence(v: string): v is RecurrenceRule {
  return v === "none" || v === "daily" || v === "weekdays" || v === "weekly";
}

function parseSubtasks(raw: unknown): SubTask[] {
  if (!Array.isArray(raw)) return [];
  const out: SubTask[] = [];
  for (const item of raw) {
    if (typeof item !== "object" || item === null) continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.id === "string" && typeof rec.title === "string") {
      out.push({
        id: rec.id,
        title: rec.title,
        completed: Boolean(rec.completed),
      });
    }
  }
  return out;
}

function rowToTask(row: DbTaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    notes: row.notes ?? "",
    area: isLifeArea(row.area) ? row.area : "casa",
    scheduledDate: row.scheduled_date,
    time: row.scheduled_time,
    durationMin: row.duration_min,
    energy: isEnergy(row.energy) ? row.energy : "medium",
    recurrence: isRecurrence(row.recurrence) ? row.recurrence : "none",
    subtasks: parseSubtasks(row.subtasks),
    completed: Boolean(row.completed),
    completedAt: row.completed_at,
    createdAt: row.created_at,
  };
}

function taskToRow(task: Task, userId: string): DbTaskRow {
  return {
    id: task.id,
    user_id: userId,
    title: task.title,
    notes: task.notes,
    area: task.area,
    scheduled_date: task.scheduledDate,
    scheduled_time: task.time,
    duration_min: Math.max(5, Math.min(480, Math.round(task.durationMin))),
    energy: task.energy,
    recurrence: task.recurrence,
    subtasks: task.subtasks,
    completed: task.completed,
    completed_at: task.completedAt,
    created_at: task.createdAt,
  };
}

function rowToFocusSession(row: DbFocusSessionRow): FocusSessionRecord {
  return {
    id: row.id,
    taskId: row.task_id,
    taskTitle: row.task_title,
    area: isLifeArea(row.area) ? row.area : "casa",
    minutes: row.minutes,
    completedAt: row.completed_at,
  };
}

export interface EnsureSessionResult {
  userId: string | null;
  state: CloudSyncState;
}

/**
 * Ensures an authenticated Supabase session using Anonymous Sign-In so every
 * row is strictly protected by Postgres RLS (`auth.uid() = user_id`) with zero login friction.
 */
export async function ensureSupabaseSession(): Promise<EnsureSessionResult> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { userId: null, state: "local" };

  try {
    const { data: sessionData, error: sessionErr } =
      await supabase.auth.getSession();
    if (!sessionErr && sessionData.session?.user?.id) {
      return { userId: sessionData.session.user.id, state: "synced" };
    }

    const { data: anonData, error: anonErr } =
      await supabase.auth.signInAnonymously();
    if (anonErr) {
      const msg = (anonErr.message || "").toLowerCase();
      if (msg.includes("anonymous") && msg.includes("disabled")) {
        return { userId: null, state: "anonymous_disabled" };
      }
      return { userId: null, state: "offline" };
    }

    const uid = anonData.user?.id ?? anonData.session?.user?.id ?? null;
    return uid
      ? { userId: uid, state: "synced" }
      : { userId: null, state: "offline" };
  } catch {
    return { userId: null, state: "offline" };
  }
}

export interface CloudPlannerSnapshot {
  tasks: Task[];
  focusHistory: FocusSessionRecord[];
  settings: AppSettings | null;
}

export async function fetchCloudPlannerData(
  userId: string
): Promise<CloudPlannerSnapshot | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return null;

  try {
    const [tasksRes, focusRes, settingsRes] = await Promise.all([
      supabase
        .from("tasks")
        .select(
          "id,user_id,title,notes,area,scheduled_date,scheduled_time,duration_min,energy,recurrence,subtasks,completed,completed_at,created_at"
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("focus_sessions")
        .select("id,user_id,task_id,task_title,area,minutes,completed_at")
        .eq("user_id", userId)
        .order("completed_at", { ascending: false })
        .limit(100),
      supabase
        .from("user_settings")
        .select(
          "user_id,user_name,sound_enabled,show_completed,daily_focus_goal_min"
        )
        .eq("user_id", userId)
        .maybeSingle(),
    ]);

    if (tasksRes.error) return null;

    const tasks = ((tasksRes.data ?? []) as DbTaskRow[]).map(rowToTask);
    const focusHistory = focusRes.error
      ? []
      : ((focusRes.data ?? []) as DbFocusSessionRow[]).map(rowToFocusSession);

    const rawSettings = settingsRes.error
      ? null
      : (settingsRes.data as DbUserSettingsRow | null);
    const settings: AppSettings | null = rawSettings
      ? {
          userName: rawSettings.user_name || DEFAULT_SETTINGS.userName,
          soundEnabled: Boolean(rawSettings.sound_enabled),
          showCompleted: Boolean(rawSettings.show_completed),
          dailyFocusGoalMin:
            rawSettings.daily_focus_goal_min ||
            DEFAULT_SETTINGS.dailyFocusGoalMin,
        }
      : null;

    return { tasks, focusHistory, settings };
  } catch {
    return null;
  }
}

/**
 * Syncs only changed/added/deleted tasks to Supabase in minimal batched calls.
 */
export async function syncTasksDiffToCloud(
  userId: string,
  prevTasks: Task[],
  nextTasks: Task[]
): Promise<boolean> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return false;

  const prevMap = new Map<string, Task>();
  for (const t of prevTasks) prevMap.set(t.id, t);

  const nextMap = new Map<string, Task>();
  for (const t of nextTasks) nextMap.set(t.id, t);

  const toUpsert: DbTaskRow[] = [];
  for (const t of nextTasks) {
    const old = prevMap.get(t.id);
    if (!old || JSON.stringify(old) !== JSON.stringify(t)) {
      toUpsert.push(taskToRow(t, userId));
    }
  }

  const toDeleteIds: string[] = [];
  for (const t of prevTasks) {
    if (!nextMap.has(t.id)) {
      toDeleteIds.push(t.id);
    }
  }

  try {
    if (toUpsert.length > 0) {
      const { error } = await supabase
        .from("tasks")
        .upsert(toUpsert, { onConflict: "id" });
      if (error) return false;
    }

    if (toDeleteIds.length > 0) {
      const { error } = await supabase
        .from("tasks")
        .delete()
        .eq("user_id", userId)
        .in("id", toDeleteIds);
      if (error) return false;
    }

    return true;
  } catch {
    return false;
  }
}

export async function upsertFocusSessionToCloud(
  userId: string,
  record: FocusSessionRecord
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;

  try {
    await supabase.from("focus_sessions").upsert(
      {
        id: record.id,
        user_id: userId,
        task_id: record.taskId,
        task_title: record.taskTitle,
        area: record.area,
        minutes: Math.max(1, Math.min(480, Math.round(record.minutes))),
        completed_at: record.completedAt,
      },
      { onConflict: "id" }
    );
  } catch {
    // Non-blocking: local storage already persisted
  }
}

export async function upsertSettingsToCloud(
  userId: string,
  settings: AppSettings
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;

  try {
    await supabase.from("user_settings").upsert(
      {
        user_id: userId,
        user_name: settings.userName,
        sound_enabled: settings.soundEnabled,
        show_completed: settings.showCompleted,
        daily_focus_goal_min: settings.dailyFocusGoalMin,
      },
      { onConflict: "user_id" }
    );
  } catch {
    // Non-blocking
  }
}
