"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LanguageMode, OrbMode } from "@/types/nyx";

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface UseVoiceAssistantOptions {
  languageMode: LanguageMode;
  wakeWordEnabled: boolean;
  voiceEnabled: boolean;
  onTranscriptReady: (text: string) => void;
  onPermissionChange?: (granted: boolean) => void;
}

const WAKE_REGEX = /\b(hey\s*nyx|hey\s*nicks|hey\s*nix|ok\s*nyx)\b/i;

export function useVoiceAssistant({
  languageMode,
  wakeWordEnabled,
  voiceEnabled,
  onTranscriptReady,
  onPermissionChange,
}: UseVoiceAssistantOptions) {
  const [mode, setMode] = useState<OrbMode>("idle");
  const [audioLevel, setAudioLevel] = useState(0);
  const [interimText, setInterimText] = useState("");
  const [speechSupported, setSpeechSupported] = useState(true);
  const [micError, setMicError] = useState<string | null>(null);
  const [ttsProvider, setTtsProvider] = useState<"elevenlabs" | "browser">("elevenlabs");

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const wakeRecRef = useRef<SpeechRecognitionLike | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const analyserRafRef = useRef<number>(0);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  const modeRef = useRef<OrbMode>("idle");
  const onTranscriptRef = useRef(onTranscriptReady);

  useEffect(() => {
    onTranscriptRef.current = onTranscriptReady;
  }, [onTranscriptReady]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const SR =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    queueMicrotask(() => {
      setSpeechSupported(Boolean(SR));
    });
  }, []);

  const getRecognitionCtor = useCallback((): (new () => SpeechRecognitionLike) | null => {
    if (typeof window === "undefined") return null;
    const w = window as unknown as Record<string, unknown>;
    return (w.SpeechRecognition || w.webkitSpeechRecognition || null) as
      | (new () => SpeechRecognitionLike)
      | null;
  }, []);

  const getLangTag = useCallback((lang: LanguageMode): string => {
    if (lang === "hi-IN") return "hi-IN";
    return "en-IN";
  }, []);

  const playWakeChime = useCallback(() => {
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = audioCtxRef.current || new Ctx();
      audioCtxRef.current = ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.26);
    } catch {
      // Ignore chime errors
    }
  }, []);

  const stopAudioMeter = useCallback(() => {
    if (analyserRafRef.current) {
      cancelAnimationFrame(analyserRafRef.current);
      analyserRafRef.current = 0;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const startMicMeter = useCallback(async (): Promise<boolean> => {
    try {
      setMicError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      onPermissionChange?.(true);

      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = audioCtxRef.current || new Ctx();
      audioCtxRef.current = ctx;
      if (ctx.state === "suspended") await ctx.resume();

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length / 180;
        setAudioLevel(Math.min(1, avg));
        analyserRafRef.current = requestAnimationFrame(tick);
      };
      tick();
      return true;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Microphone permission denied";
      setMicError(msg);
      onPermissionChange?.(false);
      return false;
    }
  }, [onPermissionChange]);

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore
    }
    recognitionRef.current = null;
    stopAudioMeter();
    setInterimText("");
    if (modeRef.current === "listening") {
      setMode("idle");
    }
  }, [stopAudioMeter]);

  const startListening = useCallback(async () => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setMicError("Web Speech API is not supported in this browser. Use text input below.");
      return;
    }

    // Stop wake-word listener temporarily to avoid mic contention on Android
    try {
      wakeRecRef.current?.abort();
    } catch {
      // Ignore
    }

    // Cancel any ongoing speech playback
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    const micOk = await startMicMeter();
    if (!micOk) return;

    const rec = new Ctor();
    rec.lang = getLangTag(languageMode);
    rec.continuous = false;
    rec.interimResults = true;

    let finalTranscript = "";

    rec.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const text = res[0]?.transcript || "";
        if (res.isFinal) {
          finalTranscript += text + " ";
        } else {
          interim += text;
        }
      }
      setInterimText((finalTranscript + interim).trim());
    };

    rec.onerror = (event) => {
      if (event.error !== "no-speech" && event.error !== "aborted") {
        setMicError(`Speech recognition error: ${event.error}`);
      }
      stopListening();
    };

    rec.onend = () => {
      stopAudioMeter();
      recognitionRef.current = null;
      const cleaned = finalTranscript.trim();
      setInterimText("");
      if (cleaned) {
        setMode("thinking");
        onTranscriptRef.current(cleaned);
      } else {
        setMode("idle");
      }
    };

    recognitionRef.current = rec;
    setMode("listening");
    try {
      rec.start();
    } catch {
      stopListening();
    }
  }, [getLangTag, getRecognitionCtor, languageMode, startMicMeter, stopAudioMeter, stopListening]);

  const speak = useCallback(
    async (text: string) => {
      if (!voiceEnabled || !text.trim()) {
        setMode("idle");
        return;
      }

      setMode("speaking");

      // Try ElevenLabs streaming endpoint first
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });

        if (res.ok && res.headers.get("content-type")?.includes("audio")) {
          setTtsProvider("elevenlabs");
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const audio = new Audio(url);
          currentAudioRef.current = audio;

          // Subtle simulated/analyser envelope for speaking orb
          let pulseRaf = 0;
          const animateVoice = () => {
            if (!currentAudioRef.current || currentAudioRef.current.paused) {
              setAudioLevel(0);
              return;
            }
            const t = performance.now() * 0.012;
            setAudioLevel(0.35 + Math.abs(Math.sin(t) * Math.cos(t * 0.7)) * 0.55);
            pulseRaf = requestAnimationFrame(animateVoice);
          };

          audio.onplay = () => {
            animateVoice();
          };

          await new Promise<void>((resolve) => {
            audio.onended = () => {
              cancelAnimationFrame(pulseRaf);
              URL.revokeObjectURL(url);
              currentAudioRef.current = null;
              setAudioLevel(0);
              setMode("idle");
              resolve();
            };
            audio.onerror = () => {
              cancelAnimationFrame(pulseRaf);
              URL.revokeObjectURL(url);
              currentAudioRef.current = null;
              setAudioLevel(0);
              setMode("idle");
              resolve();
            };
            audio.play().catch(() => {
              setMode("idle");
              resolve();
            });
          });
          return;
        }
      } catch {
        // Fall back to browser speechSynthesis
      }

      // Browser SpeechSynthesis fallback
      setTtsProvider("browser");
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = getLangTag(languageMode);
        utter.rate = 1.02;
        utter.pitch = 1.04;

        let synthTimer: ReturnType<typeof setInterval> | null = null;
        utter.onstart = () => {
          synthTimer = setInterval(() => {
            setAudioLevel(0.25 + Math.random() * 0.55);
          }, 90);
        };
        utter.onend = () => {
          if (synthTimer) clearInterval(synthTimer);
          setAudioLevel(0);
          setMode("idle");
        };
        utter.onerror = () => {
          if (synthTimer) clearInterval(synthTimer);
          setAudioLevel(0);
          setMode("idle");
        };
        window.speechSynthesis.speak(utter);
      } else {
        setMode("idle");
      }
    },
    [getLangTag, languageMode, voiceEnabled]
  );

  // Wake phrase listener ("Hey Nyx") when app is open and idle
  useEffect(() => {
    if (!wakeWordEnabled || mode !== "idle") {
      try {
        wakeRecRef.current?.abort();
      } catch {
        // Ignore
      }
      wakeRecRef.current = null;
      return;
    }

    const Ctor = getRecognitionCtor();
    if (!Ctor) return;

    let cancelled = false;
    const wakeRec = new Ctor();
    wakeRec.lang = getLangTag(languageMode);
    wakeRec.continuous = true;
    wakeRec.interimResults = true;

    wakeRec.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0]?.transcript || "";
        if (WAKE_REGEX.test(transcript)) {
          const afterWake = transcript.split(WAKE_REGEX).pop()?.trim();
          playWakeChime();
          wakeRec.abort();
          if (afterWake && afterWake.length > 3 && event.results[i].isFinal) {
            setMode("thinking");
            onTranscriptRef.current(afterWake);
          } else {
            startListening();
          }
          break;
        }
      }
    };

    wakeRec.onend = () => {
      if (!cancelled && wakeWordEnabled && modeRef.current === "idle") {
        setTimeout(() => {
          try {
            wakeRec.start();
          } catch {
            // Ignore restart race
          }
        }, 400);
      }
    };

    wakeRecRef.current = wakeRec;
    try {
      wakeRec.start();
    } catch {
      // Ignore if mic permission not yet granted
    }

    return () => {
      cancelled = true;
      try {
        wakeRec.abort();
      } catch {
        // Ignore
      }
      wakeRecRef.current = null;
    };
  }, [getLangTag, getRecognitionCtor, languageMode, mode, playWakeChime, startListening, wakeWordEnabled]);

  const stopSpeaking = useCallback(() => {
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setAudioLevel(0);
    setMode("idle");
  }, []);

  return {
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
  };
}
