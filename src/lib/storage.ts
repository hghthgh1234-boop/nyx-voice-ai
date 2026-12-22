import type {
  ChatMessage,
  MemoryItem,
  NyxSettings,
  StudyReminder,
  StudySession,
} from "@/types/nyx";

const KEYS = {
  MEMORIES: "nyx_memories_v1",
  HISTORY: "nyx_history_v1",
  SETTINGS: "nyx_settings_v1",
  STUDY_SESSIONS: "nyx_study_sessions_v1",
  STUDY_REMINDERS: "nyx_study_reminders_v1",
};

export const DEFAULT_SETTINGS: NyxSettings = {
  wakeWordEnabled: false,
  languageMode: "auto",
  voiceEnabled: true,
  lowResourceMode: false,
  micPermissionGranted: false,
  autoListenAfterReply: false,
};

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadMemories(): MemoryItem[] {
  if (typeof window === "undefined") return [];
  return safeParse<MemoryItem[]>(localStorage.getItem(KEYS.MEMORIES), []);
}

export function saveMemories(items: MemoryItem[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEYS.MEMORIES, JSON.stringify(items));
}

export function loadHistory(): ChatMessage[] {
  if (typeof window === "undefined") return [];
  return safeParse<ChatMessage[]>(localStorage.getItem(KEYS.HISTORY), []);
}

export function saveHistory(messages: ChatMessage[]): void {
  if (typeof window === "undefined") return;
  // Keep last 120 messages so localStorage stays lean on budget Android phones
  const trimmed = messages.slice(-120);
  localStorage.setItem(KEYS.HISTORY, JSON.stringify(trimmed));
}

export function loadSettings(): NyxSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  return {
    ...DEFAULT_SETTINGS,
    ...safeParse<Partial<NyxSettings>>(localStorage.getItem(KEYS.SETTINGS), {}),
  };
}

export function saveSettings(settings: NyxSettings): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
}

export function loadStudySessions(): StudySession[] {
  if (typeof window === "undefined") return [];
  return safeParse<StudySession[]>(localStorage.getItem(KEYS.STUDY_SESSIONS), []);
}

export function saveStudySessions(sessions: StudySession[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEYS.STUDY_SESSIONS, JSON.stringify(sessions.slice(-100)));
}

export function loadStudyReminders(): StudyReminder[] {
  if (typeof window === "undefined") return [];
  return safeParse<StudyReminder[]>(localStorage.getItem(KEYS.STUDY_REMINDERS), []);
}

export function saveStudyReminders(reminders: StudyReminder[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEYS.STUDY_REMINDERS, JSON.stringify(reminders));
}
