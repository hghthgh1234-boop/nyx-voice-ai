"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import type {
  ChatMessage,
  MemoryCategory,
  MemoryItem,
  NyxSettings,
} from "@/types/nyx";
import {
  DEFAULT_SETTINGS,
  loadHistory,
  loadMemories,
  loadSettings,
  saveHistory,
  saveMemories,
  saveSettings,
} from "@/lib/storage";

interface NyxContextValue {
  memories: MemoryItem[];
  addMemory: (content: string, category: MemoryCategory) => void;
  updateMemory: (id: string, content: string, category: MemoryCategory) => void;
  deleteMemory: (id: string) => void;
  clearMemories: () => void;

  history: ChatMessage[];
  addMessage: (msg: Omit<ChatMessage, "id" | "timestamp">) => ChatMessage;
  clearHistory: () => void;

  settings: NyxSettings;
  updateSettings: (patch: Partial<NyxSettings>) => void;
}

const NyxContext = createContext<NyxContextValue | null>(null);

export function NyxProvider({ children }: { children: React.ReactNode }) {
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [settings, setSettings] = useState<NyxSettings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      setMemories(loadMemories());
      setHistory(loadHistory());
      setSettings(loadSettings());
      setHydrated(true);
    });

    // Register PWA Service Worker
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore registration errors in unsupported/dev environments
      });
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (settings.lowResourceMode) {
      document.documentElement.classList.add("low-resource");
    } else {
      document.documentElement.classList.remove("low-resource");
    }
  }, [settings.lowResourceMode, hydrated]);

  const addMemory = useCallback((content: string, category: MemoryCategory) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    setMemories((prev) => {
      // Avoid exact duplicate memory strings
      if (prev.some((m) => m.content.toLowerCase() === trimmed.toLowerCase())) {
        return prev;
      }
      const now = Date.now();
      const next: MemoryItem[] = [
        {
          id: crypto.randomUUID(),
          content: trimmed,
          category,
          createdAt: now,
          updatedAt: now,
        },
        ...prev,
      ];
      saveMemories(next);
      return next;
    });
  }, []);

  const updateMemory = useCallback(
    (id: string, content: string, category: MemoryCategory) => {
      setMemories((prev) => {
        const next = prev.map((m) =>
          m.id === id ? { ...m, content: content.trim(), category, updatedAt: Date.now() } : m
        );
        saveMemories(next);
        return next;
      });
    },
    []
  );

  const deleteMemory = useCallback((id: string) => {
    setMemories((prev) => {
      const next = prev.filter((m) => m.id !== id);
      saveMemories(next);
      return next;
    });
  }, []);

  const clearMemories = useCallback(() => {
    setMemories([]);
    saveMemories([]);
  }, []);

  const addMessage = useCallback(
    (msg: Omit<ChatMessage, "id" | "timestamp">): ChatMessage => {
      const full: ChatMessage = {
        ...msg,
        id: crypto.randomUUID(),
        timestamp: Date.now(),
      };
      setHistory((prev) => {
        const next = [...prev, full];
        saveHistory(next);
        return next;
      });
      return full;
    },
    []
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    saveHistory([]);
  }, []);

  const updateSettings = useCallback((patch: Partial<NyxSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  return (
    <NyxContext.Provider
      value={{
        memories,
        addMemory,
        updateMemory,
        deleteMemory,
        clearMemories,
        history,
        addMessage,
        clearHistory,
        settings,
        updateSettings,
      }}
    >
      {children}
    </NyxContext.Provider>
  );
}

export function useNyx() {
  const ctx = useContext(NyxContext);
  if (!ctx) throw new Error("useNyx must be used inside NyxProvider");
  return ctx;
}
