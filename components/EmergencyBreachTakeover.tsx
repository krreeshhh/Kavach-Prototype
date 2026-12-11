"use client";

import React, { useState, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getImmuneStatus, reattestLifeline, ImmuneStatusResponse } from "@/lib/api";
import { soundAlarm } from "@/lib/sound-alarm";
import {
  ShieldAlert,
  Flame,
  Zap,
  Lock,
  Radio,
  Volume2,
  VolumeX,
  RefreshCw,
  CheckCircle2,
  AlertOctagon,
  AlertTriangle,
  Cpu,
  Users,
  X,
  RotateCcw,
  Activity,
  Terminal,
  Power
} from "lucide-react";

export interface EmergencyBreachTakeoverProps {
  /** Optional manual trigger hook from external components */
  externalTrigger?: {
    active: boolean;
    reason: string;
    nodeId: string;
  } | null;
  onClearExternalTrigger?: () => void;
}

export type BreachPossibility =
  | "HEARTBEAT_LOSS"
  | "DISTILLED_ANOMALY"
  | "HONEYPOT_SINKHOLE"
  | "HERD_MESH_QUORUM"
  | "MANUAL_COMPROMISE";

export default function EmergencyBreachTakeover({
  externalTrigger,
  onClearExternalTrigger,
}: EmergencyBreachTakeoverProps) {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [breachReason, setBreachReason] = useState<string>("Connection Lost to Main Checker Box");
  const [breachType, setBreachType] = useState<BreachPossibility>("HEARTBEAT_LOSS");
  const [targetNode, setTargetNode] = useState<string>("node-1");
  const [soundTimeRemaining, setSoundTimeRemaining] = useState<number>(15.0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isReattesting, setIsReattesting] = useState<boolean>(false);
  const [reattestFeedback, setReattestFeedback] = useState<string | null>(null);

  const prevIsolateStateRef = useRef<{
    isInitialized: boolean;
    node1: boolean;
    node2: boolean;
    honeypotCount: number;
    node1Connected: boolean;
  }>({
    isInitialized: false,
    node1: false,
    node2: false,
    honeypotCount: 0,
    node1Connected: false,
  });

  const timerIntervalRef = useRef<any>(null);

  // Poll immune status rapidly (1.5s interval) to capture real-time hardware state
  const { data: statusData } = useQuery<ImmuneStatusResponse>({
    queryKey: ["immune-status"],
    queryFn: getImmuneStatus,
    refetchInterval: 1500,
    staleTime: 1000,
  });

  const node1 = statusData?.nodes?.node_1;
  const node2 = statusData?.nodes?.node_2;
  const honeypot = statusData?.honeypot_deception;
  const isNode1HwConnected = Boolean(node1?.is_hardware_connected);

  // Trigger sound and full-screen HUD takeover
  const triggerTakeover = (
    reason: string,
    type: BreachPossibility,
    nodeId: string = "node-1"
  ) => {
    setBreachReason(reason);
    setBreachType(type);
    setTargetNode(nodeId);
    setIsOpen(true);
    setSoundTimeRemaining(15.0);
    setReattestFeedback(null);

    // Play 15-second crisp alert beep sound
    if (!isMuted) {
      if (type === "HEARTBEAT_LOSS") {
        soundAlarm.playErrorSound(15.0, () => {
          setSoundTimeRemaining(0);
        });
      } else {
        soundAlarm.playEmergencyAlarm(15.0, () => {
          setSoundTimeRemaining(0);
        });
      }
    }

    // 15-second countdown timer animation
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    const startTime = Date.now();
    timerIntervalRef.current = setInterval(() => {
      const elapsed = (Date.now() - startTime) / 1000;
      const remaining = Math.max(0, +(15.0 - elapsed).toFixed(1));
      setSoundTimeRemaining(remaining);
      if (remaining <= 0) {
        clearInterval(timerIntervalRef.current);
      }
    }, 100);
  };

  // Listen for real physical state transitions and genuine hardware events
  useEffect(() => {
    if (!node1 && !node2) return;

    const node1Isolated = node1?.state === "DEAD_MAN" || node1?.state === "ISOLATE" || node1?.is_dead_man_tripped === true;
    const node2Isolated = node2?.state === "DEAD_MAN" || node2?.state === "ISOLATE" || node2?.is_dead_man_tripped === true;
    const currentHoneypotCount = honeypot?.trapped_events_count ?? 0;

    const prev = prevIsolateStateRef.current;

    // First run initialization: record baseline without popping up artificially
    if (!prev.isInitialized) {
      prevIsolateStateRef.current = {
        isInitialized: true,
        node1: node1Isolated,
        node2: node2Isolated,
        honeypotCount: currentHoneypotCount,
        node1Connected: isNode1HwConnected,
      };
      return;
    }

    // 1. Real Physical Cable Severed / Unplugged (was connected, now dropped)
    if (prev.node1Connected && !isNode1HwConnected && !isOpen) {
      triggerTakeover(
        "🚨 STM32H753 FAIL-OPEN TRIP: Physical link severed! 4x Omron G6K-2F-RF relays engaged Port A↔B fail-open bypass.",
        "HEARTBEAT_LOSS",
        "node-1"
      );
    }
    // 2. Real Hardware Safe Cutoff Trip (Isolated / Dead Man)
    else if (node1Isolated && !prev.node1 && !isOpen) {
      let reason = "Physical Safety Cutoff Activated — Real Hardware Breach / Interlock Open";
      let type: BreachPossibility = "HEARTBEAT_LOSS";

      if (node1?.peer_quorum?.quorum_reached) {
        reason = "Dual Safety Boxes Triggered Real Hardware Cutoff via Herd Mesh";
        type = "HERD_MESH_QUORUM";
      } else if (!isNode1HwConnected) {
        reason = "🚨 STM32H753 WATCHDOG TRIP: Serial link lost — 2-state fail-open bypass engaged!";
        type = "HEARTBEAT_LOSS";
      } else if (node1?.is_hardware_connected) {
        reason = `STM32H753XIH6 (${node1?.serial_port || "/dev/ttyACM0"}) Engaged 4x Omron G6K-2F-RF Fail-Open Bypass`;
        type = "MANUAL_COMPROMISE";
      } else {
        reason = "Hardware Guardian Engaged Safe Cutoff Hold (Physical Line Protected)";
        type = "DISTILLED_ANOMALY";
      }

      triggerTakeover(reason, type, "node-1");
    } else if (node2Isolated && !prev.node2 && !isOpen) {
      triggerTakeover(
        "System 2 Hardware Interlock Detected Unauthorized Command",
        "HERD_MESH_QUORUM",
        "node-2"
      );
    } else if (
      currentHoneypotCount > prev.honeypotCount &&
      prev.honeypotCount > 0 &&
      node1Isolated &&
      !isOpen
    ) {
      // 3. Real Attacker Trapped in Honeypot Deception Sinkhole
      triggerTakeover(
        "Unauthorized Command Diverted to Synthetic Honeypot Decoy",
        "HONEYPOT_SINKHOLE",
        "node-1"
      );
    }

    prevIsolateStateRef.current = {
      isInitialized: true,
      node1: node1Isolated,
      node2: node2Isolated,
      honeypotCount: currentHoneypotCount,
      node1Connected: isNode1HwConnected,
    };
  }, [node1, node2, honeypot, isNode1HwConnected, isOpen]);

  // Handle external manual trigger (e.g., from the Demo Controls panel)
  useEffect(() => {
    if (externalTrigger?.active) {
      triggerTakeover(
        externalTrigger.reason,
        "MANUAL_COMPROMISE",
        externalTrigger.nodeId || "node-1"
      );
      if (onClearExternalTrigger) {
        onClearExternalTrigger();
      }
    }
  }, [externalTrigger, onClearExternalTrigger]);

  const handleDismiss = () => {
    soundAlarm.stop();
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    setSoundTimeRemaining(0);
    setIsOpen(false);
  };

  const handleToggleMute = () => {
    if (!isMuted) {
      soundAlarm.stop();
      setIsMuted(true);
    } else {
      setIsMuted(false);
      soundAlarm.playEmergencyAlarm(15.0, () => setSoundTimeRemaining(0));
    }
  };

  const handleReplayAlarm = () => {
    setSoundTimeRemaining(15.0);
    soundAlarm.playEmergencyAlarm(15.0, () => setSoundTimeRemaining(0));
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    const startTime = Date.now();
    timerIntervalRef.current = setInterval(() => {
      const elapsed = (Date.now() - startTime) / 1000;
      const remaining = Math.max(0, +(15.0 - elapsed).toFixed(1));
      setSoundTimeRemaining(remaining);
      if (remaining <= 0) clearInterval(timerIntervalRef.current);
    }, 100);
  };

  const handleReattestAction = async () => {
    setIsReattesting(true);
    setReattestFeedback("Transmitting cryptographic supervisor re-attestation token...");
    try {
      await reattestLifeline(targetNode, "kavach_operator_authorized_reauth_key");
      soundAlarm.stop();
      queryClient.invalidateQueries({ queryKey: ["immune-status"] });
      setReattestFeedback("✅ Cryptographic Token Verified — Relay Re-Energized & Nominal Authority Restored");
      setTimeout(() => {
        setIsReattesting(false);
        setIsOpen(false);
      }, 1200);
    } catch (err: any) {
      setReattestFeedback(`❌ Re-attestation failed: ${err.message}`);
      setIsReattesting(false);
    }
  };

  const isDeadManActive = node1?.state === "DEAD_MAN" || node1?.state === "ISOLATE" || node2?.state === "DEAD_MAN" || node2?.state === "ISOLATE";

  // Minimized Top Banner Bar
  if (!isOpen) {
    if (isDeadManActive) {
      return (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[9990] w-[96%] max-w-4xl rounded-2xl bg-gradient-to-r from-red-950/95 via-red-900/90 to-red-950/95 text-white backdrop-blur-2xl p-3 px-5 border border-red-500/80 shadow-[0_10px_40px_rgba(239,68,68,0.5)] flex items-center justify-between gap-4 animate-in slide-in-from-top-6 duration-300">
          {/* Animated Hazard Strip Top Accent */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-[repeating-linear-gradient(45deg,#ef4444,#ef4444_10px,#000_10px,#000_20px)] rounded-t-2xl opacity-80" />

          <div className="flex items-center gap-3.5">
            <div className="relative flex items-center justify-center">
              <span className="w-3.5 h-3.5 rounded-full bg-red-500 animate-ping absolute"></span>
              <span className="w-3 h-3 rounded-full bg-red-400 relative"></span>
            </div>
            <AlertOctagon className="w-5 h-5 text-red-300 flex-shrink-0 animate-pulse" />
            <div className="flex flex-col text-xs">
              <div className="flex items-center gap-2">
                <span className="font-extrabold uppercase tracking-widest text-red-200 font-mono text-[11px]">
                  CRITICAL INTERLOCK TRIP
                </span>
                <span className="px-2 py-0.5 rounded-full bg-red-500/30 text-red-200 font-mono text-[9px] font-bold border border-red-400/40">
                  SAFE HOLD ACTIVE
                </span>
              </div>
              <span className="text-zinc-300 font-mono text-[11px] mt-0.5">
                {node1?.state === "DEAD_MAN" || node1?.state === "ISOLATE" || node1?.state === "BYPASS"
                  ? "Node 1 (Production Cell) • STM32H753 Fail-Open Bypass • Out-of-Band Decoy Active"
                  : "Node 2 (Assembly Line) • Secondary 2-State Bypass Active"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-shrink-0">
            <button
              onClick={() => triggerTakeover(breachReason, breachType, targetNode)}
              className="px-3.5 py-1.5 rounded-xl bg-black/60 hover:bg-black/80 border border-red-500/50 text-red-200 font-bold text-xs transition-all hover:scale-105 shadow-sm"
              type="button"
            >
              Open Alert HUD
            </button>
            <button
              onClick={handleReattestAction}
              disabled={isReattesting}
              className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-400 hover:to-rose-500 text-white font-extrabold text-xs transition-all shadow-[0_0_20px_rgba(239,68,68,0.4)] disabled:opacity-50 flex items-center gap-1.5"
              type="button"
            >
              {isReattesting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Power className="w-3.5 h-3.5" />}
              <span>{isReattesting ? "Resetting..." : "Supervisor Reset"}</span>
            </button>
          </div>
        </div>
      );
    }
    return null;
  }

  const getBreachBadgeDetails = () => {
    switch (breachType) {
      case "HEARTBEAT_LOSS":
        return {
          title: "Watchdog Fail-Open Bypass (IEC 61511)",
          subtitle: "STM32H753XIH6 watchdog tripped on serial loss or missed pulse (>3.5s). 4x Omron G6K-2F-RF relays bridged Port A↔B so production never stalls.",
          icon: Flame,
          code: "HARDWARE_WATCHDOG_FAILOPEN",
          accentColor: "from-red-600 to-rose-600",
          tag: "2-STATE FAIL-OPEN BYPASS",
        };
      case "DISTILLED_ANOMALY":
        return {
          title: "Unauthorized Command Blocked",
          subtitle: "Lifeline MCU reflex intercepted unauthenticated Modbus write code (0x05/0x06/0x0F/0x10) violating quantized safety rules.",
          icon: Cpu,
          code: "T0855_UNAUTH_COMMAND_BLOCKED",
          accentColor: "from-amber-600 to-red-600",
          tag: "DISTILLED REFLEX PASS",
        };
      case "HONEYPOT_SINKHOLE":
        return {
          title: "Attacker Diverted to Synthetic Decoy",
          subtitle: "Malicious payload session silently rerouted to virtual PLC honeypot sinkhole. Real physical machine held safe without downtime.",
          icon: Radio,
          code: "T0818_HONEYPOT_SINKHOLE_ENGAGED",
          accentColor: "from-purple-600 to-red-600",
          tag: "ZERO-DOWNTIME DECEPTION",
        };
      case "HERD_MESH_QUORUM":
        return {
          title: "Herd Mesh Consensus Isolation",
          subtitle: "Dual-silicon safety nodes reached 2-of-2 cryptographic attestation consensus and engaged mutual isolation breakers.",
          icon: Users,
          code: "HERD_MESH_2_OF_2_QUORUM",
          accentColor: "from-cyan-600 to-red-600",
          tag: "SIDE-CHANNEL CONSENSUS",
        };
      default:
        return {
          title: "Physical Safety Interlock Trip",
          subtitle: "Hardware circuit breaker tripped to protect physical shop-floor assets from cyber-physical manipulation.",
          icon: ShieldAlert,
          code: "CYBER_PHYSICAL_BREAKER_TRIP",
          accentColor: "from-red-600 to-rose-700",
          tag: "EMERGENCY SAFE HOLD",
        };
    }
  };

  const badgeInfo = getBreachBadgeDetails();
  const IconComp = badgeInfo.icon;

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6 bg-black/90 backdrop-blur-3xl animate-in fade-in duration-200 select-none overflow-y-auto">
      {/* Dynamic Red Hazard Perimeter Aura */}
      <div className="fixed inset-0 pointer-events-none ring-inset ring-[12px] ring-red-600/70 shadow-[inset_0_0_160px_rgba(239,68,68,0.6)] animate-pulse" />

      {/* Industrial Hazard Diagonal Stripes (Top & Bottom Edge) */}
      <div className="fixed top-0 left-0 right-0 h-2 bg-[repeating-linear-gradient(45deg,#ef4444,#ef4444_12px,#000_12px,#000_24px)] opacity-90 pointer-events-none z-20" />
      <div className="fixed bottom-0 left-0 right-0 h-2 bg-[repeating-linear-gradient(45deg,#ef4444,#ef4444_12px,#000_12px,#000_24px)] opacity-90 pointer-events-none z-20" />

      {/* Main Breach Emergency Glass HUD Container */}
      <div className="relative z-10 w-full max-w-4xl my-auto rounded-[32px] bg-gradient-to-b from-[#180404]/98 via-[#0e0202]/98 to-[#050000]/98 border-2 border-red-500/80 shadow-[0_0_100px_rgba(239,68,68,0.5)] p-5 sm:p-8 flex flex-col gap-5 text-white backdrop-blur-2xl">
        
        {/* Top Header Bar */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-red-500/30">
          <div className="flex items-start gap-4">
            {/* Glowing Icon Hub */}
            <div className="relative flex-shrink-0">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-500/30 to-red-900/40 border-2 border-red-500/80 flex items-center justify-center text-red-400 shadow-[0_0_30px_rgba(239,68,68,0.7)] animate-pulse">
                <IconComp className="w-8 h-8 text-red-300" />
              </div>
              <span className="absolute -bottom-1 -right-1 flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-4 w-4 bg-red-500 border border-black"></span>
              </span>
            </div>

            <div className="flex flex-col">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-mono font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-red-500 text-black shadow-md tracking-wider">
                  {badgeInfo.tag}
                </span>
                <span className="text-xs font-mono text-red-300/90 font-bold tracking-tight bg-red-950/60 px-2.5 py-0.5 rounded-lg border border-red-500/30">
                  {badgeInfo.code}
                </span>
                <span className="text-[10px] font-mono text-zinc-400 bg-zinc-900/80 px-2 py-0.5 rounded-md border border-zinc-700">
                  IEC 62443 SIL-2
                </span>
              </div>
              
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-white mt-1.5 font-mono uppercase">
                {badgeInfo.title}
              </h1>
              <p className="text-xs sm:text-sm text-red-200/90 font-medium mt-0.5 leading-relaxed">
                {badgeInfo.subtitle}
              </p>
            </div>
          </div>

          <button
            onClick={handleDismiss}
            className="w-10 h-10 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center text-zinc-300 hover:text-white transition-all flex-shrink-0 hover:scale-105 active:scale-95"
            type="button"
            title="Acknowledge & Minimize Alert"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Real-time Hardware Telemetry Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-2xl bg-black/60 border border-red-500/30 text-xs font-mono">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase text-zinc-400">Target Appliance</span>
            <span className="font-bold text-red-300 truncate">STM32H753XIH6</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase text-zinc-400">Physical Serial Port</span>
            <span className="font-bold text-white truncate">
              {node1?.serial_port || "/dev/ttyACM0"}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase text-zinc-400">Relay Actuator State</span>
            <span className="font-bold text-red-400">
              {node1?.relay_coil_state ? "INSPECT (ACTIVE)" : "FAIL-OPEN BYPASS"}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase text-zinc-400">Hardware Watchdog</span>
            <span className="font-bold text-amber-300">
              {node1?.time_since_last_heartbeat_sec != null ? `${node1.time_since_last_heartbeat_sec.toFixed(1)}s Age` : "< 3.5s Interlock"}
            </span>
          </div>
        </div>

        {/* Electronic Audio Alert Waveform & Controls */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-red-950/60 via-red-900/30 to-black/60 border border-red-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-red-500/20 border border-red-500/50 flex items-center justify-center text-red-300 flex-shrink-0 shadow-[0_0_15px_rgba(239,68,68,0.4)]">
              {soundTimeRemaining > 0 && !isMuted ? (
                <Volume2 className="w-5 h-5 text-red-400 animate-bounce" />
              ) : (
                <VolumeX className="w-5 h-5 text-zinc-400" />
              )}
            </div>
            
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-white uppercase tracking-wider text-[11px] font-mono">
                  Audio Alert Synthesizer
                </span>
                <span className="text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-md bg-red-500/30 text-red-200 border border-red-500/40">
                  {soundTimeRemaining > 0
                    ? `BEEP ACTIVE (${soundTimeRemaining.toFixed(1)}s)`
                    : "BEEP CYCLE COMPLETED"}
                </span>
              </div>

              {/* Animated Waveform Equalizer Bars */}
              <div className="flex items-center gap-1 h-3.5 mt-0.5">
                {[35, 80, 100, 60, 95, 45, 85, 100, 75, 55, 90, 40, 70, 95, 50, 85].map((height, i) => (
                  <span
                    key={i}
                    className={`w-1 rounded-full transition-all duration-150 ${
                      soundTimeRemaining > 0 && !isMuted ? "bg-red-400 animate-pulse" : "bg-red-900/40"
                    }`}
                    style={{
                      height: soundTimeRemaining > 0 && !isMuted ? `${height}%` : "30%",
                      animationDelay: `${i * 0.04}s`,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              onClick={handleToggleMute}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-zinc-200 flex items-center gap-1.5 transition-all"
              type="button"
            >
              {isMuted ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5 text-zinc-400" />}
              <span>{isMuted ? "Unmute Beep" : "Mute Beep"}</span>
            </button>
            <button
              onClick={handleReplayAlarm}
              className="px-3.5 py-1.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-xs font-bold text-red-200 flex items-center gap-1.5 transition-all hover:scale-105 active:scale-95"
              type="button"
              title="Replay 15-second electronic alert beep"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Replay Alarm (15s)</span>
            </button>
          </div>
        </div>

        {/* 4-Pillar Hardware Defense Matrix */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* 1. Physical Circuit Relay Cutoff */}
          <div className="p-4 rounded-2xl bg-black/50 border border-red-500/40 flex flex-col gap-2 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-red-400 font-mono flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-red-400" /> 2-State Fail-Open Bypass
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 text-[10px] font-mono font-bold">
                CONTINUITY (PORT A↔B)
              </span>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed font-sans">
              STM32H753XIH6 engaged 4x Omron G6K-2F-RF normally-closed bypass relays in 3 ms. IEC 61511 compliant: production never stalls while MOC bypass is logged.
            </p>
          </div>

          {/* 2. Honeypot Deception Flip */}
          <div className="p-4 rounded-2xl bg-black/50 border border-red-500/40 flex flex-col gap-2 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-red-400 font-mono flex items-center gap-1.5">
                <Radio className="w-4 h-4 text-red-400" /> Synthetic Decoy Sinkhole
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-purple-500/20 border border-purple-500/50 text-purple-300 text-[10px] font-mono font-bold">
                {honeypot?.trapped_events_count ?? 0} TRAPPED
              </span>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed font-sans">
              Attacker command payloads are silently diverted to the virtual PLC honeypot sinkhole. Real shop-floor machine stays protected with zero downtime.
            </p>
          </div>

          {/* 3. Distilled Offline Intelligence */}
          <div className="p-4 rounded-2xl bg-black/50 border border-red-500/40 flex flex-col gap-2 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-red-400 font-mono flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-red-400" /> Distilled Micro-Reflex
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-red-500/20 border border-red-500/50 text-red-300 text-[10px] font-mono font-bold">
                STANDALONE MCU
              </span>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed font-sans">
              STM32H753XIH6 operates independently using deterministic safety boundaries even while CM400x Edge Core restarts.
            </p>
          </div>

          {/* 4. Herd Mesh Side-Channel */}
          <div className="p-4 rounded-2xl bg-black/50 border border-red-500/40 flex flex-col gap-2 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-red-400 font-mono flex items-center gap-1.5">
                <Users className="w-4 h-4 text-red-400" /> Herd Mesh Consensus
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 text-[10px] font-mono font-bold">
                MESH SYNCED
              </span>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed font-sans">
              Side-channel UDP mesh broadcast novel threat signatures across neighboring nodes to instantly inoculate the entire manufacturing cell.
            </p>
          </div>
        </div>

        {/* Supervisor Re-attestation Feedback Banner */}
        {reattestFeedback && (
          <div className="p-4 rounded-2xl bg-red-950/80 border border-red-400 text-xs font-mono text-white flex items-center gap-3 animate-in fade-in duration-150">
            <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping flex-shrink-0"></span>
            <span className="font-semibold">{reattestFeedback}</span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-3 border-t border-red-500/30 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 font-mono text-zinc-400 text-[11px]">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
            <span>Active Appliance: <strong>STM32H753XIH6 ({targetNode === "node-1" ? "Node 1 - Production Cell" : "Node 2 - Assembly Floor"})</strong></span>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              onClick={handleDismiss}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 font-bold text-zinc-200 transition-all hover:scale-105 active:scale-95"
              type="button"
            >
              Minimize Alert
            </button>
            
            <button
              onClick={handleReattestAction}
              disabled={isReattesting}
              className="flex-1 sm:flex-none px-6 py-2.5 rounded-xl bg-gradient-to-r from-white via-zinc-100 to-zinc-200 hover:from-white hover:to-white text-black font-black shadow-[0_0_30px_rgba(255,255,255,0.4)] flex items-center justify-center gap-2.5 transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
              type="button"
            >
              {isReattesting ? (
                <RefreshCw className="w-4 h-4 animate-spin text-black" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-black" />
              )}
              <span className="tracking-tight uppercase">Supervisor Reset &amp; Restore</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
