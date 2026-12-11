"use client";

import React, { useEffect, useState } from "react";
import { useTheme } from "@/lib/theme-provider";
import { Sun, Moon } from "lucide-react";

interface ThemeToggleProps {
  variant?: "icon" | "segmented";
  className?: string;
}

export default function ThemeToggle({
  variant = "icon",
  className = "",
}: ThemeToggleProps) {
  const { theme, setTheme, toggleTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className={`w-9 h-9 rounded-full bg-black/5 dark:bg-white/10 ${className}`} />
    );
  }

  if (variant === "segmented") {
    return (
      <div
        className={`flex items-center p-1 rounded-full bg-black/[0.05] dark:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.1] backdrop-blur-md ${className}`}
      >
        <button
          onClick={() => setTheme("light")}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
            theme === "light"
              ? "bg-white text-black shadow-apple-pill"
              : "text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white"
          }`}
          type="button"
          aria-label="Switch to Light Theme"
        >
          <Sun className="w-4 h-4" />
          <span>Light</span>
        </button>
        <button
          onClick={() => setTheme("dark")}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
            theme === "dark"
              ? "bg-zinc-900 text-white dark:bg-white dark:text-black shadow-apple-pill"
              : "text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white"
          }`}
          type="button"
          aria-label="Switch to Dark Theme"
        >
          <Moon className="w-4 h-4" />
          <span>Dark</span>
        </button>
      </div>
    );
  }

  // Default: Compact Apple Pro Icon Button with dynamic rotation
  return (
    <button
      onClick={toggleTheme}
      className={`w-9 h-9 rounded-full bg-black/[0.05] dark:bg-white/[0.06] hover:bg-black/[0.1] dark:hover:bg-white/[0.12] border border-black/[0.08] dark:border-white/[0.08] text-zinc-700 dark:text-zinc-200 flex items-center justify-center transition-all shadow-sm active:scale-95 group relative ${className}`}
      type="button"
      title={`Switch to ${theme === "dark" ? "Light" : "Dark"} mode`}
      aria-label={`Switch to ${theme === "dark" ? "Light" : "Dark"} mode`}
    >
      {theme === "dark" ? (
        <Moon className="w-[18px] h-[18px] text-white transition-transform duration-300 rotate-0 group-hover:scale-110" />
      ) : (
        <Sun className="w-[18px] h-[18px] text-black transition-transform duration-300 rotate-0 group-hover:scale-110" />
      )}
      <span className="sr-only">Toggle theme</span>
    </button>
  );
}
