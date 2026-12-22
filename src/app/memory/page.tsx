"use client";

import { useState } from "react";
import { Brain, Check, Edit3, Plus, Search, Trash2, X } from "lucide-react";
import { useNyx } from "@/lib/NyxProvider";
import type { MemoryCategory } from "@/types/nyx";

const CATEGORIES: MemoryCategory[] = ["preference", "goal", "task", "context"];

export default function MemoryPage() {
  const { memories, addMemory, updateMemory, deleteMemory, clearMemories } = useNyx();
  const [filter, setFilter] = useState<MemoryCategory | "all">("all");
  const [search, setSearch] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newCategory, setNewCategory] = useState<MemoryCategory>("preference");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [editCategory, setEditCategory] = useState<MemoryCategory>("context");

  const filtered = memories.filter((m) => {
    const matchesCat = filter === "all" || m.category === filter;
    const matchesQuery = m.content.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesQuery;
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent.trim()) return;
    addMemory(newContent, newCategory);
    setNewContent("");
  };

  const startEdit = (id: string, content: string, category: MemoryCategory) => {
    setEditingId(id);
    setEditContent(content);
    setEditCategory(category);
  };

  const saveEdit = (id: string) => {
    if (editContent.trim()) {
      updateMemory(id, editContent, editCategory);
    }
    setEditingId(null);
  };

  return (
    <main className="flex-1 px-4 pt-5 pb-6 space-y-4">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Brain className="h-5 w-5 text-violet-400" />
          <h1 className="text-lg font-semibold tracking-wide text-cyan-100">
            Memory Core
          </h1>
        </div>
        {memories.length > 0 && (
          <button
            type="button"
            onClick={clearMemories}
            className="flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-950/30 px-3 py-1.5 text-xs text-rose-200 hover:bg-rose-900/40 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear All
          </button>
        )}
      </header>

      {/* Add Memory Form */}
      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-indigo-500/30 bg-[#080b18]/90 p-3.5 space-y-2.5"
      >
        <input
          type="text"
          value={newContent}
          onChange={(e) => setNewContent(e.target.value)}
          placeholder="Add preference, goal, task, or study context..."
          className="w-full rounded-xl border border-indigo-500/30 bg-[#040610] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
        />
        <div className="flex items-center justify-between gap-2">
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as MemoryCategory)}
            className="rounded-xl border border-indigo-500/30 bg-[#040610] px-3 py-2 text-xs text-cyan-200 focus:outline-none"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c.toUpperCase()}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={!newContent.trim()}
            className="flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-40 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Store Memory
          </button>
        </div>
      </form>

      {/* Search & Filter */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter stored memories..."
            className="w-full rounded-2xl border border-indigo-500/30 bg-[#080b18] pl-10 pr-4 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["all", ...CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`rounded-full border px-3 py-1 font-mono text-[11px] uppercase cursor-pointer ${
                filter === cat
                  ? "border-cyan-400/60 bg-cyan-500/15 text-cyan-200"
                  : "border-indigo-500/25 bg-indigo-950/30 text-slate-400"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Memory List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-indigo-500/20 bg-indigo-950/20 p-8 text-center text-sm text-slate-400">
          No memories stored yet. NYX automatically remembers goals, tasks, and preferences as you talk, or you can add them above.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((mem) => (
            <div
              key={mem.id}
              className="rounded-2xl border border-indigo-500/25 bg-[#070b18] p-3.5"
            >
              {editingId === mem.id ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    className="w-full rounded-xl border border-cyan-400/50 bg-[#040610] px-3 py-2 text-sm text-white focus:outline-none"
                  />
                  <div className="flex items-center justify-between">
                    <select
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value as MemoryCategory)}
                      className="rounded-xl border border-indigo-500/30 bg-[#040610] px-2.5 py-1.5 text-xs text-cyan-200"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c.toUpperCase()}
                        </option>
                      ))}
                    </select>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => saveEdit(mem.id)}
                        className="rounded-lg bg-cyan-500 p-1.5 text-slate-950 cursor-pointer"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border border-slate-700 p-1.5 text-slate-300 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="inline-block rounded-full border border-violet-500/35 bg-violet-500/15 px-2 py-0.5 font-mono text-[10px] uppercase text-violet-200">
                      {mem.category}
                    </span>
                    <p className="text-sm text-slate-100 leading-relaxed">{mem.content}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Edit memory"
                      onClick={() => startEdit(mem.id, mem.content, mem.category)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-950 hover:text-cyan-300 cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Delete memory"
                      onClick={() => deleteMemory(mem.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-950/60 hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
