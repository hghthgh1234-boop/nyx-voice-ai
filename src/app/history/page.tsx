"use client";

import { useState } from "react";
import { BookmarkPlus, History, Search, Trash2 } from "lucide-react";
import { useNyx } from "@/lib/NyxProvider";

export default function HistoryPage() {
  const { history, clearHistory, addMemory } = useNyx();
  const [query, setQuery] = useState("");
  const [savedId, setSavedId] = useState<string | null>(null);

  const filtered = history.filter((m) =>
    m.content.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <main className="flex-1 px-4 pt-5 pb-6 space-y-4">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <History className="h-5 w-5 text-cyan-400" />
          <h1 className="text-lg font-semibold tracking-wide text-cyan-100">
            Conversation History
          </h1>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={clearHistory}
            className="flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-950/30 px-3 py-1.5 text-xs text-rose-200 hover:bg-rose-900/40 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </button>
        )}
      </header>

      <div className="relative">
        <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search past conversations..."
          className="w-full rounded-2xl border border-indigo-500/30 bg-[#080b18] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-indigo-500/20 bg-indigo-950/20 p-8 text-center text-sm text-slate-400">
          {history.length === 0
            ? "No conversations yet. Say 'Hey Nyx' or tap the mic on the home screen."
            : "No messages match your search."}
        </div>
      ) : (
        <div className="space-y-2.5">
          {[...filtered].reverse().map((msg) => (
            <div
              key={msg.id}
              className={`rounded-2xl border p-3.5 text-sm ${
                msg.role === "user"
                  ? "border-indigo-500/25 bg-indigo-950/30 text-slate-200"
                  : "border-cyan-500/25 bg-[#070c1b] text-cyan-50"
              }`}
            >
              <div className="mb-1 flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-cyan-400">
                  {msg.role === "user" ? "You" : "Nyx"}
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-slate-500">
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  <button
                    type="button"
                    title="Save to Memory"
                    onClick={() => {
                      addMemory(msg.content.slice(0, 180), "context");
                      setSavedId(msg.id);
                      setTimeout(() => setSavedId(null), 1500);
                    }}
                    className="text-slate-400 hover:text-violet-300 cursor-pointer"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <p className="leading-relaxed">{msg.content}</p>
              {savedId === msg.id && (
                <p className="mt-1 font-mono text-[10px] text-violet-300">
                  Saved to Memory
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
