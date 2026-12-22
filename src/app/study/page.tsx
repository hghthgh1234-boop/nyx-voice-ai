"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Layers,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
} from "lucide-react";
import {
  loadStudyReminders,
  loadStudySessions,
  saveStudyReminders,
  saveStudySessions,
} from "@/lib/storage";
import type {
  Flashcard,
  QuizQuestion,
  RevisionPlanDay,
  StudyReminder,
  StudySession,
} from "@/types/nyx";

type StudyTab = "learn" | "timer" | "reminders";

export default function StudyPage() {
  const [tab, setTab] = useState<StudyTab>("learn");

  // AI Study Generator State
  const [topic, setTopic] = useState("");
  const [genMode, setGenMode] = useState<"explain" | "quiz" | "flashcards" | "plan">("explain");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [explanation, setExplanation] = useState<{ explanation: string; keyPoints: string[] } | null>(null);
  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [flippedIdx, setFlippedIdx] = useState<number | null>(null);
  const [plan, setPlan] = useState<RevisionPlanDay[]>([]);

  // Study Session Timer State
  const [subject, setSubject] = useState("Biology · Genetics");
  const [durationMin, setDurationMin] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState<StudySession[]>([]);

  // Study Reminders State
  const [reminders, setReminders] = useState<StudyReminder[]>([]);
  const [remTitle, setRemTitle] = useState("");
  const [remTime, setRemTime] = useState("19:00");

  useEffect(() => {
    queueMicrotask(() => {
      setSessions(loadStudySessions());
      setReminders(loadStudyReminders());
    });
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          const completed: StudySession = {
            id: crypto.randomUUID(),
            subject: subject.trim() || "Focus Session",
            durationMinutes: durationMin,
            completedAt: Date.now(),
          };
          setSessions((s) => {
            const next = [completed, ...s];
            saveStudySessions(next);
            return next;
          });
          return durationMin * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, durationMin, subject]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setLoading(true);
    setError(null);
    setExplanation(null);
    setQuiz([]);
    setAnswers({});
    setFlashcards([]);
    setFlippedIdx(null);
    setPlan([]);

    try {
      const res = await fetch("/api/study", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: genMode, topic, days: 5 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not generate study content.");
      } else if (genMode === "explain") {
        setExplanation(data);
      } else if (genMode === "quiz") {
        setQuiz(data.questions || []);
      } else if (genMode === "flashcards") {
        setFlashcards(data.flashcards || []);
      } else if (genMode === "plan") {
        setPlan(data.plan || []);
      }
    } catch {
      setError("Network error while contacting NYX study core.");
    } finally {
      setLoading(false);
    }
  };

  const addReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim()) return;
    if ("Notification" in window && Notification.permission === "default") {
      await Notification.requestPermission();
    }
    const next: StudyReminder[] = [
      ...reminders,
      { id: crypto.randomUUID(), title: remTitle.trim(), time: remTime, active: true },
    ];
    setReminders(next);
    saveStudyReminders(next);
    setRemTitle("");
  };

  const deleteReminder = (id: string) => {
    const next = reminders.filter((r) => r.id !== id);
    setReminders(next);
    saveStudyReminders(next);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const totalMinutes = sessions.reduce((acc, s) => acc + s.durationMinutes, 0);

  return (
    <main className="flex-1 px-4 pt-5 pb-6 space-y-4">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BookOpen className="h-5 w-5 text-cyan-400" />
          <h1 className="text-lg font-semibold tracking-wide text-cyan-100">
            Study Mode
          </h1>
        </div>
        <span className="rounded-full border border-indigo-500/30 bg-indigo-950/40 px-3 py-1 font-mono text-[11px] text-cyan-200">
          {totalMinutes} MIN LOGGED
        </span>
      </header>

      {/* Sub-navigation tabs */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-indigo-500/25 bg-[#070a16] p-1">
        {[
          { id: "learn", label: "AI Lab", icon: Sparkles },
          { id: "timer", label: "Sessions", icon: Clock },
          { id: "reminders", label: "Reminders", icon: Bell },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as StudyTab)}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? "bg-cyan-500/15 text-cyan-200 border border-cyan-400/40"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === "learn" && (
        <section className="space-y-4">
          <form
            onSubmit={handleGenerate}
            className="rounded-2xl border border-indigo-500/30 bg-[#080b18] p-3.5 space-y-3"
          >
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Topic (e.g., Mitosis vs Meiosis, Neural Networks, Optics)"
              className="w-full rounded-xl border border-indigo-500/30 bg-[#040610] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {[
                { id: "explain", label: "Explain", icon: Sparkles },
                { id: "quiz", label: "Quiz", icon: CheckCircle2 },
                { id: "flashcards", label: "Flashcards", icon: Layers },
                { id: "plan", label: "Revision Plan", icon: CalendarDays },
              ].map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setGenMode(m.id as typeof genMode)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs cursor-pointer ${
                      genMode === m.id
                        ? "border-violet-400/60 bg-violet-500/20 text-violet-100"
                        : "border-indigo-500/25 bg-indigo-950/30 text-slate-400"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {m.label}
                  </button>
                );
              })}
            </div>
            <button
              type="submit"
              disabled={loading || !topic.trim()}
              className="w-full rounded-xl bg-gradient-to-r from-cyan-600 to-violet-600 py-2.5 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-45 cursor-pointer"
            >
              {loading
                ? "Synthesizing..."
                : genMode === "explain"
                ? "Explain Topic"
                : genMode === "quiz"
                ? "Generate Quiz"
                : genMode === "flashcards"
                ? "Generate Flashcards"
                : "Create Revision Plan"}
            </button>
          </form>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          {explanation && (
            <div className="rounded-2xl border border-cyan-500/30 bg-[#070c1b] p-4 space-y-3">
              <p className="text-sm leading-relaxed text-slate-100">
                {explanation.explanation}
              </p>
              {explanation.keyPoints?.length > 0 && (
                <ul className="space-y-1.5 border-t border-indigo-500/20 pt-3">
                  {explanation.keyPoints.map((kp, i) => (
                    <li key={i} className="text-xs text-cyan-200 flex gap-2">
                      <span className="text-violet-400">▸</span>
                      <span>{kp}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {quiz.length > 0 && (
            <div className="space-y-3">
              {quiz.map((q, qi) => {
                const chosen = answers[qi];
                return (
                  <div
                    key={qi}
                    className="rounded-2xl border border-indigo-500/30 bg-[#070b18] p-4 space-y-2.5"
                  >
                    <p className="text-sm font-medium text-cyan-100">
                      {qi + 1}. {q.question}
                    </p>
                    <div className="space-y-1.5">
                      {q.options.map((opt, oi) => {
                        const isChosen = chosen === oi;
                        const isCorrect = q.correctIndex === oi;
                        let style = "border-indigo-500/25 bg-[#040610] text-slate-300";
                        if (chosen !== undefined) {
                          if (isCorrect) style = "border-emerald-400/60 bg-emerald-500/15 text-emerald-200";
                          else if (isChosen) style = "border-rose-400/60 bg-rose-500/15 text-rose-200";
                        }
                        return (
                          <button
                            key={oi}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [qi]: oi }))}
                            className={`w-full rounded-xl border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {chosen !== undefined && (
                      <p className="text-xs text-slate-400 pt-1">{q.explanation}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {flashcards.length > 0 && (
            <div className="grid gap-3">
              {flashcards.map((fc, idx) => {
                const flipped = flippedIdx === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setFlippedIdx(flipped ? null : idx)}
                    className="rounded-2xl border border-violet-500/35 bg-[#090b1d] p-5 text-left transition-all hover:border-cyan-400/50 cursor-pointer"
                  >
                    <span className="font-mono text-[10px] uppercase tracking-widest text-violet-300">
                      {flipped ? "Answer (Tap to flip)" : `Card ${idx + 1} · Question`}
                    </span>
                    <p className="mt-2 text-sm text-white leading-relaxed">
                      {flipped ? fc.back : fc.front}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {plan.length > 0 && (
            <div className="space-y-2.5">
              {plan.map((d, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-indigo-500/30 bg-[#070b18] p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-cyan-300">
                      {d.day}
                    </span>
                    <span className="text-xs text-violet-300">{d.focus}</span>
                  </div>
                  <ul className="mt-2 space-y-1">
                    {d.tasks.map((t, ti) => (
                      <li key={ti} className="text-xs text-slate-300">
                        • {t}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "timer" && (
        <section className="space-y-4">
          <div className="rounded-2xl border border-cyan-500/30 bg-[#070b18] p-6 text-center space-y-4">
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-xl border border-indigo-500/30 bg-[#040610] px-3 py-2 text-center text-sm text-cyan-100 focus:outline-none"
            />

            <div className="font-mono text-5xl font-bold tracking-wider text-cyan-300 drop-shadow-[0_0_20px_rgba(0,212,255,0.4)]">
              {mins}:{secs}
            </div>

            <div className="flex justify-center gap-2">
              {[15, 25, 45].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setDurationMin(m);
                    setSecondsLeft(m * 60);
                  }}
                  className={`rounded-full border px-3 py-1 font-mono text-xs cursor-pointer ${
                    durationMin === m
                      ? "border-cyan-400 bg-cyan-500/20 text-cyan-200"
                      : "border-indigo-500/30 text-slate-400"
                  }`}
                >
                  {m}m
                </button>
              ))}
            </div>

            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-xs font-semibold text-slate-950 cursor-pointer"
              >
                {running ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {running ? "Pause" : "Start Focus"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(durationMin * 60);
                }}
                className="flex items-center gap-1.5 rounded-xl border border-indigo-500/30 px-4 py-2.5 text-xs text-slate-300 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="font-mono text-xs uppercase tracking-wider text-slate-400">
              Completed Sessions
            </h2>
            {sessions.length === 0 ? (
              <p className="text-xs text-slate-500">No completed sessions yet.</p>
            ) : (
              sessions.slice(0, 8).map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-xl border border-indigo-500/20 bg-[#070b18] px-3.5 py-2.5 text-xs"
                >
                  <span className="text-slate-200">{s.subject}</span>
                  <span className="font-mono text-cyan-300">{s.durationMinutes} min</span>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {tab === "reminders" && (
        <section className="space-y-4">
          <form
            onSubmit={addReminder}
            className="rounded-2xl border border-indigo-500/30 bg-[#080b18] p-3.5 space-y-2.5"
          >
            <input
              type="text"
              value={remTitle}
              onChange={(e) => setRemTitle(e.target.value)}
              placeholder="Study reminder (e.g., Revise Organic Chemistry)"
              className="w-full rounded-xl border border-indigo-500/30 bg-[#040610] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none"
            />
            <div className="flex items-center justify-between gap-2">
              <input
                type="time"
                value={remTime}
                onChange={(e) => setRemTime(e.target.value)}
                className="rounded-xl border border-indigo-500/30 bg-[#040610] px-3 py-2 text-xs text-cyan-200"
              />
              <button
                type="submit"
                disabled={!remTitle.trim()}
                className="flex items-center gap-1.5 rounded-xl bg-violet-500 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Add Reminder
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {reminders.length === 0 ? (
              <p className="text-center text-xs text-slate-500 py-6">
                No study reminders scheduled.
              </p>
            ) : (
              reminders.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-2xl border border-indigo-500/25 bg-[#070b18] px-4 py-3"
                >
                  <div>
                    <p className="text-sm text-slate-100">{r.title}</p>
                    <p className="font-mono text-xs text-cyan-300">{r.time}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteReminder(r.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      )}
    </main>
  );
}
