import { addDays, getTodayKey } from "./dates";
import {
  AppSettings,
  DEFAULT_CATEGORIES,
  PlannerStorageData,
  Task,
  resolveCategories,
} from "./types";

export const STORAGE_KEY = "kairo_planner_v1";
export const THEME_KEY = "kairo_theme_v2";

export const DEFAULT_BANNER_IMAGE = "/default-banner.jpg";
export const DEFAULT_AVATAR_IMAGE = "/avatar.png";

export const DEFAULT_SETTINGS: AppSettings = {
  userName: "",
  soundEnabled: true,
  showCompleted: true,
  dailyFocusGoalMin: 90,
  categories: DEFAULT_CATEGORIES,
  bannerImage: DEFAULT_BANNER_IMAGE,
  avatarImage: DEFAULT_AVATAR_IMAGE,
};

export function createId(prefix = "t"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

/**
 * Generates 2 unique starter sample tasks (each with subtasks) for a new user.
 * Uses unique IDs per user so Supabase primary keys never collide across accounts.
 */
export function createUserStarterTasks(todayKey: string = getTodayKey()): Task[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: createId("task"),
      title: "Planificar prioridades del día",
      notes: "Tarea de ejemplo · Puedes editarla, completarla o eliminarla.",
      area: "trabajo",
      scheduledDate: todayKey,
      time: "10:00",
      durationMin: 30,
      energy: "medium",
      recurrence: "none",
      subtasks: [
        { id: createId("st"), title: "Revisar pendientes urgentes", completed: false },
        { id: createId("st"), title: "Definir el objetivo principal de hoy", completed: false },
        { id: createId("st"), title: "Bloquear tiempo de enfoque", completed: false },
      ],
      completed: false,
      completedAt: null,
      createdAt: nowIso,
    },
    {
      id: createId("task"),
      title: "Rutina de bienestar y orden",
      notes: "Tarea de ejemplo · Marca cada subtarea al completarla.",
      area: "personal",
      scheduledDate: todayKey,
      time: "18:30",
      durationMin: 30,
      energy: "low",
      recurrence: "none",
      subtasks: [
        { id: createId("st"), title: "Hacer 20 minutos de actividad física", completed: false },
        { id: createId("st"), title: "Ordenar el espacio para mañana", completed: false },
        { id: createId("st"), title: "Desconectar pantallas antes de dormir", completed: false },
      ],
      completed: false,
      completedAt: null,
      createdAt: nowIso,
    },
  ];
}

export function buildStarterData(todayKey: string = getTodayKey()): PlannerStorageData {
  const nowIso = new Date().toISOString();
  const tomorrowKey = addDays(todayKey, 1);
  const inTwoDaysKey = addDays(todayKey, 2);

  const tasks: Task[] = [
    // 01. Quehaceres de la casa
    {
      id: "demo_c1",
      title: "Tender cama, ventilar y despejar escritorio",
      notes: "Orden visual para mantener la casa serena.",
      area: "casa",
      scheduledDate: todayKey,
      time: null,
      durationMin: 10,
      energy: "low",
      recurrence: "daily",
      subtasks: [],
      completed: true,
      completedAt: nowIso,
      createdAt: nowIso,
    },
    {
      id: "demo_c2",
      title: "Lavar platos y dejar la cocina ordenada",
      notes: "Rutina rápida para que el espacio se sienta ligero.",
      area: "casa",
      scheduledDate: todayKey,
      time: null,
      durationMin: 15,
      energy: "low",
      recurrence: "daily",
      subtasks: [],
      completed: false,
      completedAt: null,
      createdAt: nowIso,
    },
    {
      id: "demo_c3",
      title: "Organizar ropa limpia y doblar pendientes",
      notes: "",
      area: "casa",
      scheduledDate: todayKey,
      time: null,
      durationMin: 15,
      energy: "low",
      recurrence: "none",
      subtasks: [],
      completed: false,
      completedAt: null,
      createdAt: nowIso,
    },
    // 02. Trabajo
    {
      id: "demo_t1",
      title: "Definir entregables clave y avanzar 45 min sin distracciones",
      notes: "Empieza por el objetivo de mayor impacto.",
      area: "trabajo",
      scheduledDate: todayKey,
      time: "09:00",
      durationMin: 45,
      energy: "high",
      recurrence: "weekdays",
      subtasks: [
        { id: "st_1", title: "Revisar prioridad principal", completed: true },
        { id: "st_2", title: "Enviar actualización al equipo", completed: false },
      ],
      completed: false,
      completedAt: null,
      createdAt: nowIso,
    },
    {
      id: "demo_t2",
      title: "Responder correos pendientes y cerrar bloque",
      notes: "",
      area: "trabajo",
      scheduledDate: todayKey,
      time: "14:30",
      durationMin: 20,
      energy: "low",
      recurrence: "weekdays",
      subtasks: [],
      completed: false,
      completedAt: null,
      createdAt: nowIso,
    },
    // 03. Estudios
    {
      id: "demo_e1",
      title: "Sesión de estudio activo (lectura + 3 ejercicios)",
      notes: "Resumir conceptos clave con mis propias palabras.",
      area: "estudios",
      scheduledDate: todayKey,
      time: "16:30",
      durationMin: 45,
      energy: "high",
      recurrence: "none",
      subtasks: [
        { id: "st_3", title: "Repasar apuntes del tema (15 min)", completed: false },
        { id: "st_4", title: "Resolver ejercicios prácticos", completed: false },
      ],
      completed: false,
      completedAt: null,
      createdAt: nowIso,
    },
    // 04. Vida personal
    {
      id: "demo_p1",
      title: "Caminar 20 min, estirar e hidratarme",
      notes: "Pausa consciente para recargar cuerpo y mente.",
      area: "personal",
      scheduledDate: todayKey,
      time: null,
      durationMin: 20,
      energy: "low",
      recurrence: "daily",
      subtasks: [],
      completed: false,
      completedAt: null,
      createdAt: nowIso,
    },
    {
      id: "demo_p2",
      title: "Leer 15 minutos antes de dormir",
      notes: "",
      area: "personal",
      scheduledDate: todayKey,
      time: null,
      durationMin: 15,
      energy: "low",
      recurrence: "daily",
      subtasks: [],
      completed: false,
      completedAt: null,
      createdAt: nowIso,
    },
    // 05. Proyectos personales
    {
      id: "demo_pr1",
      title: "Avanzar siguiente funcionalidad de mi proyecto personal",
      notes: "Un paso concreto y constante mantiene vivo el impulso.",
      area: "proyectos",
      scheduledDate: todayKey,
      time: null,
      durationMin: 30,
      energy: "medium",
      recurrence: "none",
      subtasks: [],
      completed: false,
      completedAt: null,
      createdAt: nowIso,
    },
    // Próximos días + Inbox
    {
      id: "demo_7",
      title: "Preparar lista de compras de la semana",
      notes: "Frutas, verduras, café y básicos del hogar.",
      area: "casa",
      scheduledDate: tomorrowKey,
      time: null,
      durationMin: 15,
      energy: "low",
      recurrence: "weekly",
      subtasks: [],
      completed: false,
      completedAt: null,
      createdAt: nowIso,
    },
    {
      id: "demo_9",
      title: "Organizar calendario de entregas del mes",
      notes: "",
      area: "estudios",
      scheduledDate: inTwoDaysKey,
      time: null,
      durationMin: 25,
      energy: "medium",
      recurrence: "none",
      subtasks: [],
      completed: false,
      completedAt: null,
      createdAt: nowIso,
    },
    {
      id: "demo_10",
      title: "Anotar ideas nuevas para mi portafolio personal",
      notes: "Guardada en Bandeja sin fecha hasta elegir el día ideal.",
      area: "proyectos",
      scheduledDate: null,
      time: null,
      durationMin: 15,
      energy: "low",
      recurrence: "none",
      subtasks: [],
      completed: false,
      completedAt: null,
      createdAt: nowIso,
    },
  ];

  return {
    version: 1,
    tasks,
    focusHistory: [],
    settings: { ...DEFAULT_SETTINGS },
    isDemoData: true,
    dismissedInstallPrompt: false,
  };
}

export function loadPlannerData(): PlannerStorageData {
  if (typeof window === "undefined") {
    return buildStarterData();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return buildStarterData();
    }
    const parsed = JSON.parse(raw) as Partial<PlannerStorageData>;
    if (!parsed || !Array.isArray(parsed.tasks)) {
      return buildStarterData();
    }
    return {
      version: 1,
      tasks: parsed.tasks.map((t) => ({
        id: t.id,
        title: t.title,
        notes: t.notes || "",
        area: t.area || "casa",
        scheduledDate: t.scheduledDate ?? null,
        time: t.time ?? null,
        durationMin: t.durationMin || 15,
        energy: t.energy || "medium",
        recurrence: t.recurrence || "none",
        subtasks: Array.isArray(t.subtasks) ? t.subtasks : [],
        completed: Boolean(t.completed),
        completedAt: t.completedAt ?? null,
        createdAt: t.createdAt || new Date().toISOString(),
      })),
      focusHistory: Array.isArray(parsed.focusHistory) ? parsed.focusHistory : [],
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
        categories: resolveCategories(parsed.settings?.categories),
      },
      isDemoData: Boolean(parsed.isDemoData),
      dismissedInstallPrompt: Boolean(parsed.dismissedInstallPrompt),
    };
  } catch {
    return buildStarterData();
  }
}

export function savePlannerData(data: PlannerStorageData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Handle storage quota silently
  }
}

export function validateImportedData(rawText: string): PlannerStorageData | null {
  try {
    const parsed = JSON.parse(rawText) as Partial<PlannerStorageData>;
    if (!parsed || !Array.isArray(parsed.tasks)) return null;
    return {
      version: 1,
      tasks: parsed.tasks,
      focusHistory: Array.isArray(parsed.focusHistory) ? parsed.focusHistory : [],
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
        categories: resolveCategories(parsed.settings?.categories),
      },
      isDemoData: false,
      dismissedInstallPrompt: Boolean(parsed.dismissedInstallPrompt),
    };
  } catch {
    return null;
  }
}
