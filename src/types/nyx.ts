export type OrbMode = "idle" | "listening" | "thinking" | "speaking";

export type LanguageMode = "auto" | "en-IN" | "hi-IN";

export type MemoryCategory = "preference" | "goal" | "task" | "context";

export interface MemoryItem {
  id: string;
  content: string;
  category: MemoryCategory;
  createdAt: number;
  updatedAt: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  language?: string;
}

export interface PendingAction {
  id: string;
  type: "google_calendar_create" | "youtube_create_playlist";
  title: string;
  description: string;
  payload: Record<string, string>;
}

export interface NyxSettings {
  wakeWordEnabled: boolean;
  languageMode: LanguageMode;
  voiceEnabled: boolean;
  lowResourceMode: boolean;
  micPermissionGranted: boolean;
  autoListenAfterReply: boolean;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Flashcard {
  front: string;
  back: string;
  topic: string;
}

export interface StudySession {
  id: string;
  subject: string;
  durationMinutes: number;
  completedAt: number;
}

export interface StudyReminder {
  id: string;
  title: string;
  time: string;
  active: boolean;
}

export interface RevisionPlanDay {
  day: string;
  focus: string;
  tasks: string[];
}
