"use client";

import React from "react";
import { MetricsSummary, SentinelNodeStatus } from "@/lib/api";
import {
  Share2,
  MoreVertical,
  AlertTriangle,
  ShieldCheck,
  Gauge,
  CheckCircle2,
  Clock,
  Server,
  Activity,
  AlertCircle,
} from "lucide-react";

interface Props {
  metrics?: MetricsSummary;
  sentinelNode1?: SentinelNodeStatus;
}

export default function OverviewHeroCards({ metrics, sentinelNode1 }: Props) {
  const needsAttention = metrics?.needs_attention_count ?? 2;
  const highRisk = metrics?.high_risk_count ?? 2;
  const protectedCount = metrics?.protected_count ?? 6;
  const coverage = metrics?.coverage_percentage ?? 100;
  const devicesMonitored = metrics?.total_devices_monitored ?? 6;
  const lastSweepMins = metrics?.last_sweep_mins_ago ?? 18;

  const isRpiConnected = Boolean(
    sentinelNode1 && sentinelNode1.status !== "offline" && sentinelNode1.state !== "UNKNOWN" && !sentinelNode1.error
  );
  const rpiState = sentinelNode1?.state || "OFFLINE";
  const rpiMonitoredCells = sentinelNode1?.active_monitored_cells ?? 0;
  const rpiSiliconBridge = sentinelNode1?.silicon_bridge_status || "OFFLINE";

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      {/* Obsidian Card: Overall Status */}
      <div className="rounded-[26px] glass-obsidian text-white p-5 flex flex-col justify-between relative overflow-hidden shadow-lg animate-on-scroll [animation:animationIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.05s_both]">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Factory Safety Status
            </span>
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <Share2 className="w-4 h-4 cursor-pointer hover:text-white transition-colors" />
            <MoreVertical className="w-4 h-4 cursor-pointer hover:text-white transition-colors" />
          </div>
        </div>

        <div className="flex items-baseline justify-between pt-4 pb-2">
          <div>
            <span className="text-4xl font-extrabold tracking-tight font-headline-lg text-white">
              {needsAttention}
            </span>
            <span className="text-xs text-slate-400 ml-1.5 font-medium">Needs Check</span>
          </div>
          <div className="text-right">
            <span className="text-2xl font-bold tracking-tight text-slate-200">
              {devicesMonitored}
            </span>
            <span className="text-xs text-slate-400 ml-1 font-medium">Total Machines</span>
          </div>
        </div>

        {/* Inner Mini Glass Pills */}
        <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-white/10">
          <div className="bg-white/10 rounded-2xl p-2.5 text-center flex flex-col items-center border border-white/10">
            <AlertTriangle className="w-4 h-4 text-red-400 mb-0.5" />
            <span className="text-base font-bold leading-none text-white">{highRisk}</span>
            <span className="text-[10px] text-slate-300 mt-1 font-medium">Urgent Check</span>
          </div>
          <div className="bg-white/10 rounded-2xl p-2.5 text-center flex flex-col items-center border border-white/10">
            <ShieldCheck className="w-4 h-4 text-emerald-400 mb-0.5" />
            <span className="text-base font-bold leading-none text-white">{protectedCount}</span>
            <span className="text-[10px] text-slate-300 mt-1 font-medium">Safety Active</span>
          </div>
          <div className="bg-white/10 rounded-2xl p-2.5 text-center flex flex-col items-center border border-white/10">
            <Gauge className="w-4 h-4 text-slate-300 mb-0.5" />
            <span className="text-base font-bold leading-none text-white">{coverage}%</span>
            <span className="text-[10px] text-slate-300 mt-1 font-medium">Health Score</span>
          </div>
        </div>
      </div>

      {/* Glass Card 2: 2-State Fail-Open Reflex (STM32H753XIH6) */}
      <div className="rounded-[26px] glass-card p-5 flex flex-col justify-between animate-on-scroll [animation:animationIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.15s_both]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            Fail-Open Reflex (STM32H753)
          </span>
          <span className="w-8 h-8 rounded-full bg-emerald-500/15 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4" />
          </span>
        </div>
        <div className="my-auto py-2">
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-headline-lg tracking-tight">
            2-State Bypass Ready
          </div>
          <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1">
            RF-free STM32H753XIH6 + 4x Omron G6K-2F-RF (3 ms). IEC 61511 compliant; Block relay purged.
          </p>
        </div>
        <div className="flex items-center justify-between pt-3 border-t border-slate-300/40 dark:border-white/10 text-xs text-slate-500 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1 font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-500/20 px-2 py-0.5 rounded-full text-[11px]">
            INSPECT / BYPASS
          </span>
          <span className="font-medium text-[11px]">Machines Never Stall</span>
        </div>
      </div>

      {/* Glass Card 3: CM400x + Native XDP Data Plane */}
      <div className="rounded-[26px] glass-card p-5 flex flex-col justify-between animate-on-scroll [animation:animationIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.25s_both]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            CM400x + Native XDP
          </span>
          <span className={`w-8 h-8 rounded-full flex items-center justify-center ${
            isRpiConnected
              ? "bg-teal-500/15 border border-teal-500/20 text-teal-700 dark:text-teal-400"
              : "bg-amber-500/15 border border-amber-500/20 text-amber-700 dark:text-amber-400"
          }`}>
            {isRpiConnected ? <Server className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          </span>
        </div>
        <div className="my-auto py-2">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-3 w-3">
              {isRpiConnected && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
              )}
              <span className={`relative inline-flex rounded-full h-3 w-3 ${
                isRpiConnected ? "bg-teal-500" : "bg-amber-500"
              }`}></span>
            </span>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-headline-lg tracking-tight">
              {isRpiConnected ? "CM400x Online" : "CM400x Offline"}
            </div>
          </div>
          <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1">
            {isRpiConnected
              ? `Dual Intel i210-AT (igb) • ${rpiSiliconBridge} • ${rpiMonitoredCells} cells`
              : "Non-wireless CM400x (-40°C to +85°C) edge core is offline."}
          </p>
        </div>
        <div className="flex items-center justify-between pt-3 border-t border-slate-300/40 dark:border-white/10 text-xs text-slate-500 dark:text-zinc-400">
          <span className="text-slate-700 dark:text-zinc-300 font-medium">
            {devicesMonitored} Machines Monitored
          </span>
          <span className={`font-bold flex items-center gap-1 ${
            isRpiConnected ? "text-teal-700 dark:text-teal-400" : "text-amber-700 dark:text-amber-400"
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${isRpiConnected ? "bg-teal-500" : "bg-amber-500"}`}></span>
            {isRpiConnected ? "Live Checking" : "Disconnected"}
          </span>
        </div>
      </div>
    </div>
  );
}
