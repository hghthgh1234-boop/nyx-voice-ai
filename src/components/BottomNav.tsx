"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Brain, BookOpen, History, Settings, Sparkles } from "lucide-react";

const navItems = [
  { href: "/", label: "Nyx", icon: Sparkles },
  { href: "/history", label: "History", icon: History },
  { href: "/study", label: "Study", icon: BookOpen },
  { href: "/memory", label: "Memory", icon: Brain },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 inset-x-0 z-40 border-t border-indigo-500/20 bg-[#05050f]/90 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto flex max-w-xl items-center justify-around px-2 py-2">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              id={`nav-${item.label.toLowerCase()}`}
              className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium tracking-wide transition-colors ${
                isActive
                  ? "text-cyan-300 bg-cyan-500/10 shadow-[0_0_16px_rgba(0,212,255,0.18)]"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Icon
                className={`h-5 w-5 ${
                  isActive ? "text-cyan-400 drop-shadow-[0_0_8px_rgba(0,212,255,0.7)]" : ""
                }`}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
