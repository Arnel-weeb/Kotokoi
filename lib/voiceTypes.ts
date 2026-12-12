import { EnergyLevel, LifeArea, RecurrenceRule } from "./types";

export interface InterpretedVoiceTask {
  title: string;
  area: LifeArea;
  /** YYYY-MM-DD in local time, or null when unscheduled (Inbox) */
  scheduledDate: string | null;
  /** HH:mm in 24-hour format, or null when no specific time was mentioned */
  time: string | null;
  durationMin: number;
  energy?: EnergyLevel;
  recurrence?: RecurrenceRule;
  notes?: string;
  subtasks?: string[];
}

export interface TranscribeApiResponse {
  text: string;
  tasks: InterpretedVoiceTask[];
}
