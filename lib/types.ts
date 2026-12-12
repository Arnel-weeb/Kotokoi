export type DefaultLifeArea =
  | "casa"
  | "trabajo"
  | "estudios"
  | "personal"
  | "proyectos";

export type LifeArea = string;

export type CategoryIconId =
  | "home"
  | "briefcase"
  | "graduation"
  | "heart"
  | "rocket"
  | "star"
  | "dumbbell"
  | "music"
  | "shopping"
  | "code"
  | "coffee"
  | "palette"
  | "wallet"
  | "plane"
  | "leaf";

export interface CategoryConfig {
  id: string;
  label: string;
  shortLabel: string;
  icon: CategoryIconId;
  isDefault?: boolean;
}

export const CATEGORY_ICON_OPTIONS: readonly CategoryIconId[] = [
  "star",
  "dumbbell",
  "shopping",
  "wallet",
  "code",
  "music",
  "coffee",
  "palette",
  "plane",
  "leaf",
  "home",
  "briefcase",
  "graduation",
  "heart",
  "rocket",
] as const;

export const DEFAULT_CATEGORIES: CategoryConfig[] = [
  {
    id: "casa",
    label: "Quehaceres de la casa",
    shortLabel: "Casa",
    icon: "home",
    isDefault: true,
  },
  {
    id: "trabajo",
    label: "Trabajo",
    shortLabel: "Trabajo",
    icon: "briefcase",
    isDefault: true,
  },
  {
    id: "estudios",
    label: "Estudio",
    shortLabel: "Estudio",
    icon: "graduation",
    isDefault: true,
  },
  {
    id: "personal",
    label: "Vida personal",
    shortLabel: "Personal",
    icon: "heart",
    isDefault: true,
  },
  {
    id: "proyectos",
    label: "Proyectos personales",
    shortLabel: "Proyectos",
    icon: "rocket",
    isDefault: true,
  },
];

export function resolveCategories(
  categories?: CategoryConfig[] | null
): CategoryConfig[] {
  if (!Array.isArray(categories) || categories.length === 0) {
    return DEFAULT_CATEGORIES;
  }
  const seen = new Set<string>();
  const valid: CategoryConfig[] = [];
  for (const cat of categories) {
    if (
      cat &&
      typeof cat.id === "string" &&
      cat.id.trim() &&
      typeof cat.shortLabel === "string" &&
      cat.shortLabel.trim() &&
      !seen.has(cat.id)
    ) {
      seen.add(cat.id);
      valid.push({
        id: cat.id.trim(),
        label: (cat.label || cat.shortLabel).trim(),
        shortLabel: cat.shortLabel.trim(),
        icon: cat.icon || "star",
        isDefault: Boolean(cat.isDefault),
      });
    }
  }
  return valid.length > 0 ? valid : DEFAULT_CATEGORIES;
}

export function getCategoryLabel(
  areaId: string,
  categories?: CategoryConfig[]
): { label: string; shortLabel: string } {
  const list = resolveCategories(categories);
  const found = list.find((c) => c.id === areaId);
  if (found) {
    return { label: found.label, shortLabel: found.shortLabel };
  }
  const fallback = AREA_META[areaId];
  if (fallback) {
    return { label: fallback.label, shortLabel: fallback.shortLabel };
  }
  const cap = areaId.charAt(0).toUpperCase() + areaId.slice(1);
  return { label: cap, shortLabel: cap };
}

export type EnergyLevel = "low" | "medium" | "high";

export type RecurrenceRule = "none" | "daily" | "weekdays" | "weekly";

export type AppTab = "today" | "areas" | "week";

export type ThemePreference = "light" | "dark";

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  notes: string;
  area: LifeArea;
  /** YYYY-MM-DD in local time, or null when parked in Inbox */
  scheduledDate: string | null;
  /** Optional HH:mm fixed time */
  time: string | null;
  durationMin: number;
  energy: EnergyLevel;
  recurrence: RecurrenceRule;
  subtasks: SubTask[];
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
}

export interface FocusSessionRecord {
  id: string;
  taskId: string | null;
  taskTitle: string;
  area: LifeArea;
  minutes: number;
  completedAt: string;
}

export interface AppSettings {
  userName: string;
  soundEnabled: boolean;
  showCompleted: boolean;
  dailyFocusGoalMin: number;
  categories?: CategoryConfig[];
  /** Custom user header banner image (URL or compressed data URL), or "" when disabled */
  bannerImage?: string | null;
  /** Custom user profile avatar image (URL or compressed data URL) */
  avatarImage?: string | null;
}

export interface PlannerStorageData {
  version: 1;
  tasks: Task[];
  focusHistory: FocusSessionRecord[];
  settings: AppSettings;
  isDemoData: boolean;
  dismissedInstallPrompt: boolean;
}

export interface UndoToastState {
  id: string;
  message: string;
  tone?: "default" | "success" | "info";
  undoAction?: () => void;
}

export interface AreaMeta {
  id: LifeArea;
  numeral: string;
  label: string;
  shortLabel: string;
  subtitle: string;
  placeholderExample: string;
  accentHex: string;
  dotClass: string;
  softBgClass: string;
  textClass: string;
  borderClass: string;
  activePillClass: string;
  barClass: string;
}

export const LIFE_AREAS: DefaultLifeArea[] = [
  "casa",
  "trabajo",
  "estudios",
  "personal",
  "proyectos",
];

export const AREA_META: Record<string, AreaMeta> = {
  casa: {
    id: "casa",
    numeral: "01",
    label: "Quehaceres de la casa",
    shortLabel: "Casa",
    subtitle: "Orden, limpieza, compras y armonía en tu hogar",
    placeholderExample: "Ej. Ordenar cocina y lavar platos 15m",
    accentHex: "#D16D3A",
    dotClass: "bg-[#D16D3A]",
    softBgClass: "bg-[#F5E6DA] dark:bg-[#D16D3A]/20",
    textClass: "text-[#B55627] dark:text-[#E99B72]",
    borderClass: "border-[#E6CBB8] dark:border-[#D16D3A]/35",
    activePillClass: "bg-[#D16D3A] text-[#FFFDF9] border-[#D16D3A]",
    barClass: "bg-[#D16D3A]",
  },
  trabajo: {
    id: "trabajo",
    numeral: "02",
    label: "Trabajo",
    shortLabel: "Trabajo",
    subtitle: "Entregables, reuniones, pendientes y objetivos laborales",
    placeholderExample: "Ej. Revisar entregables del equipo 09:30 45m",
    accentHex: "#88583B",
    dotClass: "bg-[#88583B]",
    softBgClass: "bg-[#EFE3D8] dark:bg-[#88583B]/25",
    textClass: "text-[#6F452C] dark:text-[#D7B299]",
    borderClass: "border-[#DECAB9] dark:border-[#88583B]/40",
    activePillClass: "bg-[#88583B] text-[#FFFDF9] border-[#88583B]",
    barClass: "bg-[#88583B]",
  },
  estudios: {
    id: "estudios",
    numeral: "03",
    label: "Estudios",
    shortLabel: "Estudios",
    subtitle: "Clases, lecturas, práctica activa y entregas académicas",
    placeholderExample: "Ej. Repasar apuntes y resolver ejercicios 30m",
    accentHex: "#9A875E",
    dotClass: "bg-[#9A875E]",
    softBgClass: "bg-[#EFEAD9] dark:bg-[#A99872]/20",
    textClass: "text-[#6E5F3D] dark:text-[#D5C7A3]",
    borderClass: "border-[#DDD3B8] dark:border-[#A99872]/35",
    activePillClass: "bg-[#A99872] text-[#FFFDF9] border-[#A99872]",
    barClass: "bg-[#A99872]",
  },
  personal: {
    id: "personal",
    numeral: "04",
    label: "Vida personal",
    shortLabel: "Personal",
    subtitle: "Salud, ejercicio, descanso, familia y bienestar diario",
    placeholderExample: "Ej. Caminar 20 min, estirar e hidratarme",
    accentHex: "#6B7D5C",
    dotClass: "bg-[#6B7D5C]",
    softBgClass: "bg-[#E6ECE0] dark:bg-[#6B7D5C]/25",
    textClass: "text-[#4E5E41] dark:text-[#B9CAA9]",
    borderClass: "border-[#CBD7C1] dark:border-[#6B7D5C]/40",
    activePillClass: "bg-[#6B7D5C] text-[#FFFDF9] border-[#6B7D5C]",
    barClass: "bg-[#6B7D5C]",
  },
  proyectos: {
    id: "proyectos",
    numeral: "05",
    label: "Proyectos personales",
    shortLabel: "Proyectos",
    subtitle: "Ideas propias, desarrollo, creación y metas a futuro",
    placeholderExample: "Ej. Avanzar siguiente módulo de mi app 30m",
    accentHex: "#2A2927",
    dotClass: "bg-[#2A2927] dark:bg-[#E8DEC8]",
    softBgClass: "bg-[#E9E4DA] dark:bg-[#34302B]",
    textClass: "text-[#2A2927] dark:text-[#E8DEC8]",
    borderClass: "border-[#D5CEC0] dark:border-[#4A443D]",
    activePillClass:
      "bg-[#1E1E1C] text-[#FCF3E3] border-[#1E1E1C] dark:bg-[#FCF3E3] dark:text-[#1E1E1C]",
    barClass: "bg-[#1E1E1C] dark:bg-[#E8DEC8]",
  },
};

export const ENERGY_META: Record<
  EnergyLevel,
  { label: string; shortLabel: string }
> = {
  low: {
    label: "Ligera (≤15m)",
    shortLabel: "Ligera",
  },
  medium: {
    label: "Normal",
    shortLabel: "Normal",
  },
  high: {
    label: "Profunda",
    shortLabel: "Profunda",
  },
};

export const RECURRENCE_META: Record<RecurrenceRule, string> = {
  none: "Una vez",
  daily: "Cada día",
  weekdays: "Lun a Vie",
  weekly: "Semanal",
};

export const DURATION_PRESETS = [5, 15, 25, 45, 60, 90] as const;

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}
