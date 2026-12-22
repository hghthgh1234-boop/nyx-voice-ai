"use client";

import { useEffect, useRef } from "react";
import type { OrbMode } from "@/types/nyx";

interface HolographicOrbProps {
  mode: OrbMode;
  audioLevel: number; // 0 to 1
  lowResourceMode?: boolean;
  onClick?: () => void;
}

interface Particle {
  angle: number;
  radius: number;
  speed: number;
  size: number;
  hue: "cyan" | "violet" | "indigo";
  alpha: number;
}

export function HolographicOrb({
  mode,
  audioLevel,
  lowResourceMode = false,
  onClick,
}: HolographicOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef<OrbMode>(mode);
  const levelRef = useRef<number>(audioLevel);
  const lowResRef = useRef<boolean>(lowResourceMode);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    levelRef.current = audioLevel;
  }, [audioLevel]);

  useEffect(() => {
    lowResRef.current = lowResourceMode;
  }, [lowResourceMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, lowResRef.current ? 1 : 1.5);
    const size = 280;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const particleCount = lowResRef.current ? 12 : 28;
    const particles: Particle[] = Array.from({ length: particleCount }, (_, i) => ({
      angle: (Math.PI * 2 * i) / particleCount,
      radius: 74 + (i % 4) * 12,
      speed: (0.004 + (i % 5) * 0.0018) * (i % 2 === 0 ? 1 : -1),
      size: 1.4 + (i % 3) * 0.7,
      hue: i % 3 === 0 ? "cyan" : i % 3 === 1 ? "violet" : "indigo",
      alpha: 0.45 + (i % 4) * 0.14,
    }));

    let animId = 0;
    let tick = 0;

    const render = () => {
      tick += 1;
      const currentMode = modeRef.current;
      const level = Math.min(1, Math.max(0, levelRef.current));
      const isLow = lowResRef.current;

      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;

      // Sound-reactive wave ring for listening & speaking
      if (currentMode === "listening" || currentMode === "speaking") {
        const waveBars = isLow ? 24 : 44;
        const baseRadius = 68 + level * 10;
        ctx.save();
        for (let i = 0; i < waveBars; i++) {
          const theta = (Math.PI * 2 * i) / waveBars + tick * 0.015;
          const harmonic =
            Math.sin(i * 0.7 + tick * (currentMode === "speaking" ? 0.22 : 0.14)) * 0.5 + 0.5;
          const barLen = 4 + level * 26 * harmonic + (currentMode === "speaking" ? 5 : 2);

          const x1 = cx + Math.cos(theta) * baseRadius;
          const y1 = cy + Math.sin(theta) * baseRadius;
          const x2 = cx + Math.cos(theta) * (baseRadius + barLen);
          const y2 = cy + Math.sin(theta) * (baseRadius + barLen);

          ctx.strokeStyle =
            currentMode === "speaking"
              ? `rgba(168, 85, 247, ${0.45 + level * 0.5})`
              : `rgba(0, 212, 255, ${0.45 + level * 0.5})`;
          ctx.lineWidth = 2;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Thinking neural nodes & arcs
      if (currentMode === "thinking") {
        ctx.save();
        const nodes = 6;
        for (let i = 0; i < nodes; i++) {
          const a1 = (Math.PI * 2 * i) / nodes + tick * 0.04;
          const a2 = (Math.PI * 2 * ((i + 2) % nodes)) / nodes + tick * 0.04;
          const r = 46 + Math.sin(tick * 0.08 + i) * 6;
          const x1 = cx + Math.cos(a1) * r;
          const y1 = cy + Math.sin(a1) * r;
          const x2 = cx + Math.cos(a2) * r;
          const y2 = cy + Math.sin(a2) * r;

          ctx.strokeStyle = "rgba(168, 85, 247, 0.45)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          ctx.fillStyle = i % 2 === 0 ? "rgba(0, 212, 255, 0.9)" : "rgba(168, 85, 247, 0.9)";
          ctx.beginPath();
          ctx.arc(x1, y1, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Orbiting holographic particles
      for (const p of particles) {
        const speedMult =
          currentMode === "thinking"
            ? 2.4
            : currentMode === "speaking"
            ? 1.8 + level
            : currentMode === "listening"
            ? 1.4
            : 0.7;

        p.angle += p.speed * speedMult;
        const rPulse =
          p.radius +
          Math.sin(tick * 0.03 + p.angle * 2) * 3 +
          (currentMode === "speaking" || currentMode === "listening" ? level * 12 : 0);

        const px = cx + Math.cos(p.angle) * rPulse;
        const py = cy + Math.sin(p.angle) * rPulse;

        ctx.fillStyle =
          p.hue === "cyan"
            ? `rgba(0, 212, 255, ${p.alpha})`
            : p.hue === "violet"
            ? `rgba(168, 85, 247, ${p.alpha})`
            : `rgba(99, 102, 241, ${p.alpha})`;

        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  const modeLabel: Record<OrbMode, string> = {
    idle: "STANDBY · READY",
    listening: "LISTENING · AUDIO STREAM",
    thinking: "PROCESSING · NEURAL CORE",
    speaking: "SPEAKING · VOICE SYNTH",
  };

  const coreGlowClass =
    mode === "speaking"
      ? "shadow-[0_0_65px_rgba(168,85,247,0.65),inset_0_0_32px_rgba(0,212,255,0.6)]"
      : mode === "listening"
      ? "shadow-[0_0_65px_rgba(0,212,255,0.7),inset_0_0_30px_rgba(56,189,248,0.6)]"
      : mode === "thinking"
      ? "shadow-[0_0_55px_rgba(139,92,246,0.65),inset_0_0_28px_rgba(99,102,241,0.7)]"
      : "shadow-[0_0_40px_rgba(56,189,248,0.35),inset_0_0_24px_rgba(139,92,246,0.4)]";

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      <button
        type="button"
        onClick={onClick}
        aria-label={`Nyx holographic orb, current mode ${mode}`}
        className="relative flex h-[280px] w-[280px] items-center justify-center rounded-full focus:outline-none group cursor-pointer"
      >
        {/* Outer rotating energy ring */}
        <div
          className={`absolute inset-4 rounded-full border border-cyan-400/25 border-t-cyan-400/80 border-r-violet-400/50 ${
            mode === "thinking" ? "animate-nyx-spin-fast" : "animate-nyx-spin"
          }`}
        />

        {/* Counter-rotating inner energy ring */}
        <div
          className={`absolute inset-9 rounded-full border border-violet-500/25 border-b-violet-400/80 border-l-indigo-400/60 animate-nyx-spin-reverse`}
        />

        {/* Canvas particles & audio-reactive visualizer */}
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 h-[280px] w-[280px]"
        />

        {/* Holographic Core */}
        <div
          style={{
            transform: `scale(${
              mode === "listening" || mode === "speaking" ? 1 + audioLevel * 0.14 : 1
            })`,
          }}
          className={`relative flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-indigo-950 via-[#0d1230] to-violet-950 border border-cyan-300/40 transition-transform duration-150 ${coreGlowClass} ${
            mode === "thinking"
              ? "animate-nyx-neural"
              : mode === "idle"
              ? "animate-nyx-breathe"
              : ""
          }`}
        >
          {/* Inner plasma sheen */}
          <div className="absolute inset-2 rounded-full bg-gradient-to-tr from-cyan-500/25 via-transparent to-violet-500/35" />
          <div className="h-10 w-10 rounded-full bg-gradient-to-br from-cyan-300/80 to-violet-400/80 blur-[2px] opacity-80 group-hover:opacity-100 transition-opacity" />
          <span className="absolute font-mono text-[10px] font-semibold tracking-[0.25em] text-cyan-100/90">
            NYX
          </span>
        </div>
      </button>

      {/* Mode status pill */}
      <div className="mt-1 flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-950/40 px-3.5 py-1 text-[11px] font-mono tracking-widest text-cyan-200/90">
        <span
          className={`h-2 w-2 rounded-full ${
            mode === "listening"
              ? "bg-cyan-400 shadow-[0_0_8px_#00d4ff]"
              : mode === "speaking"
              ? "bg-violet-400 shadow-[0_0_8px_#a855f7]"
              : mode === "thinking"
              ? "bg-indigo-400 animate-pulse"
              : "bg-cyan-500/60"
          }`}
        />
        <span>{modeLabel[mode]}</span>
      </div>
    </div>
  );
}
