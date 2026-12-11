"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getImmuneStatus,
  getEvidenceLogs,
  getHoneypotEvents,
  getSectorProfile,
  ImmuneStatusResponse,
  SentinelNodeStatus,
  SectorProfile,
} from "@/lib/api";
import IncidentReportModal from "@/components/IncidentReportModal";
import SectorProfileModal from "@/components/SectorProfileModal";
import {
  Shield,
  Cpu,
  Radio,
  Lock,
  Zap,
  FileText,
  Users,
  Layers,
} from "lucide-react";
import {
  simplifyJargon,
  formatHoneypotIntent,
  formatModbusFunction,
  formatEvidenceEventType,
  formatEvidenceDetails,
  formatSafetyState,
} from "@/lib/simpleEnglish";

export default function ImmuneGuardianPanel() {
  const queryClient = useQueryClient();
  const [selectedNode, setSelectedNode] = useState<"node-1" | "node-2">("node-1");
  const [isIncidentReportOpen, setIsIncidentReportOpen] = useState(false);
  const [isSectorModalOpen, setIsSectorModalOpen] = useState(false);

  // Sector Profile Query
  const { data: sectorProfile } = useQuery<SectorProfile>({
    queryKey: ["sector-profile"],
    queryFn: getSectorProfile,
    refetchInterval: 10000,
  });

  // Fast-poll immune system status
  const { data: statusData, isLoading } = useQuery<ImmuneStatusResponse>({
    queryKey: ["immune-status"],
    queryFn: getImmuneStatus,
    refetchInterval: 4000,
    staleTime: 3000,
  });

  // Query evidence logs
  const { data: evidenceData } = useQuery({
    queryKey: ["evidence-logs", selectedNode],
    queryFn: () => getEvidenceLogs(selectedNode),
    refetchInterval: 5000,
    staleTime: 3000,
  });

  // Query honeypot deception events
  const { data: honeypotData } = useQuery({
    queryKey: ["honeypot-events"],
    queryFn: getHoneypotEvents,
    refetchInterval: 4000,
    staleTime: 3000,
  });

  const node1 = statusData?.nodes?.node_1;
  const node2 = statusData?.nodes?.node_2;
  const sentinel1 = statusData?.sentinels?.node_1;
  const sentinel2 = statusData?.sentinels?.node_2;
  const honeypot = statusData?.honeypot_deception;
  const evidenceList = evidenceData?.evidence || [];
  const honeypotList = honeypotData?.events || [];

  const isSentinel1Connected = Boolean(
    sentinel1 && sentinel1.status !== "offline" && sentinel1.state !== "UNKNOWN" && !sentinel1.error
  );
  const isSentinel2Connected = Boolean(
    sentinel2 && sentinel2.status !== "offline" && sentinel2.state !== "UNKNOWN" && !sentinel2.error
  );

  const getStateBadge = (state?: string) => {
    switch (state) {
      case "NORMAL":
      case "PASSTHROUGH":
      case "INSPECT":
        return {
          label: "INSPECT MODE (WIRE-SPEED)",
          className: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30"
        };
      case "AUTONOMOUS":
        return {
          label: "CM400x REBOOTING (STM32 FAIL-OPEN)",
          className: "bg-cyan-500/15 text-cyan-800 dark:text-cyan-300 border-cyan-500/30"
        };
      case "LIVE_COMPROMISE":
        return {
          label: "STEERED TO OUT-OF-BAND EFSM DECOY",
          className: "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30"
        };
      case "DEAD_MAN":
      case "ISOLATE":
      case "BYPASS":
        return {
          label: "2-STATE FAIL-OPEN BYPASS (IEC 61511)",
          className: "bg-red-500/20 text-red-700 dark:text-red-300 border-red-500/40"
        };
      default:
        return {
          label: state || "CHECKING",
          className: "bg-black/5 dark:bg-white/10 text-zinc-900 dark:text-white border-black/15 dark:border-white/20"
        };
    }
  };

  const badge1 = getStateBadge(node1?.state);
  const badge2 = getStateBadge(node2?.state);

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Header Banner */}
      <div className="rounded-[26px] glass-card p-6 text-zinc-900 dark:text-white border border-black/[0.08] dark:border-white/[0.12] flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative overflow-hidden animate-on-scroll [animation:animationIn_0.65s_cubic-bezier(0.16,1,0.3,1)_0.1s_both]">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-black/[0.04] dark:bg-white/[0.08] border border-black/10 dark:border-white/[0.15] flex items-center justify-center flex-shrink-0 text-zinc-900 dark:text-white shadow-sm">
            <Cpu className="w-6 h-6 text-zinc-900 dark:text-white" />
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-700 dark:text-zinc-300 bg-black/[0.04] dark:bg-white/10 px-2.5 py-0.5 rounded-full border border-black/10 dark:border-white/20">
                Dual Protection Shield
              </span>
              <button
                onClick={() => setIsSectorModalOpen(true)}
                className="text-[10px] font-bold uppercase tracking-wider text-zinc-800 dark:text-zinc-200 bg-black/[0.05] dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 px-2.5 py-0.5 rounded-full border border-black/10 dark:border-white/20 flex items-center gap-1 transition-all"
                type="button"
                title="Click to switch Sector Actuator profile (§4.6)"
              >
                <Layers className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>Sector: {sectorProfile?.sector_name?.split("·")[1]?.trim() || "Manufacturing OT"}</span>
              </button>
              <button
                onClick={() => setIsIncidentReportOpen(true)}
                className="text-[10px] font-bold uppercase tracking-wider text-white bg-zinc-900 dark:bg-white dark:text-black hover:scale-105 px-2.5 py-0.5 rounded-full shadow-sm flex items-center gap-1 transition-all"
                type="button"
                title="Click to view/export CERT-In 6-Hour Incident Report (§4.5)"
              >
                <FileText className="w-3 h-3" />
                <span>CERT-In Incident Report</span>
              </button>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
              Native-XDP Shield, 2-State Fail-Open &amp; Out-of-Band Twin
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-300 max-w-2xl leading-relaxed">
              How it works: CM400x + dual Intel i210-AT NICs filter wire traffic via native XDP. On any fault, RF-free STM32H753XIH6 engages 4x Omron G6K-2F-RF fail-open bypass (IEC 61511) while steering attackers to an isolated EFSM + async byt5-small decoy.
            </p>
          </div>
        </div>

        {/* Live Herd Quorum & Immune Memory Badge */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 bg-black/[0.03] dark:bg-white/[0.05] p-3.5 rounded-2xl border border-black/[0.08] dark:border-white/[0.1] self-start lg:self-auto shadow-sm">
          <div className="flex flex-col text-left sm:text-right">
            <span className="text-[10px] uppercase font-bold text-zinc-500 dark:text-zinc-400">Herd Mesh v2 &amp; Immune Memory</span>
            <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-zinc-900 dark:text-white">
              <span>{node1?.peer_quorum?.peer_online ? "2 of 2 Quorum Active" : "1 of 2 Online"}</span>
              <span className="text-zinc-400">•</span>
              <span className="text-teal-700 dark:text-teal-300">
                {node1?.peer_quorum?.shared_iocs_count ?? 0} IOCs Inoculated
              </span>
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-black/[0.04] dark:bg-white/10 border border-black/10 dark:border-white/20 flex items-center justify-center text-zinc-900 dark:text-white flex-shrink-0">
            <Users className="w-4 h-4 text-zinc-900 dark:text-white" />
          </div>
        </div>
      </div>

      {/* Node 1 & Node 2 Status Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-on-scroll [animation:animationIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.1s_both]">
        {/* HERD NODE 1 */}
        <div
          className={`rounded-[26px] glass-card p-6 border transition-all ${
            selectedNode === "node-1"
              ? "border-black/30 dark:border-white/40 ring-1 ring-black/10 dark:ring-white/20"
              : "border-black/[0.08] dark:border-white/[0.08]"
          }`}
          onClick={() => setSelectedNode("node-1")}
        >
          <div className="flex items-center justify-between pb-4 border-b border-black/[0.08] dark:border-white/[0.08]">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-zinc-900 dark:bg-white animate-pulse"></span>
              <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                System 1 • STM32H753XIH6 (Node 1)
              </h3>
            </div>
            <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider border ${badge1.className}`}>
              {badge1.label}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
            {/* Sentinel Trust */}
            <div className="p-3 rounded-2xl glass-card-subtle flex flex-col gap-1">
              <span className="text-[10px] uppercase font-bold text-zinc-500 dark:text-zinc-400">Main Checker</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    node1?.sentinel_alive ? "bg-emerald-500" : "bg-zinc-400 dark:bg-zinc-600"
                  }`}
                ></span>
                <span className="text-xs font-bold text-zinc-900 dark:text-white font-mono">
                  {node1?.sentinel_alive ? "WATCHING (OK)" : "RESTARTING"}
                </span>
              </div>
              <span className="text-[10px] text-zinc-500 font-mono">
                Connected before: {node1?.time_since_last_heartbeat_sec ?? 0}s ago
              </span>
            </div>

            {/* Lifeline MCU State */}
            <div className="p-3 rounded-2xl glass-card-subtle flex flex-col gap-1">
              <span className="text-[10px] uppercase font-bold text-zinc-500 dark:text-zinc-400">Safety Guard</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Shield className="w-3.5 h-3.5 text-black dark:text-white" />
                <span className="text-xs font-bold text-zinc-900 dark:text-white font-mono">
                  {node1?.state || "NORMAL"}
                </span>
              </div>
              <span className="text-[10px] text-zinc-500">STM32H753 (RF-Free)</span>
            </div>

            {/* CM400x Connection */}
            <div className={`p-3 rounded-2xl flex flex-col gap-1 ${
              isSentinel1Connected
                ? "bg-teal-500/10 dark:bg-teal-500/10 border border-teal-500/20"
                : "glass-card-subtle"
            }`}>
              <span className="text-[10px] uppercase font-bold text-zinc-500 dark:text-zinc-400">CM400x Core</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="relative flex h-2 w-2">
                  {isSentinel1Connected && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                  )}
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${
                    isSentinel1Connected ? "bg-teal-500" : "bg-zinc-400 dark:bg-zinc-600"
                  }`}></span>
                </span>
                <span className="text-xs font-bold text-zinc-900 dark:text-white font-mono">
                  {isSentinel1Connected ? "CONNECTED" : "OFFLINE"}
                </span>
              </div>
              <span className="text-[10px] text-zinc-500 font-mono">
                {isSentinel1Connected ? `XDP: ${sentinel1?.silicon_bridge_status || "i210-AT"}` : "Native XDP"}
              </span>
            </div>

            {/* Hardware Relay State */}
            <div className="p-3 rounded-2xl glass-card-subtle flex flex-col gap-1">
              <span className="text-[10px] uppercase font-bold text-zinc-500 dark:text-zinc-400">2-State Bypass</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                {node1?.relay_coil_state ? (
                  <Zap className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                )}
                <span className="text-xs font-bold text-zinc-900 dark:text-white font-mono">
                  {node1?.bypass_mode || (node1?.relay_coil_state ? "INSPECT" : "FAIL-OPEN BYPASS")}
                </span>
              </div>
              <span className="text-[10px] text-zinc-500 font-mono">4x Omron G6K-2F-RF</span>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs pt-3 border-t border-black/[0.08] dark:border-white/[0.08] text-zinc-600 dark:text-zinc-400">
            <span>Safety Rule Version: <strong className="font-mono text-zinc-900 dark:text-white">{node1?.distilled_model_version || "v2.1"}</strong></span>
            <span>Safety Events Saved: <strong className="font-mono text-zinc-900 dark:text-white">{node1?.evidence_records_count || 0}</strong></span>
          </div>
        </div>

        {/* HERD NODE 2 */}
        <div
          className={`rounded-[26px] glass-card p-6 border transition-all ${
            selectedNode === "node-2"
              ? "border-black/30 dark:border-white/40 ring-1 ring-black/10 dark:ring-white/20"
              : "border-black/[0.08] dark:border-white/[0.08]"
          }`}
          onClick={() => setSelectedNode("node-2")}
        >
          <div className="flex items-center justify-between pb-4 border-b border-black/[0.08] dark:border-white/[0.08]">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-zinc-900 dark:bg-white animate-pulse"></span>
              <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                System 2 • Sentinel Node (Node 2)
              </h3>
            </div>
            <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider border ${badge2.className}`}>
              {badge2.label}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
            {/* Sentinel Trust */}
            <div className="p-3 rounded-2xl glass-card-subtle flex flex-col gap-1">
              <span className="text-[10px] uppercase font-bold text-zinc-500 dark:text-zinc-400">Main Checker</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    node2?.sentinel_alive ? "bg-emerald-500" : "bg-zinc-400 dark:bg-zinc-600"
                  }`}
                ></span>
                <span className="text-xs font-bold text-zinc-900 dark:text-white font-mono">
                  {node2?.sentinel_alive ? "WATCHING (OK)" : "RESTARTING"}
                </span>
              </div>
              <span className="text-[10px] text-zinc-500 font-mono">
                Connected before: {node2?.time_since_last_heartbeat_sec ?? 0}s ago
              </span>
            </div>

            {/* Lifeline MCU State */}
            <div className="p-3 rounded-2xl glass-card-subtle flex flex-col gap-1">
              <span className="text-[10px] uppercase font-bold text-zinc-500 dark:text-zinc-400">Safety Guard</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Shield className="w-3.5 h-3.5 text-black dark:text-white" />
                <span className="text-xs font-bold text-zinc-900 dark:text-white font-mono">
                  {node2?.state || "NORMAL"}
                </span>
              </div>
              <span className="text-[10px] text-zinc-500">STM32H753 (RF-Free)</span>
            </div>

            {/* CM400x Connection */}
            <div className={`p-3 rounded-2xl flex flex-col gap-1 ${
              isSentinel2Connected
                ? "bg-teal-500/10 dark:bg-teal-500/10 border border-teal-500/20"
                : "glass-card-subtle"
            }`}>
              <span className="text-[10px] uppercase font-bold text-zinc-500 dark:text-zinc-400">CM400x Core</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="relative flex h-2 w-2">
                  {isSentinel2Connected && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                  )}
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${
                    isSentinel2Connected ? "bg-teal-500" : "bg-zinc-400 dark:bg-zinc-600"
                  }`}></span>
                </span>
                <span className="text-xs font-bold text-zinc-900 dark:text-white font-mono">
                  {isSentinel2Connected ? "CONNECTED" : "OFFLINE"}
                </span>
              </div>
              <span className="text-[10px] text-zinc-500 font-mono">
                {isSentinel2Connected ? `XDP: ${sentinel2?.silicon_bridge_status || "i210-AT"}` : "Native XDP"}
              </span>
            </div>

            {/* Sidechannel */}
            <div className="p-3 rounded-2xl glass-card-subtle flex flex-col gap-1">
              <span className="text-[10px] uppercase font-bold text-zinc-500 dark:text-zinc-400">Backup Link</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Radio className="w-3.5 h-3.5 text-black dark:text-white" />
                <span className="text-xs font-bold text-zinc-900 dark:text-white font-mono">
                  {node2?.peer_quorum?.peer_online ? "CONNECTED" : "DISCONNECTED"}
                </span>
              </div>
              <span className="text-[10px] text-zinc-500 font-mono">Wireless Link</span>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs pt-3 border-t border-black/[0.08] dark:border-white/[0.08] text-zinc-600 dark:text-zinc-400">
            <span>Safety Rule Version: <strong className="font-mono text-zinc-900 dark:text-white">{node2?.distilled_model_version || "v2.1"}</strong></span>
            <span>Safety Events Saved: <strong className="font-mono text-zinc-900 dark:text-white">{node2?.evidence_records_count || 0}</strong></span>
          </div>
        </div>
      </div>

      {/* Live Deception Feed & Evidence Stream (2 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-on-scroll [animation:animationIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.2s_both]">
        {/* Honeypot Deception Traps Feed */}
        <div className="rounded-[26px] glass-card p-6 border border-black/[0.08] dark:border-white/[0.08] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between pb-3 border-b border-black/[0.08] dark:border-white/[0.08]">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-black dark:text-white" />
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-white">
                Out-of-Band EFSM + byt5-small Decoy ({honeypotList.length})
              </span>
            </div>
            <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-zinc-900 dark:text-white font-bold border border-black/10 dark:border-white/15">
              DMZ Isolated • Zero Inline Jitter
            </span>
          </div>

          {/* Counter-Deception AI Agent Defense Strip */}
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
            <span className="px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20 font-bold">
              Rouxii/ARTEX Guard: Active
            </span>
            <span className="px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/5 text-zinc-600 dark:text-zinc-300">
              JA3/JA4 vs UA Check
            </span>
            <span className="px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/5 text-zinc-600 dark:text-zinc-300">
              40-Fetch Drop-Off Trap
            </span>
            <span className="px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/5 text-zinc-600 dark:text-zinc-300">
              1-Way Ring Buffer
            </span>
          </div>

          <div className="flex flex-col gap-2.5 max-h-64 overflow-y-auto pr-1 custom-scrollbar">
            {honeypotList.slice(-5).reverse().map((ev) => (
              <div
                key={ev.event_id}
                className="p-3.5 rounded-2xl glass-card-subtle flex flex-col gap-1.5 text-xs border border-white/60 dark:border-white/10"
              >
                <div className="flex items-center justify-between flex-wrap gap-1">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                    <span className="font-bold text-zinc-900 dark:text-white">{formatHoneypotIntent(ev.attacker_intent)}</span>
                    <span className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20">
                      {ev.mitre_attack_id || "T0818"}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400">
                    {new Date(ev.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <div className="text-[11px] text-zinc-600 dark:text-zinc-300">
                  From Computer: <span className="font-mono font-semibold text-zinc-900 dark:text-white">{ev.source_ip}</span> • Action: <span className="font-medium text-zinc-800 dark:text-zinc-200">{formatModbusFunction(ev.function_code, ev.function_name)}</span>
                </div>
                <div className="text-[10px] text-zinc-600 dark:text-zinc-300 bg-black/[0.04] dark:bg-white/[0.06] p-2 rounded-xl border border-black/[0.04] dark:border-white/[0.06]">
                  Protected Machine: <strong className="text-zinc-900 dark:text-white">{ev.deception_target?.model || "Protected Industrial Asset"}</strong> • Safely caught in fake machine (Real factory machine is safe & running)
                </div>
              </div>
            ))}

            {honeypotList.length === 0 && (
              <div className="text-center p-6 text-xs text-zinc-500 dark:text-zinc-400">
                No suspicious commands captured. All factory machines are working normally.
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-black/[0.08] dark:border-white/[0.08] text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center justify-between">
            <span>Live Wire Route: <strong>{node1?.honeypot_redirection_active ? "Suspicious commands diverted to Fake Trap" : "Direct to Real Factory Machine (Normal)"}</strong></span>
            <span className="font-bold text-zinc-900 dark:text-white">{node1?.honeypot_redirection_active ? "Safety Trap Active" : "Normal Wire Running"}</span>
          </div>
        </div>

        {/* Append-Only Evidence Log Feed */}
        <div className="rounded-[26px] glass-card p-6 border border-black/[0.08] dark:border-white/[0.08] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between pb-3 border-b border-black/[0.08] dark:border-white/[0.08]">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-black dark:text-white" />
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-white">
                Safety Guard Activity Log ({selectedNode === "node-1" ? "System 1" : "System 2"})
              </span>
            </div>
            <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-zinc-900 dark:text-white font-bold border border-black/10 dark:border-white/15">
              Permanent Safety Record
            </span>
          </div>

          <div className="flex flex-col gap-2.5 max-h-64 overflow-y-auto pr-1 custom-scrollbar">
            {evidenceList.slice(-5).reverse().map((record) => (
              <div
                key={record.record_id}
                className="p-3.5 rounded-2xl glass-card-subtle flex flex-col gap-1.5 text-xs border border-white/60 dark:border-white/10"
              >
                <div className="flex items-center justify-between flex-wrap gap-1">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    <span className="font-bold text-zinc-900 dark:text-white">
                      {formatEvidenceEventType(record.event_type)}
                    </span>
                    {record.mitre_attack_id && (
                      <span className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20">
                        {record.mitre_attack_id}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400">
                    {new Date(record.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <div className="text-[11px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  {formatEvidenceDetails(record.event_type, record.details)}
                </div>
                <div className="text-[10px] text-zinc-500 dark:text-zinc-400 flex items-center justify-between pt-1 border-t border-black/[0.04] dark:border-white/[0.06]">
                  <span>Status: <strong className="text-zinc-800 dark:text-zinc-200">{formatSafetyState(record.state)}</strong></span>
                  <span className="font-mono text-[9px]">Record ID: {record.record_hash?.slice(0, 10)}</span>
                </div>
              </div>
            ))}

            {evidenceList.length === 0 && (
              <div className="text-center p-6 text-xs text-zinc-500 dark:text-zinc-400">
                No safety events recorded yet. Machines running normally.
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-black/[0.08] dark:border-white/[0.08] text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center justify-between">
            <span>Storage: <strong>Tamper-Proof Safety Memory</strong></span>
            <span className="font-bold text-zinc-900 dark:text-white">Permanent &amp; Verified</span>
          </div>
        </div>
      </div>

      {/* Incident Report Modal (§4.5 CERT-In Compliance) */}
      <IncidentReportModal
        isOpen={isIncidentReportOpen}
        onClose={() => setIsIncidentReportOpen(false)}
        nodeId={selectedNode}
      />

      {/* Sector Profile Selection Modal (§4.6 Cross-Sector Validation) */}
      <SectorProfileModal
        isOpen={isSectorModalOpen}
        onClose={() => setIsSectorModalOpen(false)}
      />
    </div>
  );
}
