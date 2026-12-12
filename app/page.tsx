"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Moon, Smartphone, Sun, User } from "lucide-react";
import {
  AppSettings,
  AppTab,
  BeforeInstallPromptEvent,
  CategoryConfig,
  LifeArea,
  PlannerStorageData,
  Task,
  ThemePreference,
  UndoToastState,
  resolveCategories,
} from "../lib/types";
import {
  addDays,
  getNextRecurrenceDate,
  getTodayKey,
  isPastDate,
} from "../lib/dates";
import {
  DEFAULT_AVATAR_IMAGE,
  DEFAULT_BANNER_IMAGE,
  DEFAULT_SETTINGS,
  THEME_KEY,
  createId,
  createUserStarterTasks,
  loadPlannerData,
  savePlannerData,
} from "../lib/storage";
import { parseQuickTaskInput } from "../lib/smartParser";
import { splitTranscribedTasks } from "../lib/voiceSplit";
import { playCompleteChime } from "../lib/sound";
import {
  CloudSyncState,
  fetchCloudPlannerData,
  getCurrentSupabaseUser,
  onSupabaseAuthChange,
  syncTasksDiffToCloud,
  upsertSettingsToCloud,
} from "../lib/supabaseSync";
import { KotokoiLogo } from "../components/KotokoiLogo";
import { LoginScreen } from "../components/LoginScreen";
import { AuthModal } from "../components/AuthModal";
import { CategoryCreatorModal } from "../components/CategoryCreatorModal";
import { AmbientBackdrop } from "../components/AmbientBackdrop";
import { TodayView, TodayViewMode } from "../components/TodayView";
import { AreasInboxView } from "../components/AreasInboxView";
import { WeekView } from "../components/WeekView";
import { BottomNav } from "../components/BottomNav";
import {
  NewTaskPayload,
  QuickCaptureDefaults,
  QuickCaptureSheet,
} from "../components/QuickCaptureSheet";
import { TaskDetailSheet } from "../components/TaskDetailSheet";
import { UndoToast } from "../components/UndoToast";

export default function KairoPlannerPwa() {
  const [hydrated, setHydrated] = useState(false);
  const [todayKey, setTodayKey] = useState("2026-01-01");
  const [activeTab, setActiveTab] = useState<AppTab>("today");
  const [todayViewMode, setTodayViewMode] = useState<TodayViewMode>("summary");
  const [activeSlideArea, setActiveSlideArea] = useState<LifeArea>("casa");
  const [theme, setTheme] = useState<ThemePreference>("light");

  const [tasks, setTasks] = useState<Task[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isDemoData, setIsDemoData] = useState(false);

  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [quickDefaults, setQuickDefaults] = useState<QuickCaptureDefaults>({});
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);

  const [toast, setToast] = useState<UndoToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastUndoSnapshotRef = useRef<Task[] | null>(null);
  const [cloudUserId, setCloudUserId] = useState<string | null>(null);
  const [cloudUserEmail, setCloudUserEmail] = useState<string | null>(null);
  const [cloudState, setCloudState] = useState<CloudSyncState>("connecting");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const lastSyncedTasksRef = useRef<Task[]>([]);
  const cloudReadyRef = useRef<boolean>(false);

  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const showToast = useCallback(
    (
      message: string,
      undoAction?: () => void,
      tone: "default" | "success" | "info" = "default"
    ) => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({
        id: createId("toast"),
        message,
        tone,
        undoAction,
      });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 4000);
    },
    []
  );

  useEffect(() => {
    const today = getTodayKey();
    setTodayKey(today);

    const stored = loadPlannerData();
    setTasks(stored.tasks);
    setSettings(stored.settings);
    setIsDemoData(stored.isDemoData);
    lastSyncedTasksRef.current = stored.tasks;
    setHydrated(true);

    // Hydrate existing user session from Supabase & subscribe to auth changes
    let cancelled = false;
    const loadForUser = async (
      uid: string,
      email: string | null,
      oauthFullName?: string | null,
      oauthAvatarUrl?: string | null
    ) => {
      setCloudUserId(uid);
      setCloudUserEmail(email);
      setCloudState("connecting");
      const snapshot = await fetchCloudPlannerData(uid);
      if (cancelled) return;

      if (!snapshot) {
        setCloudState("offline");
        return;
      }

      const isNewAccount = !snapshot.settings && snapshot.tasks.length === 0;
      const resolvedTasks = isNewAccount
        ? createUserStarterTasks(today)
        : snapshot.tasks;

      if (isNewAccount) {
        const pushed = await syncTasksDiffToCloud(uid, [], resolvedTasks);
        lastSyncedTasksRef.current = pushed ? resolvedTasks : [];
      } else {
        lastSyncedTasksRef.current = resolvedTasks;
      }
      setTasks(resolvedTasks);
      setIsDemoData(false);

      if (snapshot.settings) {
        setSettings(snapshot.settings);
      } else {
        const seededSettings: AppSettings = {
          ...DEFAULT_SETTINGS,
          userName:
            oauthFullName ||
            (email ? email.split("@")[0] : "Usuario"),
          avatarImage: oauthAvatarUrl || DEFAULT_AVATAR_IMAGE,
        };
        setSettings(seededSettings);
        void upsertSettingsToCloud(uid, seededSettings);
      }

      cloudReadyRef.current = true;
      setCloudState("synced");
    };

    void (async () => {
      const currentUser = await getCurrentSupabaseUser();
      if (cancelled) return;
      if (currentUser) {
        await loadForUser(
          currentUser.userId,
          currentUser.email,
          currentUser.fullName,
          currentUser.avatarUrl
        );
      } else {
        setCloudState("signed_out");
      }
    })();

    const unsubscribeAuth = onSupabaseAuthChange((user) => {
      if (cancelled) return;
      if (!user) {
        cloudReadyRef.current = false;
        setCloudUserId(null);
        setCloudUserEmail(null);
        setCloudState("signed_out");
      } else if (!cloudReadyRef.current) {
        void loadForUser(
          user.userId,
          user.email,
          user.fullName,
          user.avatarUrl
        );
      }
    });

    const isDarkDom = document.documentElement.classList.contains("dark");
    setTheme(isDarkDom ? "dark" : "light");

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get("quick") === "1") {
      setQuickDefaults({
        scheduledDate: today,
        area: "casa",
      });
      setQuickCaptureOpen(true);
    } else if (params.get("tab") === "areas") {
      setActiveTab("areas");
    } else if (params.get("tab") === "week") {
      setActiveTab("week");
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    return () => {
      cancelled = true;
      unsubscribeAuth();
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const payload: PlannerStorageData = {
      version: 1,
      tasks,
      focusHistory: [],
      settings,
      isDemoData,
      dismissedInstallPrompt: false,
    };
    savePlannerData(payload);
  }, [hydrated, tasks, settings, isDemoData]);

  // Debounced minimal-diff sync to Supabase whenever tasks change
  useEffect(() => {
    if (!hydrated || !cloudUserId || !cloudReadyRef.current) return;
    const timer = window.setTimeout(() => {
      const prevSnapshot = lastSyncedTasksRef.current;
      void syncTasksDiffToCloud(cloudUserId, prevSnapshot, tasks).then((ok) => {
        if (ok) {
          lastSyncedTasksRef.current = tasks;
          setCloudState("synced");
        } else {
          setCloudState("offline");
        }
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [hydrated, cloudUserId, tasks]);

  useEffect(() => {
    if (!hydrated || !cloudUserId || !cloudReadyRef.current) return;
    void upsertSettingsToCloud(cloudUserId, settings);
  }, [hydrated, cloudUserId, settings]);

  const commitTasksWithUndo = useCallback(
    (
      updater: (prev: Task[]) => Task[],
      toastMessage?: string,
      enableUndo = true
    ) => {
      setTasks((prev) => {
        const snapshot = prev;
        lastUndoSnapshotRef.current = snapshot;
        const next = updater(prev);
        if (toastMessage) {
          showToast(
            toastMessage,
            enableUndo ? () => setTasks(snapshot) : undefined
          );
        }
        return next;
      });
    },
    [showToast]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if (e.key === "Escape") {
        setQuickCaptureOpen(false);
        setSelectedTaskId(null);
        setCategoryModalOpen(false);
        return;
      }

      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "z" &&
        !isEditing
      ) {
        if (lastUndoSnapshotRef.current) {
          e.preventDefault();
          const snap = lastUndoSnapshotRef.current;
          lastUndoSnapshotRef.current = null;
          setTasks(snap);
          showToast("↺");
        }
        return;
      }

      if (isEditing || quickCaptureOpen || selectedTaskId || categoryModalOpen)
        return;

      if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        setQuickDefaults({
          scheduledDate: activeTab === "areas" ? null : todayKey,
          area: activeSlideArea,
        });
        setQuickCaptureOpen(true);
      } else if (e.key === "1") {
        setActiveTab("today");
      } else if (e.key === "2") {
        setActiveTab("areas");
      } else if (e.key === "3") {
        setActiveTab("week");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    activeTab,
    activeSlideArea,
    todayKey,
    quickCaptureOpen,
    selectedTaskId,
    categoryModalOpen,
    showToast,
  ]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemePreference = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      try {
        window.localStorage.setItem(THEME_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const handleInstallPwa = useCallback(async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setDeferredPrompt(null);
      showToast("✓ PWA");
    }
  }, [deferredPrompt, showToast]);

  const handleOpenQuickCapture = useCallback(
    (defaults?: QuickCaptureDefaults) => {
      setQuickDefaults({
        scheduledDate: todayKey,
        area: activeSlideArea,
        ...defaults,
      });
      setQuickCaptureOpen(true);
    },
    [todayKey, activeSlideArea]
  );

  const handleCreateTasks = useCallback(
    (payloads: NewTaskPayload[]) => {
      if (payloads.length === 0) return;

      setTasks((prev) => {
        const nowIso = new Date().toISOString();
        const created: Task[] = payloads.map((payload) => ({
          id: createId("task"),
          title: payload.title,
          notes: payload.notes,
          area: payload.area,
          scheduledDate: payload.scheduledDate,
          time: payload.time,
          durationMin: payload.durationMin,
          energy: payload.energy,
          recurrence: payload.recurrence,
          subtasks: (payload.subtasks ?? [])
            .map((s) => s.trim())
            .filter((s) => s.length > 0)
            .map((s) => ({
              id: createId("st"),
              title: s,
              completed: false,
            })),
          completed: false,
          completedAt: null,
          createdAt: nowIso,
        }));

        lastUndoSnapshotRef.current = prev;
        let toastLabel: string;
        if (created.length > 1) {
          toastLabel = `+ ${created.length} tareas`;
        } else {
          const single = created[0];
          const dateTag =
            single.scheduledDate && single.scheduledDate !== todayKey
              ? ` · ${single.scheduledDate.slice(8, 10)}/${single.scheduledDate.slice(5, 7)}`
              : "";
          const timeTag = single.time ? ` · ${single.time}` : "";
          toastLabel = `+ ${single.title}${dateTag}${timeTag}`;
        }
        showToast(toastLabel, () => setTasks(prev));
        return [...created, ...prev];
      });
    },
    [showToast, todayKey]
  );

  const handleQuickAddInline = useCallback(
    (
      rawInput: string,
      fallbackArea: LifeArea,
      scheduledDate: string | null
    ) => {
      const parts = splitTranscribedTasks(rawInput);
      if (parts.length === 0) return;

      const payloads: NewTaskPayload[] = [];
      for (const part of parts) {
        const parsed = parseQuickTaskInput(part);
        const title = parsed.cleanTitle || part.trim();
        if (!title) continue;

        const resolvedArea = parsed.area ?? fallbackArea;
        if (parts.length === 1 && parsed.area && activeTab === "today") {
          setActiveSlideArea(parsed.area);
        }

        payloads.push({
          title,
          notes: "",
          area: resolvedArea,
          scheduledDate,
          time: parsed.time ?? null,
          durationMin: parsed.durationMin ?? 15,
          energy: parsed.energy ?? "medium",
          recurrence: "none",
        });
      }

      handleCreateTasks(payloads);
    },
    [handleCreateTasks, activeTab]
  );

  const handleToggleComplete = useCallback(
    (taskId: string) => {
      setTasks((prev) => {
        const target = prev.find((t) => t.id === taskId);
        if (!target) return prev;
        lastUndoSnapshotRef.current = prev;
        const becomingDone = !target.completed;

        if (becomingDone) {
          playCompleteChime(settings.soundEnabled);
        }

        const updated = prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                completed: becomingDone,
                completedAt: becomingDone ? new Date().toISOString() : null,
                subtasks: becomingDone
                  ? t.subtasks.map((st) => ({ ...st, completed: true }))
                  : t.subtasks,
              }
            : t
        );

        if (becomingDone && target.recurrence !== "none") {
          const baseDate = target.scheduledDate || todayKey;
          const nextDate = getNextRecurrenceDate(baseDate, target.recurrence);
          if (nextDate) {
            const alreadyExists = updated.some(
              (t) =>
                !t.completed &&
                t.title === target.title &&
                t.scheduledDate === nextDate
            );
            if (!alreadyExists) {
              const nextTask: Task = {
                ...target,
                id: createId("task"),
                scheduledDate: nextDate,
                completed: false,
                completedAt: null,
                subtasks: target.subtasks.map((st) => ({
                  ...st,
                  completed: false,
                })),
                createdAt: new Date().toISOString(),
              };
              showToast(`✓ ↻ ${nextDate.slice(5)}`, () => setTasks(prev));
              return [nextTask, ...updated];
            }
          }
        }

        if (becomingDone) {
          showToast(`✓ ${target.title}`, () => setTasks(prev));
        }

        return updated;
      });
    },
    [settings.soundEnabled, todayKey, showToast]
  );

  const handleUpdateTask = useCallback(
    (taskId: string, patch: Partial<Task>) => {
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== taskId) return t;
          const next: Task = { ...t, ...patch };
          if (patch.subtasks && patch.completed === undefined && patch.subtasks.length > 0) {
            const allDone = patch.subtasks.every((st) => st.completed);
            if (allDone && !t.completed) {
              next.completed = true;
              next.completedAt = new Date().toISOString();
              playCompleteChime(settings.soundEnabled);
              showToast(`✓ ${next.title}`);
            } else if (!allDone && t.completed) {
              next.completed = false;
              next.completedAt = null;
            }
          }
          return next;
        })
      );
    },
    [settings.soundEnabled, showToast]
  );

  const handleDeleteTask = useCallback(
    (taskId: string) => {
      commitTasksWithUndo(
        (prev) => prev.filter((t) => t.id !== taskId),
        "✕"
      );
    },
    [commitTasksWithUndo]
  );

  const handleMoveToToday = useCallback(
    (taskId: string) => {
      commitTasksWithUndo(
        (prev) =>
          prev.map((t) =>
            t.id === taskId ? { ...t, scheduledDate: todayKey } : t
          ),
        "→ Hoy"
      );
    },
    [commitTasksWithUndo, todayKey]
  );

  const handleMoveToTomorrow = useCallback(
    (taskId: string) => {
      const tomorrow = addDays(todayKey, 1);
      commitTasksWithUndo(
        (prev) =>
          prev.map((t) =>
            t.id === taskId ? { ...t, scheduledDate: tomorrow } : t
          ),
        "→ +1d"
      );
    },
    [commitTasksWithUndo, todayKey]
  );

  const handleScheduleTaskToDate = useCallback(
    (taskId: string, dateKey: string) => {
      commitTasksWithUndo(
        (prev) =>
          prev.map((t) =>
            t.id === taskId ? { ...t, scheduledDate: dateKey } : t
          ),
        `→ ${dateKey.slice(5)}`
      );
    },
    [commitTasksWithUndo]
  );

  const handleRolloverAllToToday = useCallback(() => {
    commitTasksWithUndo(
      (prev) =>
        prev.map((t) =>
          !t.completed && isPastDate(t.scheduledDate, todayKey)
            ? { ...t, scheduledDate: todayKey }
            : t
        ),
      "→ Hoy"
    );
  }, [commitTasksWithUndo, todayKey]);

  const handleRolloverAllToInbox = useCallback(() => {
    commitTasksWithUndo(
      (prev) =>
        prev.map((t) =>
          !t.completed && isPastDate(t.scheduledDate, todayKey)
            ? { ...t, scheduledDate: null }
            : t
        ),
      "→ Inbox"
    );
  }, [commitTasksWithUndo, todayKey]);

  const handleClearDemoOrAll = useCallback(() => {
    commitTasksWithUndo(() => [], "∅");
    setIsDemoData(false);
  }, [commitTasksWithUndo]);

  const userCategories = useMemo(
    () => resolveCategories(settings.categories),
    [settings.categories]
  );

  const handleReorderCategories = useCallback((next: CategoryConfig[]) => {
    setSettings((prev) => ({ ...prev, categories: next }));
  }, []);

  const handleAddCategory = useCallback(
    (category: CategoryConfig) => {
      setSettings((prev) => ({
        ...prev,
        categories: [...resolveCategories(prev.categories), category],
      }));
      setActiveSlideArea(category.id);
      showToast(`+ ${category.shortLabel}`);
    },
    [showToast]
  );

  const handleDeleteCategory = useCallback(
    (categoryId: string) => {
      setSettings((prev) => {
        const next = resolveCategories(prev.categories).filter(
          (c) => c.id !== categoryId
        );
        return { ...prev, categories: next };
      });
      if (activeSlideArea === categoryId) {
        setActiveSlideArea("casa");
        setTodayViewMode("summary");
      }
      showToast("Categoría eliminada");
    },
    [activeSlideArea, showToast]
  );

  const inboxCount = useMemo(
    () => tasks.filter((t) => !t.completed && t.scheduledDate === null).length,
    [tasks]
  );

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) || null,
    [tasks, selectedTaskId]
  );

  const handleSignedIn = useCallback(
    (uid: string, email: string | null, signupName?: string) => {
      setCloudUserId(uid);
      setCloudUserEmail(email);
      setCloudState("connecting");
      void (async () => {
        const snapshot = await fetchCloudPlannerData(uid);
        if (!snapshot) {
          setCloudState("offline");
          return;
        }
        const isNewAccount = !snapshot.settings && snapshot.tasks.length === 0;
        const resolvedTasks = isNewAccount
          ? createUserStarterTasks(todayKey)
          : snapshot.tasks;

        if (isNewAccount) {
          const pushed = await syncTasksDiffToCloud(uid, [], resolvedTasks);
          lastSyncedTasksRef.current = pushed ? resolvedTasks : [];
        } else {
          lastSyncedTasksRef.current = resolvedTasks;
        }
        setTasks(resolvedTasks);
        setIsDemoData(false);

        if (snapshot.settings && !signupName) {
          setSettings(snapshot.settings);
        } else {
          const seededSettings: AppSettings = {
            ...DEFAULT_SETTINGS,
            ...(snapshot.settings ?? {}),
            userName:
              signupName ||
              snapshot.settings?.userName ||
              (email ? email.split("@")[0] : "Usuario"),
          };
          setSettings(seededSettings);
          void upsertSettingsToCloud(uid, seededSettings);
        }
        cloudReadyRef.current = true;
        setCloudState("synced");
        showToast("Sesión iniciada · Nube activa");
      })();
    },
    [showToast, todayKey]
  );

  if (!hydrated || (cloudState === "connecting" && !cloudUserId)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#FAFAFA] dark:bg-[#111111]">
        <KotokoiLogo isDark={theme === "dark"} />
        <Loader2 className="w-5 h-5 animate-spin text-[#F97316]" />
      </div>
    );
  }

  if (!cloudUserId) {
    return (
      <LoginScreen
        isDark={theme === "dark"}
        onToggleTheme={toggleTheme}
        onSignedIn={handleSignedIn}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-hidden">
      <AmbientBackdrop
        activeArea={activeSlideArea}
        bannerImage={settings.bannerImage ?? DEFAULT_BANNER_IMAGE}
      />

      <header className="relative z-10 max-w-xl w-full mx-auto px-5 pt-5 pb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            setActiveTab("today");
            setTodayViewMode("summary");
          }}
          aria-label="KOTOKOI"
          className="relative z-10 flex items-center cursor-pointer active:opacity-80 transition-opacity"
        >
          <KotokoiLogo isDark={theme === "dark"} />
        </button>

        <div className="relative z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            aria-label={cloudUserEmail ? "Mi cuenta" : "Iniciar sesión"}
            title={
              cloudUserEmail
                ? `${cloudUserEmail} (Sincronizado)`
                : "Iniciar sesión para sincronizar en la nube"
            }
            className={`relative h-9 rounded-full border flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all shadow-xs ${
              cloudUserEmail
                ? "w-9 bg-white dark:bg-[#1B1B1B] border-[#EAEAEA] dark:border-[#262626] text-[#111111] dark:text-white"
                : "px-3 bg-[#111111] dark:bg-white text-white dark:text-[#111111] border-transparent text-xs font-semibold"
            }`}
          >
            <User className="w-4 h-4" />
            {cloudUserEmail ? (
              <span
                className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#FAFAFA] dark:border-[#111111] ${
                  cloudState === "synced" ? "bg-[#16A34A]" : "bg-[#F97316]"
                }`}
              />
            ) : (
              <span>Entrar</span>
            )}
          </button>

          {deferredPrompt ? (
            <button
              type="button"
              onClick={handleInstallPwa}
              aria-label="Instalar PWA"
              className="w-9 h-9 rounded-full bg-[#F97316] text-white flex items-center justify-center cursor-pointer shadow-xs active:scale-90 transition-transform"
            >
              <Smartphone className="w-4 h-4" />
            </button>
          ) : null}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Cambiar tema"
            title={theme === "dark" ? "Modo claro" : "Modo oscuro"}
            className="w-9 h-9 rounded-full bg-white dark:bg-[#1B1B1B] border border-[#EAEAEA] dark:border-[#262626] text-[#111111] dark:text-white flex items-center justify-center cursor-pointer active:scale-90 transition-all shadow-xs"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-xl w-full mx-auto px-5 pt-2 pb-28 relative z-10">
        {!hydrated ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-11 rounded-2xl bg-[#EFE5D4]/70 dark:bg-[#23201D]" />
            <div className="h-24 rounded-[26px] bg-[#FFFDF9]/80 dark:bg-[#23201D]" />
            <div className="h-20 rounded-2xl bg-[#FFFDF9]/80 dark:bg-[#23201D]" />
          </div>
        ) : activeTab === "today" ? (
          <TodayView
            tasks={tasks}
            todayKey={todayKey}
            userName={settings.userName}
            avatarImage={settings.avatarImage ?? DEFAULT_AVATAR_IMAGE}
            categories={userCategories}
            isDemoData={isDemoData}
            showCompleted={settings.showCompleted}
            viewMode={todayViewMode}
            onChangeViewMode={setTodayViewMode}
            activeArea={activeSlideArea}
            onChangeActiveArea={setActiveSlideArea}
            onReorderCategories={handleReorderCategories}
            onOpenAddCategory={() => setCategoryModalOpen(true)}
            onToggleComplete={handleToggleComplete}
            onSelectTask={(t) => setSelectedTaskId(t.id)}
            onOpenQuickCapture={handleOpenQuickCapture}
            onRolloverAllToToday={handleRolloverAllToToday}
            onRolloverAllToInbox={handleRolloverAllToInbox}
            onClearDemoData={handleClearDemoOrAll}
          />
        ) : activeTab === "areas" ? (
          <AreasInboxView
            tasks={tasks}
            todayKey={todayKey}
            categories={userCategories}
            onSelectTask={(t) => setSelectedTaskId(t.id)}
            onMoveToToday={handleMoveToToday}
            onDeleteTask={handleDeleteTask}
            onOpenQuickCapture={handleOpenQuickCapture}
            onCreateTasks={handleCreateTasks}
            onVoiceError={(msg) => showToast(msg)}
          />
        ) : (
          <WeekView
            tasks={tasks}
            todayKey={todayKey}
            categories={userCategories}
            onToggleComplete={handleToggleComplete}
            onSelectTask={(t) => setSelectedTaskId(t.id)}
            onScheduleTaskToDate={handleScheduleTaskToDate}
            onOpenQuickCapture={handleOpenQuickCapture}
          />
        )}
      </main>

      <UndoToast toast={toast} onDismiss={() => setToast(null)} />

      <BottomNav
        activeTab={activeTab}
        setActiveTab={(tab) => {
          if (tab === "today" && activeTab === "today") {
            setTodayViewMode("summary");
          } else {
            setActiveTab(tab);
          }
        }}
        inboxCount={inboxCount}
        todayKey={todayKey}
        defaultArea={activeSlideArea}
        onQuickAddManual={() =>
          handleOpenQuickCapture({
            scheduledDate: activeTab === "areas" ? null : todayKey,
            area: activeSlideArea,
          })
        }
        onOpenSettings={() => setAuthModalOpen(true)}
        onVoiceResult={(result) => {
          const isBacklogTab = activeTab === "areas";
          const drafts =
            result.tasks.length > 0
              ? isBacklogTab
                ? result.tasks.map((d) => ({
                    ...d,
                    scheduledDate:
                      d.scheduledDate === todayKey ? null : d.scheduledDate,
                  }))
                : result.tasks
              : undefined;
          handleOpenQuickCapture({
            scheduledDate: isBacklogTab ? null : todayKey,
            area: activeSlideArea,
            initialVoiceDrafts: drafts,
            initialText: drafts ? "" : result.text,
          });
        }}
        onVoiceError={(msg) => showToast(msg)}
      />

      <QuickCaptureSheet
        open={quickCaptureOpen}
        todayKey={todayKey}
        categories={userCategories}
        defaults={quickDefaults}
        onClose={() => setQuickCaptureOpen(false)}
        onSubmit={handleCreateTasks}
        onVoiceError={(msg) => showToast(msg)}
      />

      <TaskDetailSheet
        task={selectedTask}
        todayKey={todayKey}
        categories={userCategories}
        onClose={() => setSelectedTaskId(null)}
        onUpdate={handleUpdateTask}
        onDelete={handleDeleteTask}
      />

      <CategoryCreatorModal
        open={categoryModalOpen}
        categories={userCategories}
        onClose={() => setCategoryModalOpen(false)}
        onAddCategory={handleAddCategory}
        onDeleteCategory={handleDeleteCategory}
      />

      <AuthModal
        open={authModalOpen}
        isDark={theme === "dark"}
        soundEnabled={settings.soundEnabled}
        bannerImage={settings.bannerImage ?? DEFAULT_BANNER_IMAGE}
        avatarImage={settings.avatarImage ?? DEFAULT_AVATAR_IMAGE}
        userEmail={cloudUserEmail}
        userName={settings.userName}
        onClose={() => setAuthModalOpen(false)}
        onToggleTheme={toggleTheme}
        onToggleSound={() =>
          setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
        }
        onChangeBannerImage={(next) =>
          setSettings((prev) => ({ ...prev, bannerImage: next }))
        }
        onChangeAvatarImage={(next) =>
          setSettings((prev) => ({ ...prev, avatarImage: next }))
        }
        onUpdateUserName={(name) =>
          setSettings((prev) => ({ ...prev, userName: name }))
        }
        onSignedIn={handleSignedIn}
        onSignedOut={() => {
          cloudReadyRef.current = false;
          setCloudUserId(null);
          setCloudUserEmail(null);
          setCloudState("signed_out");
          lastSyncedTasksRef.current = [];
          setTasks([]);
          setSettings(DEFAULT_SETTINGS);
          setIsDemoData(false);
          showToast("Sesión cerrada");
        }}
      />
    </div>
  );
}
