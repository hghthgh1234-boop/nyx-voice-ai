"use client";

import { useEffect, useState } from "react";
import {
  Calendar,
  Cpu,
  Globe,
  Mic,
  Settings,
  ShieldCheck,
  Sparkles,
  Unplug,
  Zap,
} from "lucide-react";
import { useNyx } from "@/lib/NyxProvider";
import type { LanguageMode } from "@/types/nyx";

interface HealthStatus {
  aiConfigured: boolean;
  elevenLabsConfigured: boolean;
  voiceId: string;
  googleOAuthConfigured: boolean;
}

export default function SettingsPage() {
  const { settings, updateSettings } = useNyx();
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthFailed, setHealthFailed] = useState(false);
  const [googleConnected, setGoogleConnected] = useState(false);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => {
        if (!r.ok) throw new Error("Failed");
        return r.json();
      })
      .then(setHealth)
      .catch(() => setHealthFailed(true));

    fetch("/api/google/status")
      .then((r) => (r.ok ? r.json() : { connected: false }))
      .then((d) => setGoogleConnected(Boolean(d.connected)))
      .catch(() => null);
  }, []);

  const requestMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      updateSettings({ micPermissionGranted: true });
    } catch {
      updateSettings({ micPermissionGranted: false });
    }
  };

  const disconnectGoogle = async () => {
    await fetch("/api/google/status", { method: "DELETE" });
    setGoogleConnected(false);
  };

  return (
    <main className="flex-1 px-4 pt-5 pb-6 space-y-4">
      <header className="flex items-center gap-2.5">
        <Settings className="h-5 w-5 text-cyan-400" />
        <h1 className="text-lg font-semibold tracking-wide text-cyan-100">
          System Settings
        </h1>
      </header>

      {/* Voice & Language */}
      <section className="rounded-2xl border border-indigo-500/30 bg-[#070b18] p-4 space-y-4">
        <h2 className="font-mono text-xs uppercase tracking-wider text-cyan-300 flex items-center gap-2">
          <Mic className="h-4 w-4" /> Voice &amp; Recognition
        </h2>

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm text-slate-100">Wake Phrase (&ldquo;Hey Nyx&rdquo;)</p>
            <p className="text-xs text-slate-400">
              Listen for &ldquo;Hey Nyx&rdquo; while the app is open
            </p>
          </div>
          <button
            type="button"
            onClick={() => updateSettings({ wakeWordEnabled: !settings.wakeWordEnabled })}
            className={`rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold cursor-pointer ${
              settings.wakeWordEnabled
                ? "bg-violet-500 text-white"
                : "border border-indigo-500/30 text-slate-400"
            }`}
          >
            {settings.wakeWordEnabled ? "ON" : "OFF"}
          </button>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm text-slate-100">Voice Replies (ElevenLabs)</p>
            <p className="text-xs text-slate-400">Stream spoken audio responses</p>
          </div>
          <button
            type="button"
            onClick={() => updateSettings({ voiceEnabled: !settings.voiceEnabled })}
            className={`rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold cursor-pointer ${
              settings.voiceEnabled
                ? "bg-cyan-500 text-slate-950"
                : "border border-indigo-500/30 text-slate-400"
            }`}
          >
            {settings.voiceEnabled ? "ON" : "MUTED"}
          </button>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-slate-400" />
            <div>
              <p className="text-sm text-slate-100">Language Mode</p>
              <p className="text-xs text-slate-400">English &amp; Hinglish support</p>
            </div>
          </div>
          <select
            value={settings.languageMode}
            onChange={(e) =>
              updateSettings({ languageMode: e.target.value as LanguageMode })
            }
            className="rounded-xl border border-indigo-500/30 bg-[#040610] px-3 py-1.5 text-xs text-cyan-200"
          >
            <option value="auto">Auto (EN / Hinglish)</option>
            <option value="en-IN">English</option>
            <option value="hi-IN">Hinglish / Hindi</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1 border-t border-indigo-500/20">
          <div>
            <p className="text-sm text-slate-100">Microphone Permission</p>
            <p className="text-xs text-slate-400">
              {settings.micPermissionGranted ? "Granted" : "Not granted yet"}
            </p>
          </div>
          <button
            type="button"
            onClick={requestMic}
            className="rounded-xl border border-cyan-400/40 bg-cyan-500/10 px-3 py-1.5 text-xs text-cyan-200 hover:bg-cyan-500/20 cursor-pointer"
          >
            {settings.micPermissionGranted ? "Re-verify Mic" : "Grant Mic"}
          </button>
        </div>
      </section>

      {/* Android Performance */}
      <section className="rounded-2xl border border-indigo-500/30 bg-[#070b18] p-4 space-y-3">
        <h2 className="font-mono text-xs uppercase tracking-wider text-violet-300 flex items-center gap-2">
          <Zap className="h-4 w-4" /> Budget Android Optimization
        </h2>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm text-slate-100">Low-Resource Animation Mode</p>
            <p className="text-xs text-slate-400">
              Reduces particle count and disables heavy backdrop blur
            </p>
          </div>
          <button
            type="button"
            onClick={() => updateSettings({ lowResourceMode: !settings.lowResourceMode })}
            className={`rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold cursor-pointer ${
              settings.lowResourceMode
                ? "bg-emerald-500 text-slate-950"
                : "border border-indigo-500/30 text-slate-400"
            }`}
          >
            {settings.lowResourceMode ? "ECO ON" : "STANDARD"}
          </button>
        </div>
      </section>

      {/* Google OAuth Integration */}
      <section className="rounded-2xl border border-indigo-500/30 bg-[#070b18] p-4 space-y-3">
        <h2 className="font-mono text-xs uppercase tracking-wider text-cyan-300 flex items-center gap-2">
          <Calendar className="h-4 w-4" /> Google Calendar &amp; YouTube
        </h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          Optional authorized OAuth access. NYX always requires your explicit confirmation before creating events or playlists.
        </p>
        {googleConnected ? (
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs text-emerald-300 font-mono">
              <ShieldCheck className="h-4 w-4" /> Connected via OAuth
            </span>
            <button
              type="button"
              onClick={disconnectGoogle}
              className="flex items-center gap-1.5 rounded-xl border border-rose-500/40 px-3 py-1.5 text-xs text-rose-200 cursor-pointer"
            >
              <Unplug className="h-3.5 w-3.5" /> Disconnect
            </button>
          </div>
        ) : (
          <a
            href="/api/google/auth"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Connect Google Account
          </a>
        )}
      </section>

      {/* Server Environment Diagnostics */}
      <section className="rounded-2xl border border-indigo-500/30 bg-[#070b18] p-4 space-y-2.5">
        <h2 className="font-mono text-xs uppercase tracking-wider text-slate-300 flex items-center gap-2">
          <Cpu className="h-4 w-4" /> Server Environment Status
        </h2>
        {health ? (
          <div className="space-y-1.5 font-mono text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">AI_API_KEY</span>
              <span className={health.aiConfigured ? "text-emerald-300" : "text-amber-300"}>
                {health.aiConfigured ? "CONFIGURED" : "MISSING"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">ELEVENLABS_API_KEY</span>
              <span
                className={
                  health.elevenLabsConfigured ? "text-emerald-300" : "text-amber-300"
                }
              >
                {health.elevenLabsConfigured ? "CONFIGURED" : "FALLBACK MODE"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">ELEVENLABS_VOICE_ID</span>
              <span className="text-cyan-300">{health.voiceId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">GOOGLE_OAUTH</span>
              <span
                className={
                  health.googleOAuthConfigured ? "text-emerald-300" : "text-slate-500"
                }
              >
                {health.googleOAuthConfigured ? "CONFIGURED" : "OPTIONAL / NOT SET"}
              </span>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            {healthFailed ? "Server status unavailable." : "Checking server status..."}
          </p>
        )}
      </section>
    </main>
  );
}
