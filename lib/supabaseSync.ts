"use client";

import {
  AppSettings,
  CategoryConfig,
  EnergyLevel,
  FocusSessionRecord,
  RecurrenceRule,
  SubTask,
  Task,
  resolveCategories,
} from "./types";
import { DEFAULT_SETTINGS } from "./storage";
import { getSupabaseBrowserClient } from "./supabaseClient";

export type CloudSyncState =
  | "local"
  | "connecting"
  | "signed_out"
  | "synced"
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
  categories?: unknown;
  banner_image?: string | null;
  avatar_image?: string | null;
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
    area: row.area?.trim() ? row.area.trim() : "casa",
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
    area: row.area?.trim() ? row.area.trim() : "casa",
    minutes: row.minutes,
    completedAt: row.completed_at,
  };
}

export interface AuthUserInfo {
  userId: string;
  email: string | null;
  fullName?: string | null;
  avatarUrl?: string | null;
}

export interface AuthActionResult {
  userId: string | null;
  email: string | null;
  error: string | null;
  needsEmailConfirmation?: boolean;
}

function extractUserMeta(meta: unknown): {
  fullName: string | null;
  avatarUrl: string | null;
} {
  if (typeof meta !== "object" || meta === null) {
    return { fullName: null, avatarUrl: null };
  }
  const rec = meta as Record<string, unknown>;
  const nameRaw = rec.full_name ?? rec.display_name ?? rec.name;
  const avatarRaw = rec.avatar_url ?? rec.picture;
  return {
    fullName:
      typeof nameRaw === "string" && nameRaw.trim() ? nameRaw.trim() : null,
    avatarUrl:
      typeof avatarRaw === "string" && avatarRaw.trim()
        ? avatarRaw.trim()
        : null,
  };
}

function translateAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) {
    return "Correo o contraseña incorrectos.";
  }
  if (m.includes("email not confirmed")) {
    return "Debes confirmar tu correo antes de iniciar sesión.";
  }
  if (m.includes("already registered") || m.includes("already exists")) {
    return "Ese correo ya está registrado. Inicia sesión.";
  }
  if (m.includes("password")) {
    return "La contraseña debe tener al menos 6 caracteres.";
  }
  return "No se pudo completar la autenticación. Intenta de nuevo.";
}

/**
 * Reads an existing authenticated Supabase user session (no anonymous sign-in).
 */
export async function getCurrentSupabaseUser(): Promise<AuthUserInfo | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    const meta = extractUserMeta(data.user.user_metadata);
    return {
      userId: data.user.id,
      email: data.user.email ?? null,
      fullName: meta.fullName,
      avatarUrl: meta.avatarUrl,
    };
  } catch {
    return null;
  }
}

export async function signInWithGoogle(): Promise<{ error: string | null }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return { error: "Supabase no está configurado en este entorno." };
  }
  const redirectTo =
    typeof window !== "undefined" ? window.location.origin : undefined;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      queryParams: {
        prompt: "select_account",
      },
    },
  });
  if (error) {
    return { error: "No se pudo iniciar sesión con Google. Verifica el proveedor en Supabase." };
  }
  return { error: null };
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<AuthActionResult> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return {
      userId: null,
      email: null,
      error: "Supabase no está configurado en este entorno.",
    };
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) {
    return {
      userId: null,
      email: null,
      error: translateAuthError(error.message),
    };
  }
  return {
    userId: data.user?.id ?? null,
    email: data.user?.email ?? null,
    error: null,
  };
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName: string
): Promise<AuthActionResult> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return {
      userId: null,
      email: null,
      error: "Supabase no está configurado en este entorno.",
    };
  }
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName },
    },
  });
  if (error) {
    return {
      userId: null,
      email: null,
      error: translateAuthError(error.message),
    };
  }
  const hasSession = Boolean(data.session?.user?.id);
  return {
    userId: hasSession ? data.session?.user?.id ?? null : null,
    email: data.user?.email ?? email,
    error: null,
    needsEmailConfirmation: !hasSession,
  };
}

export async function signOutSupabase(): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  try {
    await supabase.auth.signOut();
  } catch {
    // Ignore sign-out network errors
  }
}

export function onSupabaseAuthChange(
  callback: (user: AuthUserInfo | null) => void
): () => void {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    if (session?.user?.id) {
      const meta = extractUserMeta(session.user.user_metadata);
      callback({
        userId: session.user.id,
        email: session.user.email ?? null,
        fullName: meta.fullName,
        avatarUrl: meta.avatarUrl,
      });
    } else {
      callback(null);
    }
  });
  return () => {
    data.subscription.unsubscribe();
  };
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
          "user_id,user_name,sound_enabled,show_completed,daily_focus_goal_min,categories,banner_image,avatar_image"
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
          categories: resolveCategories(
            Array.isArray(rawSettings.categories)
              ? (rawSettings.categories as CategoryConfig[])
              : undefined
          ),
          bannerImage:
            typeof rawSettings.banner_image === "string"
              ? rawSettings.banner_image
              : DEFAULT_SETTINGS.bannerImage,
          avatarImage:
            typeof rawSettings.avatar_image === "string"
              ? rawSettings.avatar_image
              : DEFAULT_SETTINGS.avatarImage,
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
        categories: resolveCategories(settings.categories),
        banner_image: settings.bannerImage ?? DEFAULT_SETTINGS.bannerImage ?? null,
        avatar_image: settings.avatarImage ?? DEFAULT_SETTINGS.avatarImage ?? null,
      },
      { onConflict: "user_id" }
    );
  } catch {
    // Non-blocking
  }
}
