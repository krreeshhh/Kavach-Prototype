"use client";

import React, { useState } from "react";
import TopHeader from "@/components/TopHeader";
import ThemeToggle from "@/components/ThemeToggle";
import { useTheme } from "@/lib/theme-provider";
import { Palette, Sun, Moon } from "lucide-react";

export default function SettingsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [dwOptIn, setDwOptIn] = useState(false);
  const [dpdpRedaction, setDpdpRedaction] = useState(true);
  const { theme, setTheme } = useTheme();

  return (
    <>
      <TopHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onScanClick={() => {}}
      />

      <main className="flex flex-col gap-6 w-full pb-8">
        <div className="flex flex-col gap-1 animate-on-scroll [animation:animationIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.05s_both]">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold tracking-wider uppercase text-zinc-900 dark:text-zinc-100 bg-black/5 dark:bg-white/10 border border-black/10 dark:border-white/15 px-2.5 py-0.5 rounded-full backdrop-blur-sm">
              Preferences &amp; Edge Config
            </span>
            <span className="text-zinc-400 dark:text-zinc-600">•</span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">
              System Settings
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white tracking-tight font-headline-lg">
            Appliance &amp; System Settings
          </h2>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
            Configure appearance theme, CM400x + STM32H753XIH6 edge appliance, NavIC timing, DPDP Rule 7, and safety rules.
          </p>
        </div>

        {/* Appearance & Theme Section */}
        <div className="rounded-[26px] glass-card p-6 flex flex-col gap-5 border border-black/[0.08] dark:border-white/[0.08] animate-on-scroll [animation:animationIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.1s_both]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-black/[0.08] dark:border-white/[0.08]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] flex items-center justify-center text-zinc-800 dark:text-zinc-200">
                <Palette className="w-5 h-5 text-black dark:text-white" />
              </div>
              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-white font-headline-md">
                  Interface Appearance
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Select your preferred color theme or toggle on the fly.
                </p>
              </div>
            </div>
            <ThemeToggle variant="segmented" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Light Theme Card */}
            <div
              onClick={() => setTheme("light")}
              className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col gap-3 ${
                theme === "light"
                  ? "bg-white/80 dark:bg-white border-black/30 shadow-md ring-2 ring-black/20"
                  : "glass-card-subtle border-black/[0.08] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/20"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sun className="w-4 h-4 text-black dark:text-white" />
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-200">
                    Light Theme
                  </span>
                </div>
                {theme === "light" && (
                  <span className="w-2 h-2 rounded-full bg-black dark:bg-white" />
                )}
              </div>
              <div className="rounded-xl p-3 bg-black/[0.04] dark:bg-white/[0.06] border border-black/10 dark:border-white/10 flex flex-col gap-1.5">
                <div className="h-2 w-20 bg-zinc-400 dark:bg-zinc-600 rounded-full"></div>
                <div className="h-2 w-32 bg-zinc-300 dark:bg-zinc-700 rounded-full"></div>
                <div className="flex gap-1.5 mt-1">
                  <div className="h-4 w-12 bg-black dark:bg-white rounded-full"></div>
                  <div className="h-4 w-16 bg-zinc-300 dark:bg-zinc-700 rounded-full"></div>
                </div>
              </div>
              <span className="text-[11px] text-zinc-500">
                Crisp platinum canvas with high-contrast obsidian elements.
              </span>
            </div>

            {/* Dark Theme Card */}
            <div
              onClick={() => setTheme("dark")}
              className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col gap-3 ${
                theme === "dark"
                  ? "bg-zinc-900 border-white/40 shadow-lg ring-2 ring-white/20"
                  : "glass-card-subtle border-black/[0.08] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/20"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Moon className="w-4 h-4 text-black dark:text-white" />
                  <span className="text-xs font-bold text-zinc-900 dark:text-white">
                    Dark Theme
                  </span>
                </div>
                {theme === "dark" && (
                  <span className="w-2 h-2 rounded-full bg-black dark:bg-white" />
                )}
              </div>
              <div className="rounded-xl p-3 bg-black border border-white/10 flex flex-col gap-1.5">
                <div className="h-2 w-20 bg-zinc-700 rounded-full"></div>
                <div className="h-2 w-32 bg-zinc-800 rounded-full"></div>
                <div className="flex gap-1.5 mt-1">
                  <div className="h-4 w-12 bg-white rounded-full"></div>
                  <div className="h-4 w-16 bg-zinc-800 rounded-full"></div>
                </div>
              </div>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Pure OLED black with translucent obsidian glass and restrained glows.
              </span>
            </div>
          </div>
        </div>

        {/* Appliance & Feeds Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-[26px] glass-card p-6 flex flex-col gap-4 border border-black/[0.08] dark:border-white/[0.08] animate-on-scroll [animation:animationIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.15s_both]">
            <h3 className="text-base font-bold text-zinc-900 dark:text-white font-headline-md">
              KAVACH v1.0 Edge Appliance Profile
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-zinc-500 dark:text-zinc-400 font-semibold mb-1">
                  Compute Core &amp; Storage
                </label>
                <input
                  readOnly
                  value="Non-Wireless CM400x (-40°C to +85°C, eMMC SquashFS + OverlayFS)"
                  className="w-full px-3.5 py-2 rounded-xl bg-black/[0.04] dark:bg-zinc-900/80 border border-black/[0.08] dark:border-white/[0.08] font-mono text-zinc-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-zinc-500 dark:text-zinc-400 font-semibold mb-1">
                  Native-XDP NICs &amp; Reflex Silicon
                </label>
                <input
                  readOnly
                  value="Dual Intel i210-AT (igb) + STM32H753XIH6 (4x Omron G6K-2F-RF)"
                  className="w-full px-3.5 py-2 rounded-xl bg-black/[0.04] dark:bg-zinc-900/80 border border-black/[0.08] dark:border-white/[0.08] font-mono text-zinc-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-zinc-500 dark:text-zinc-400 font-semibold mb-1">
                  Protection &amp; Power Architecture
                </label>
                <input
                  readOnly
                  value="IEC 61511 2-State Fail-Open (INSPECT / BYPASS) • Dual 24V DC"
                  className="w-full px-3.5 py-2 rounded-xl bg-black/[0.04] dark:bg-zinc-900/80 border border-black/[0.08] dark:border-white/[0.08] text-zinc-900 dark:text-white font-semibold"
                />
              </div>
            </div>
          </div>

          <div className="rounded-[26px] glass-card p-6 flex flex-col gap-4 border border-black/[0.08] dark:border-white/[0.08] animate-on-scroll [animation:animationIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.2s_both]">
            <h3 className="text-base font-bold text-zinc-900 dark:text-white font-headline-md">
              Compliance, Timing &amp; Cloud Pipeline
            </h3>
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.08] dark:border-white/[0.08]">
                <div>
                  <p className="font-bold text-zinc-900 dark:text-white">
                    NavIC / CSIR-NPL Stratum-1 Master
                  </p>
                  <p className="text-zinc-500 dark:text-zinc-400">
                    Rooftop DMZ OCXO synced to time.nplindia.org (&lt;50 ms WAN)
                  </p>
                </div>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">Synced</span>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.08] dark:border-white/[0.08]">
                <div>
                  <p className="font-bold text-zinc-900 dark:text-white">
                    DPDP Rules 2025 (Rule 7) Edge PII Redaction
                  </p>
                  <p className="text-zinc-500 dark:text-zinc-400">
                    Hashes HMI/SSH usernames prior to AWS ap-south-1 S3 Glacier IR archival
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDpdpRedaction((v) => !v)}
                  className={`px-3 py-1 rounded-full font-bold text-[11px] transition-all ${
                    dpdpRedaction
                      ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                      : "bg-zinc-500/20 text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  {dpdpRedaction ? "Active" : "Paused"}
                </button>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.08] dark:border-white/[0.08]">
                <div>
                  <p className="font-bold text-zinc-900 dark:text-white">
                    Opt-In Dynamic Watermarking (DW)
                  </p>
                  <p className="text-zinc-500 dark:text-zinc-400">
                    Disabled by default; requires certified control integrator calibration
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDwOptIn((v) => !v)}
                  className={`px-3 py-1 rounded-full font-bold text-[11px] transition-all ${
                    dwOptIn
                      ? "bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-500/30"
                      : "bg-zinc-500/20 text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  {dwOptIn ? "Enabled" : "Disabled"}
                </button>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.08] dark:border-white/[0.08]">
                <div>
                  <p className="font-bold text-zinc-900 dark:text-white">
                    BIS CRS (IS 13252) &amp; TEC MTCTE (ER TEC37682304)
                  </p>
                  <p className="text-zinc-500 dark:text-zinc-400">
                    IEC 61000-4-x EMC immunity &amp; S3 VPC Endpoint (50 MB/site/day)
                  </p>
                </div>
                <span className="text-zinc-900 dark:text-white font-bold">Gated</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
