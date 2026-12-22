"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Keyboard,
  Mic,
  MicOff,
  Send,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";
import { HolographicOrb } from "@/components/HolographicOrb";
import { useNyx } from "@/lib/NyxProvider";
import { useVoiceAssistant } from "@/lib/useVoiceAssistant";
import type { LanguageMode, MemoryCategory, PendingAction } from "@/types/nyx";

const QUICK_PROMPTS = [
  "Explain CRISPR in simple terms",
  "How does quantum tunneling work?",
  "Yaar, physics revise karne ka plan bana do",
  "Quiz me on cell biology",
];

export default function HomePage() {
  const { memories, addMemory, history, addMessage, settings, updateSettings } = useNyx();
  const [textInput, setTextInput] = useState("");
  const [showTextInput, setShowTextInput] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [actionStatus, setActionStatus] = useState<string | null>(null);
  const [showMicPrompt, setShowMicPrompt] = useState(false);

  const speakRef = useRef<(text: string) => Promise<void>>(async () => {});
  const setModeRef = useRef<(m: "idle" | "listening" | "thinking" | "speaking") => void>(() => {});

  const handleUserPrompt = useCallback(
    async (promptText: string) => {
      const trimmed = promptText.trim();
      if (!trimmed) return;

      addMessage({ role: "user", content: trimmed });

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: trimmed,
            history: history.slice(-10).map((m) => ({
              role: m.role,
              content: m.content,
            })),
            memories,
            languageMode: settings.languageMode,
          }),
        });

        const data = (await res.json()) as {
          reply?: string;
          newMemories?: Array<{ content: string; category: MemoryCategory }>;
          pendingAction?: PendingAction | null;
          error?: string;
          details?: string;
        };

        const reply =
          data.reply ||
          (data.error
            ? `${data.error}${data.details ? ` (${data.details.slice(0, 120)})` : ""}`
            : "Signal interference. Try saying that again.");
        addMessage({ role: "assistant", content: reply });

        if (data.newMemories?.length) {
          for (const mem of data.newMemories) {
            if (mem.content) addMemory(mem.content, mem.category || "context");
          }
        }

        if (data.pendingAction) {
          setPendingAction(data.pendingAction);
          setActionStatus(null);
        }

        await speakRef.current(reply);
      } catch {
        const errReply = "Connection dropped before my neural core could answer.";
        addMessage({ role: "assistant", content: errReply });
        setModeRef.current("idle");
      }
    },
    [addMemory, addMessage, history, memories, settings.languageMode]
  );

  const {
    mode,
    setMode,
    audioLevel,
    interimText,
    speechSupported,
    micError,
    setMicError,
    ttsProvider,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  } = useVoiceAssistant({
    languageMode: settings.languageMode,
    wakeWordEnabled: settings.wakeWordEnabled,
    voiceEnabled: settings.voiceEnabled,
    onTranscriptReady: handleUserPrompt,
    onPermissionChange: (granted) => updateSettings({ micPermissionGranted: granted }),
  });

  useEffect(() => {
    speakRef.current = speak;
    setModeRef.current = setMode;
  }, [speak, setMode]);

  const handleMicPress = () => {
    if (mode === "speaking") {
      stopSpeaking();
      return;
    }
    if (mode === "listening") {
      stopListening();
      return;
    }
    if (!settings.micPermissionGranted) {
      setShowMicPrompt(true);
      return;
    }
    startListening();
  };

  const confirmMicPermission = async () => {
    setShowMicPrompt(false);
    await startListening();
  };

  const handleTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim() || mode === "thinking") return;
    const msg = textInput;
    setTextInput("");
    setMode("thinking");
    await handleUserPrompt(msg);
  };

  const cycleLanguage = () => {
    const order: LanguageMode[] = ["auto", "en-IN", "hi-IN"];
    const next = order[(order.indexOf(settings.languageMode) + 1) % order.length];
    updateSettings({ languageMode: next });
  };

  const executePendingAction = async () => {
    if (!pendingAction) return;
    setActionStatus("Executing...");
    try {
      const endpoint =
        pendingAction.type === "google_calendar_create"
          ? "/api/google/calendar"
          : "/api/google/youtube";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pendingAction.payload),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (res.ok && data.ok) {
        setActionStatus(data.message || "Action completed.");
        setTimeout(() => {
          setPendingAction(null);
          setActionStatus(null);
        }, 2000);
      } else {
        setActionStatus(data.error || "Connect Google in Settings first.");
      }
    } catch {
      setActionStatus("Failed to reach Google integration endpoint.");
    }
  };

  const lastMessages = history.slice(-2);

  return (
    <main className="flex flex-1 flex-col justify-between px-4 pt-3 pb-4">
      {/* Top Status Bar */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/30 bg-indigo-950/60 shadow-[0_0_12px_rgba(0,212,255,0.2)]">
            <Sparkles className="h-4 w-4 text-cyan-300" />
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-[0.18em] text-cyan-100">NYX</h1>
            <p className="font-mono text-[10px] text-slate-400">
              {ttsProvider === "elevenlabs" ? "ELEVENLABS STREAM" : "LOCAL SYNTH"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={cycleLanguage}
            className="rounded-full border border-indigo-500/30 bg-indigo-950/40 px-2.5 py-1 font-mono text-[11px] text-cyan-200 hover:border-cyan-400/50 transition-colors cursor-pointer"
          >
            {settings.languageMode === "auto"
              ? "AUTO EN/HI"
              : settings.languageMode === "hi-IN"
              ? "HINGLISH"
              : "ENGLISH"}
          </button>

          <button
            type="button"
            onClick={() => updateSettings({ wakeWordEnabled: !settings.wakeWordEnabled })}
            className={`rounded-full border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
              settings.wakeWordEnabled
                ? "border-violet-400/60 bg-violet-500/20 text-violet-200 shadow-[0_0_12px_rgba(168,85,247,0.3)]"
                : "border-indigo-500/30 bg-indigo-950/40 text-slate-400"
            }`}
          >
            {settings.wakeWordEnabled ? "HEY NYX: ON" : "HEY NYX: OFF"}
          </button>

          <button
            type="button"
            aria-label={settings.voiceEnabled ? "Mute voice" : "Unmute voice"}
            onClick={() => updateSettings({ voiceEnabled: !settings.voiceEnabled })}
            className="rounded-full border border-indigo-500/30 bg-indigo-950/40 p-1.5 text-cyan-200 hover:border-cyan-400/50 cursor-pointer"
          >
            {settings.voiceEnabled ? (
              <Volume2 className="h-4 w-4 text-cyan-300" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" />
            )}
          </button>
        </div>
      </header>

      {/* Center Holographic Orb */}
      <section className="my-2 flex flex-col items-center justify-center">
        <HolographicOrb
          mode={mode}
          audioLevel={audioLevel}
          lowResourceMode={settings.lowResourceMode}
          onClick={handleMicPress}
        />

        {/* Interim live speech transcript */}
        {interimText && (
          <p className="mt-3 max-w-md rounded-xl border border-cyan-500/30 bg-cyan-950/30 px-4 py-2 text-center text-sm text-cyan-100">
            &ldquo;{interimText}&rdquo;
          </p>
        )}

        {/* Explicit Mic Permission Modal */}
        {showMicPrompt && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-sm rounded-2xl border border-cyan-400/40 bg-[#090b1a] p-5 shadow-[0_0_35px_rgba(0,212,255,0.25)]">
              <div className="flex items-start gap-3">
                <ShieldAlert className="h-5 w-5 shrink-0 text-cyan-400 mt-0.5" />
                <div className="flex-1">
                  <h2 className="text-sm font-semibold text-cyan-100">
                    Microphone Access Required
                  </h2>
                  <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                    NYX needs explicit permission to listen for your voice and &ldquo;Hey Nyx&rdquo; wake phrase. Audio is processed only when active.
                  </p>
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={confirmMicPermission}
                      className="rounded-xl bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 cursor-pointer"
                    >
                      Allow Microphone
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowMicPrompt(false)}
                      className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Mic Error Notice */}
        {micError && (
          <div className="mt-3 flex w-full max-w-md items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-950/30 px-3.5 py-2 text-xs text-rose-200">
            <span>{micError}</span>
            <button
              type="button"
              onClick={() => setMicError(null)}
              className="text-rose-300 hover:text-white cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Google Action Confirmation Gate */}
        {pendingAction && (
          <div className="mt-3 w-full max-w-md rounded-2xl border border-violet-400/50 bg-[#0d0a1f]/95 p-4 shadow-[0_0_24px_rgba(168,85,247,0.25)]">
            <p className="font-mono text-[10px] uppercase tracking-widest text-violet-300">
              Confirmation Required
            </p>
            <h3 className="mt-1 text-sm font-semibold text-white">
              {pendingAction.title}
            </h3>
            <p className="mt-1 text-xs text-slate-300">{pendingAction.description}</p>
            {actionStatus && (
              <p className="mt-2 font-mono text-xs text-cyan-300">{actionStatus}</p>
            )}
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={executePendingAction}
                className="flex items-center gap-1.5 rounded-xl bg-violet-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-400 cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Confirm & Execute
              </button>
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="flex items-center gap-1.5 rounded-xl border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                <XCircle className="h-3.5 w-3.5" />
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Conversation Preview & Controls */}
      <section className="space-y-3">
        {lastMessages.length > 0 ? (
          <div className="space-y-2">
            {lastMessages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-2xl border px-3.5 py-2.5 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "ml-8 border-indigo-500/25 bg-indigo-950/35 text-slate-200"
                    : "mr-4 border-cyan-500/25 bg-[#070b1a]/85 text-cyan-50 shadow-[0_0_20px_rgba(0,212,255,0.06)]"
                }`}
              >
                <span className="mr-2 font-mono text-[10px] uppercase tracking-wider text-cyan-400">
                  {msg.role === "user" ? "You" : "Nyx"}
                </span>
                {msg.content}
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap justify-center gap-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => {
                  setMode("thinking");
                  handleUserPrompt(q);
                }}
                className="rounded-full border border-indigo-500/30 bg-indigo-950/30 px-3 py-1.5 text-xs text-cyan-100/90 hover:border-cyan-400/50 hover:bg-cyan-500/10 transition-colors cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Optional Text Input Bar */}
        {(showTextInput || !speechSupported) && (
          <form onSubmit={handleTextSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Ask Nyx in English or Hinglish..."
              className="flex-1 rounded-2xl border border-indigo-500/30 bg-[#080b18] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!textInput.trim() || mode === "thinking"}
              aria-label="Send message"
              className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-500 text-slate-950 hover:bg-cyan-400 disabled:opacity-40 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        )}

        {/* Large Android Microphone Button + Keyboard Toggle */}
        <div className="flex items-center justify-center gap-5 pt-1">
          <button
            type="button"
            onClick={() => setShowTextInput((v) => !v)}
            aria-label="Toggle text input"
            className="flex h-12 w-12 items-center justify-center rounded-full border border-indigo-500/30 bg-indigo-950/40 text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200 cursor-pointer"
          >
            <Keyboard className="h-5 w-5" />
          </button>

          <button
            type="button"
            id="nyx-mic-button"
            onClick={handleMicPress}
            aria-label={mode === "listening" ? "Stop listening" : "Start listening"}
            className={`relative flex h-20 w-20 items-center justify-center rounded-full border-2 transition-all active:scale-95 cursor-pointer ${
              mode === "listening"
                ? "border-cyan-300 bg-cyan-500/25 text-cyan-200 shadow-[0_0_35px_rgba(0,212,255,0.6)]"
                : mode === "speaking"
                ? "border-violet-400 bg-violet-500/25 text-violet-200 shadow-[0_0_35px_rgba(168,85,247,0.5)]"
                : "border-cyan-400/50 bg-gradient-to-br from-indigo-900/80 to-violet-900/80 text-cyan-200 shadow-[0_0_24px_rgba(0,212,255,0.3)] hover:border-cyan-300"
            }`}
          >
            {mode === "listening" ? (
              <MicOff className="h-8 w-8" />
            ) : (
              <Mic className="h-8 w-8" />
            )}
          </button>

          <div className="h-12 w-12 flex items-center justify-center font-mono text-[10px] text-slate-500">
            {memories.length} MEM
          </div>
        </div>
      </section>
    </main>
  );
}
