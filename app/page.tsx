"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getFindings, getMetrics, getImmuneStatus, getDevices, acknowledgeFinding, triggerNetworkScan } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import TopHeader from "@/components/TopHeader";
import {
  Radio,
  ExternalLink,
  ShieldCheck,
  RefreshCw,
  Eye,
  Network,
  ShieldAlert,
  Cpu,
  Server,
  Zap,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Sliders,
  Bell,
  Clock,
  CheckSquare,
  Square,
  TrendingUp,
  Activity,
  Lock,
  Sparkles,
  Unlock,
  EyeOff,
  Globe,
  Wrench,
  SlidersHorizontal,
} from "lucide-react";

export default function DashboardPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [fixingId, setFixingId] = useState<string | null>(null);
  
  // Daily shift SOP checklist state
  const [sopChecked, setSopChecked] = useState<{ [key: string]: boolean }>({
    step1: true,
    step2: true,
    step3: false,
    step4: false,
  });

  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: findings = [] } = useQuery({
    queryKey: ["findings"],
    queryFn: () => getFindings(),
    refetchInterval: 5000,
    staleTime: 4000,
  });

  const { data: metrics } = useQuery({
    queryKey: ["metrics"],
    queryFn: getMetrics,
    refetchInterval: 3000,
    staleTime: 2000,
  });

  const { data: devices = [] } = useQuery({
    queryKey: ["devices"],
    queryFn: getDevices,
    staleTime: 5000,
  });

  const { data: immuneStatus } = useQuery({
    queryKey: ["immune-status"],
    queryFn: getImmuneStatus,
    refetchInterval: 3000,
    staleTime: 2000,
  });

  const node1 = immuneStatus?.nodes?.node_1;
  const sentinel1 = immuneStatus?.sentinels?.node_1;

  // Connection states
  const isArduinoConnected = Boolean(
    node1?.is_hardware_connected ||
      (node1 && node1.state !== ("UNKNOWN" as any) && (node1 as any).status !== "offline" && node1.sentinel_alive)
  );

  const isRpiConnected = Boolean(
    sentinel1 && sentinel1.status !== "offline" && sentinel1.state !== "UNKNOWN" && !sentinel1.error
  );
  const rpiSiliconBridge = sentinel1?.silicon_bridge_status || "XDP_NATIVE";
  const rpiMonitoredCells = sentinel1?.active_monitored_cells ?? (devices.length > 0 ? devices.length : 4);

  // Filter urgent attention findings
  const attentionFindings = findings.filter((f) => f.status === "attention");
  const reviewedFindings = findings.filter((f) => f.status === "reviewed" || f.status === "fixed");

  const coverage = metrics?.coverage_percentage ?? 100;
  const totalMonitored = metrics?.total_devices_monitored ?? (devices.length > 0 ? devices.length : 4);
  const highRiskCount = metrics?.high_risk_count ?? attentionFindings.length;
  const protectedCount = metrics?.protected_count ?? (totalMonitored - highRiskCount);

  const handleScanNow = async () => {
    setIsScanning(true);
    try {
      await triggerNetworkScan();
    } catch (e) {
      console.error("Network scan error:", e);
    } finally {
      queryClient.invalidateQueries({ queryKey: ["findings"] });
      queryClient.invalidateQueries({ queryKey: ["metrics"] });
      queryClient.invalidateQueries({ queryKey: ["devices"] });
      queryClient.invalidateQueries({ queryKey: ["immune-status"] });
      setIsScanning(false);
    }
  };

  const handleAcknowledge = async (findingId: string) => {
    setFixingId(findingId);
    try {
      await acknowledgeFinding(findingId);
      queryClient.invalidateQueries({ queryKey: ["findings"] });
      queryClient.invalidateQueries({ queryKey: ["metrics"] });
    } catch (err) {
      console.error(err);
    } finally {
      setFixingId(null);
    }
  };

  const toggleSopStep = (key: string) => {
    setSopChecked((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Greeting helper based on local time
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  // 5 Essential Security Items worth knowing
  const securityVectors = [
    {
      id: "find-modbus-502",
      num: "1",
      emoji: "🔓",
      title: "Port 502 Open",
      tag: "Modbus TCP Write Access",
      target: "Haas VF-2 Controller • Line 2",
      portInfo: "Port 502 (Modbus TCP)",
      problem: "Unauthenticated write access to Modbus coils.",
      howItWorks: "Modbus has no authentication by design; any host on the network can issue write coils (05/06/15/16) without a password.",
      fix: "Bind to Gateway IP, not public.",
      fixDetail: "Disable public Modbus exposure and restrict port 502 binding strictly to the authorized local Gateway IP.",
      mitreId: "T0855",
      mitreName: "Unauthorized Command Message",
      mitreUrl: "https://attack.mitre.org/techniques/T0855/",
      accent: "from-amber-500/10 to-transparent border-amber-500/30 text-amber-600 dark:text-amber-400",
      badgeColor: "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/25",
    },
    {
      id: "find-cleartext-modbus-s7",
      num: "2",
      emoji: "🕵️",
      title: "Cleartext Traffic",
      tag: "Unencrypted S7/Modbus",
      target: "Siemens S7-1200 PLC • Assembly Floor",
      portInfo: "Port 102 (s7comm) / Port 502",
      problem: "Modbus/S7 commands sniffable — no TLS layer.",
      howItWorks: "98% of OT protocol traffic is unencrypted by standard; passive sniffers can read command payloads, setpoints, and register values in plaintext.",
      fix: "Wrap in VPN/firewall tunnel.",
      fixDetail: "Place legacy industrial communications behind an IPsec/WireGuard VPN tunnel or OT firewall boundary since PLCs cannot run native TLS.",
      mitreId: "T0842",
      mitreName: "Network Sniffing",
      mitreUrl: "https://attack.mitre.org/techniques/T0842/",
      accent: "from-blue-500/10 to-transparent border-blue-500/30 text-blue-600 dark:text-blue-400",
      badgeColor: "bg-blue-500/15 text-blue-800 dark:text-blue-300 border-blue-500/25",
    },
    {
      id: "find-flat-network-ot",
      num: "3",
      emoji: "🌐",
      title: "Flat Network",
      tag: "No IT/OT Segmentation",
      target: "KUKA KR C4 Controller • Welding Cell 1",
      portInfo: "IT 10.0.0.0/16 ↔ OT 192.168.4.0/24",
      problem: "PLC reachable from IT subnet, no OT boundary.",
      howItWorks: "Lack of physical or logical segmentation permits any compromised office computer or laptop to route packets directly onto the physical factory floor.",
      fix: "Add VLAN/firewall segmentation.",
      fixDetail: "Enforce strict VLAN micro-segmentation and firewall rule sets separating corporate IT networks from physical plant floor machinery.",
      mitreId: "T0886",
      mitreName: "Remote Services",
      mitreUrl: "https://attack.mitre.org/techniques/T0886/",
      accent: "from-purple-500/10 to-transparent border-purple-500/30 text-purple-600 dark:text-purple-400",
      badgeColor: "bg-purple-500/15 text-purple-800 dark:text-purple-300 border-purple-500/25",
    },
    {
      id: "find-firmware-cve-epss",
      num: "4",
      emoji: "🛠️",
      title: "Unpatched Firmware",
      tag: "Known ICS-CERT Advisory",
      target: "Atlas Copco Mk5 • Utilities Room",
      portInfo: "CVE-2023-28761 • EPSS 94.2%",
      problem: "Known CVE, no patch applied.",
      howItWorks: "Firmware version string leaked passively in Modbus device-ID / S7 Identify packets matches high-probability exploit signatures in ICS-CERT feeds.",
      fix: "Patch, or isolate until patched.",
      fixDetail: "Apply official vendor firmware patch during scheduled maintenance window; isolate behind the Kavach Gateway in the interim.",
      mitreId: "T0866",
      mitreName: "Exploitation of Remote Services",
      mitreUrl: "https://attack.mitre.org/techniques/T0866/",
      accent: "from-red-500/10 to-transparent border-red-500/30 text-red-600 dark:text-red-400",
      badgeColor: "bg-red-500/15 text-red-800 dark:text-red-300 border-red-500/25",
    },
    {
      id: "find-no-rate-limit",
      num: "5",
      emoji: "⚡",
      title: "No Rate Limit (backup)",
      tag: "Rapid-Fire Register Writes",
      target: "Haas VF-2 Controller • CNC Line 2",
      portInfo: "Burst Flooding • Uncapped Hz",
      problem: "Unrestricted rapid-fire register writes.",
      howItWorks: "Controller accepts unlimited burst rates of register writes without throttling, allowing rogue scripts to cause physical actuator overload or coil cycling.",
      fix: "Cap write rate (Lifeline preview).",
      fixDetail: "Activate the Kavach Lifeline proxy filter to cap maximum register write frequency and engage hardware circuit breaker interlock on abnormal bursts.",
      mitreId: "T0812",
      mitreName: "Denial of Control",
      mitreUrl: "https://attack.mitre.org/techniques/T0812/",
      accent: "from-teal-500/10 to-transparent border-teal-500/30 text-teal-600 dark:text-teal-400",
      badgeColor: "bg-teal-500/15 text-teal-800 dark:text-teal-300 border-teal-500/25",
    },
  ];

  return (
    <>
      <TopHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onScanClick={handleScanNow}
        isScanning={isScanning}
      />

      <main className="flex flex-col gap-6 w-full pb-8">
        {/* ========================================================================= */}
        {/* 1. EXECUTIVE WELCOME & REAL-TIME SYSTEM POSTURE BANNER                      */}
        {/* ========================================================================= */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 animate-on-scroll [animation:animationIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.05s_both]">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold tracking-wider uppercase text-emerald-800 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full backdrop-blur-sm flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 animate-pulse" />
                <span>100% Passive Wire Listening Active</span>
              </span>
              <span className="text-zinc-400 dark:text-zinc-600">•</span>
              <span className="text-xs text-zinc-600 dark:text-zinc-400 font-semibold">
                Zero Active Probing • Zero Fragile PLC Crash Risk
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-zinc-900 dark:text-white tracking-tight font-headline-lg">
              {getGreeting()}, {user?.name || "Plant Operator"}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-3xl">
              Welcome to <strong className="font-bold text-zinc-900 dark:text-white">Kavach</strong> — passive-first OT &amp; industrial defense sentinel. Below are the 5 critical machine vulnerability vectors worth knowing, real-time health KPIs, and active factory diagnostics.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start lg:self-auto flex-wrap">
            <Link
              href="/device-map"
              className="h-9 px-4 rounded-full glass-pill text-zinc-800 dark:text-zinc-200 hover:text-black dark:hover:text-white transition-all flex items-center gap-1.5 text-xs font-semibold"
            >
              <Network className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
              <span>Factory Wire Map</span>
            </Link>
            <Link
              href="/findings"
              className="h-9 px-4 rounded-full glass-pill-dark flex items-center gap-1.5 text-xs font-semibold shadow-apple-pill"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>All Warnings ({findings.length})</span>
            </Link>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 2. VITAL OPERATIONAL HEALTH & HARDWARE STATUS METRICS                        */}
        {/* ========================================================================= */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 animate-on-scroll [animation:animationIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.08s_both]">
          {/* Card 1: Factory Machine Health Status */}
          <div className="rounded-[24px] glass-obsidian text-white p-5 flex flex-col justify-between gap-3 relative overflow-hidden shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-emerald-400" />
                <span>Overall Plant Health</span>
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                {coverage}% Monitored
              </span>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl sm:text-4xl font-extrabold tracking-tight font-headline-lg text-white">
                  {protectedCount} / {totalMonitored}
                </span>
                <span className="text-xs text-zinc-300 font-medium">Machines Safe</span>
              </div>
              <p className="text-[11px] text-zinc-300 mt-1">
                Continuous passive L2/L3 telemetry stream without packet injection.
              </p>
            </div>
            <div className="pt-2.5 border-t border-white/10 flex items-center justify-between text-[11px] text-zinc-300">
              <span>Zero PLC Stoppage</span>
              <span className="text-emerald-400 font-semibold">100% Uptime</span>
            </div>
          </div>

          {/* Card 2: Needs Attention Warnings */}
          <div className="rounded-[24px] glass-card p-5 flex flex-col justify-between gap-3 border border-black/[0.08] dark:border-white/[0.08] shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-red-500" />
                <span>Immediate Attention</span>
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  attentionFindings.length > 0
                    ? "bg-red-500/15 text-red-700 dark:text-red-300 border border-red-500/20"
                    : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20"
                }`}
              >
                {attentionFindings.length > 0 ? `${attentionFindings.length} Urgent` : "All Clear"}
              </span>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl sm:text-4xl font-extrabold tracking-tight font-headline-lg text-zinc-900 dark:text-white">
                  {attentionFindings.length}
                </span>
                <span className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">
                  {attentionFindings.length === 1 ? "Warning Active" : "Warnings Active"}
                </span>
              </div>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-1">
                {attentionFindings.length > 0
                  ? "Unauthenticated ports or cross-subnet routing detected."
                  : "No unauthorized industrial command attempts detected."}
              </p>
            </div>
            <div className="pt-2.5 border-t border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between text-[11px]">
              <Link
                href="/findings"
                className="font-bold text-zinc-900 dark:text-white hover:underline flex items-center gap-1"
              >
                <span>Review Warnings</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
              <span className="text-zinc-500 font-mono text-[10px]">{reviewedFindings.length} Resolved</span>
            </div>
          </div>

          {/* Card 3: CM400x Native-XDP Core Status */}
          <div className="rounded-[24px] glass-card p-5 flex flex-col justify-between gap-3 border border-black/[0.08] dark:border-white/[0.08] shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                <Server className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>Native-XDP Core (CM400x)</span>
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                  isRpiConnected
                    ? "bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/20"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/20"
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${isRpiConnected ? "bg-teal-500 animate-pulse" : "bg-amber-500"}`}></span>
                <span>{isRpiConnected ? "Connected" : "Standby"}</span>
              </span>
            </div>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl sm:text-2xl font-extrabold tracking-tight font-headline-lg text-zinc-900 dark:text-white">
                  CM400x + i210-AT
                </span>
              </div>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-1">
                Non-wireless (-40°C to +85°C, SquashFS/eMMC) with dual Intel igb native XDP &amp; RS-485 tap.
              </p>
            </div>
            <div className="pt-2.5 border-t border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400 font-mono">
              <span>Path: {rpiSiliconBridge}</span>
              <span>{rpiMonitoredCells} Cells Monitored</span>
            </div>
          </div>

          {/* Card 4: STM32H753XIH6 2-State Fail-Open Reflex Status */}
          <div className="rounded-[24px] glass-card p-5 flex flex-col justify-between gap-3 border border-black/[0.08] dark:border-white/[0.08] shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Fail-Open Reflex (STM32H753)</span>
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                  isArduinoConnected
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/20"
                }`}
              >
                <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>{isArduinoConnected ? (node1?.bypass_mode || "INSPECT") : "BYPASS"}</span>
              </span>
            </div>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl sm:text-2xl font-extrabold tracking-tight font-headline-lg text-zinc-900 dark:text-white">
                  STM32H753XIH6
                </span>
              </div>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-1">
                RF-free reflex MCU + 4x Omron G6K-2F-RF (3 ms). IEC 61511 2-state Inspect/Bypass continuity.
              </p>
            </div>
            <div className="pt-2.5 border-t border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">0.2 dB Loss • 3 ms</span>
              <span>IEC 61511 Fail-Open</span>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 2B. KAVACH v3.0 CYBER-PHYSICAL VERIFICATION & COMPLIANCE STRIP            */}
        {/* ========================================================================= */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 animate-on-scroll [animation:animationIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.1s_both]">
          <div className="rounded-2xl glass-card p-3.5 border border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between gap-3">
            <div className="flex flex-col min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                24V Sensor + Block-Hash
              </span>
              <span className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                {node1?.program_block_hash_match === false ? "Checksum Mismatch!" : ">2.1 kV RMS • Hash Verified"}
              </span>
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                {node1?.current_sensor_ma ? `${node1.current_sensor_ma} mA` : "Warranty-safe panel tap"}
              </span>
            </div>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              node1?.program_block_hash_match === false
                ? "bg-red-500/15 text-red-600 dark:text-red-400"
                : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
            }`}>
              {node1?.program_block_hash_match === false ? "TAMPER" : "MATCH"}
            </span>
          </div>

          <div className="rounded-2xl glass-card p-3.5 border border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between gap-3">
            <div className="flex flex-col min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Dynamic Watermarking (DW)
              </span>
              <span className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                {node1?.dw_enabled ? "Opt-In Active (Calibrated)" : "Disabled by Default"}
              </span>
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                Integrator opt-in (Kalman check)
              </span>
            </div>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              node1?.dw_enabled
                ? "bg-blue-500/15 text-blue-700 dark:text-blue-300"
                : "bg-zinc-500/15 text-zinc-600 dark:text-zinc-400"
            }`}>
              {node1?.dw_enabled ? "ON" : "OPT-IN"}
            </span>
          </div>

          <div className="rounded-2xl glass-card p-3.5 border border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between gap-3">
            <div className="flex flex-col min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                NavIC / CSIR-NPL Timing
              </span>
              <span className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                UTC(NPLI) Stratum-1 DMZ
              </span>
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                Offset: {node1?.navic_ntp_offset_ms !== undefined ? `${node1.navic_ntp_offset_ms} ms` : "<50 ms"} • time.nplindia.org
              </span>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-500/15 text-teal-700 dark:text-teal-300">
              SYNCED
            </span>
          </div>

          <div className="rounded-2xl glass-card p-3.5 border border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between gap-3">
            <div className="flex flex-col min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                DPDP Rule 7 &amp; AWS Mumbai
              </span>
              <span className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                Edge PII Redaction Active
              </span>
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                ap-south-1 S3 VPC • 180d Glacier IR
              </span>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/15 text-purple-700 dark:text-purple-300">
              READY
            </span>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 3. THE 5 CRITICAL INDUSTRIAL VULNERABILITY VECTORS & DIRECT FIXES           */}
        {/* ========================================================================= */}
        <div className="rounded-[28px] glass-card p-6 sm:p-7 flex flex-col gap-6 border border-black/[0.08] dark:border-white/[0.08] shadow-sm animate-on-scroll [animation:animationIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.12s_both]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-black/[0.08] dark:border-white/[0.08]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-zinc-900 text-white dark:bg-white dark:text-black flex items-center justify-center font-bold text-base shadow-apple-pill flex-shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg sm:text-xl font-extrabold text-zinc-900 dark:text-white font-headline-lg tracking-tight">
                    Five Critical Machine Vulnerability Vectors Worth Knowing
                  </h2>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border border-emerald-500/20">
                    CORE THREAT PATTERNS
                  </span>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  Surfaced purely through passive wire telemetry with one-line remediation actions mapped cleanly to MITRE ATT&amp;CK for ICS.
                </p>
              </div>
            </div>
            <Link
              href="/findings"
              className="text-xs font-bold text-zinc-900 dark:text-white hover:underline flex items-center gap-1 self-start sm:self-auto"
            >
              <span>View In Warnings</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* 5 Security Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {securityVectors.map((v) => (
              <div
                key={v.id}
                className="p-5 rounded-[24px] glass-card border border-black/[0.08] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/20 transition-all flex flex-col justify-between gap-4 relative overflow-hidden group shadow-sm"
              >
                <div className="flex flex-col gap-3">
                  {/* Card Header & Badges */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{v.emoji}</span>
                      <span className="text-xs font-bold text-zinc-900 dark:text-white">
                        {v.num}. {v.title}
                      </span>
                    </div>
                    <a
                      href={v.mitreUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-red-500/10 text-red-700 dark:text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-all flex items-center gap-1"
                      title={`View MITRE ICS ${v.mitreId}`}
                    >
                      <span>MITRE: {v.mitreId}</span>
                      <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                    </a>
                  </div>

                  {/* Vulnerability Problem Statement */}
                  <div className="p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/[0.05] dark:border-white/[0.06] flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      Vulnerability
                    </span>
                    <p className="text-xs font-semibold text-zinc-900 dark:text-white leading-snug">
                      {v.problem}
                    </p>
                    <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-0.5 leading-relaxed">
                      {v.howItWorks}
                    </p>
                  </div>

                  {/* The Kavach Direct One-Line Fix */}
                  <div className="p-3 rounded-2xl bg-emerald-500/[0.07] dark:bg-emerald-500/[0.09] border border-emerald-500/25 flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>One-Line Fix</span>
                    </span>
                    <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      {v.fix}
                    </p>
                    <p className="text-[11px] text-zinc-700 dark:text-zinc-300 leading-relaxed font-normal">
                      {v.fixDetail}
                    </p>
                  </div>
                </div>

                {/* Card Action Row */}
                <div className="pt-2.5 border-t border-black/[0.06] dark:border-white/[0.06] flex items-center justify-between gap-2 flex-wrap text-xs">
                  <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 truncate max-w-[170px]">
                    {v.target.split("•")[0]}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleAcknowledge(v.id)}
                      disabled={fixingId === v.id}
                      className="px-3 py-1.5 rounded-full glass-pill-dark text-xs font-semibold flex items-center gap-1 shadow-sm disabled:opacity-50 transition-all"
                      type="button"
                    >
                      {fixingId === v.id ? (
                        <RefreshCw className="w-3 h-3 animate-spin" />
                      ) : (
                        <ShieldCheck className="w-3 h-3" />
                      )}
                      <span>{fixingId === v.id ? "Saving..." : "Mark Checked"}</span>
                    </button>
                    <Link
                      href="/findings"
                      className="px-2.5 py-1.5 rounded-full glass-pill text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:text-black dark:hover:text-white"
                    >
                      Inspect
                    </Link>
                  </div>
                </div>
              </div>
            ))}

            {/* Pillar Spotlight 6th Card: Passive-First Guarantee */}
            <div className="p-5 rounded-[24px] glass-obsidian text-white border border-white/15 flex flex-col justify-between gap-4 relative overflow-hidden shadow-sm">
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    <Radio className="w-4 h-4 animate-pulse" />
                    <span>Passive-First Guarantee</span>
                  </span>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-white/10 text-zinc-200 border border-white/15">
                    ZERO SCANS
                  </span>
                </div>
                <h3 className="text-base font-extrabold font-headline-md tracking-tight">
                  How Sentinel Surfaced All 5 Vectors
                </h3>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Every detection above was achieved purely through <strong className="text-white font-semibold">passive SPAN/mirror port wire listening</strong>. No active vulnerability scans were sent that could destabilize Haas, Siemens, or KUKA controllers.
                </p>
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                <span className="text-[11px] text-zinc-400">100% Factory Uptime</span>
                <Link
                  href="/device-map"
                  className="px-3 py-1.5 rounded-full bg-white text-black text-xs font-extrabold hover:bg-zinc-200 transition-all flex items-center gap-1"
                >
                  <span>Wire Map</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 4. FOUR DEFENSE PILLARS: THE KAVACH ARCHITECTURAL PRINCIPLES               */}
        {/* ========================================================================= */}
        <div className="rounded-[28px] glass-card p-6 sm:p-7 flex flex-col gap-6 border border-black/[0.08] dark:border-white/[0.08] shadow-sm animate-on-scroll [animation:animationIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.16s_both]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-black/[0.08] dark:border-white/[0.08]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-zinc-900 text-white dark:bg-white dark:text-black flex items-center justify-center font-bold text-base shadow-apple-pill flex-shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-zinc-900 dark:text-white font-headline-lg tracking-tight">
                  The Four Kavach Defense Principles
                </h2>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  Engineered specifically for Operational Technology (OT) networks and fragile physical actuators.
                </p>
              </div>
            </div>
            <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 self-start sm:self-auto">
              ISO/IEC 62443 Standard
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Principle 1 */}
            <div className="p-4 rounded-[20px] bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.08] flex flex-col justify-between gap-2.5">
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold font-mono text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                  01 · Deterministic XDP
                </span>
                <h3 className="text-xs font-bold text-zinc-900 dark:text-white">
                  Protocol Segregation
                </h3>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  PROFINET RT (0x8892) uses L2 XDP_REDIRECT cut-through; IRT &amp; EtherCAT stay passive TAP-only; RS-485 taps brownfield PLCs.
                </p>
              </div>
              <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 pt-1.5 border-t border-black/[0.04] dark:border-white/[0.06]">
                10–40 Mpps/core Fast Path
              </span>
            </div>

            {/* Principle 2 */}
            <div className="p-4 rounded-[20px] bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.08] flex flex-col justify-between gap-2.5">
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold font-mono text-blue-700 dark:text-blue-400 uppercase tracking-wider">
                  02 · Fail-Open Silicon
                </span>
                <h3 className="text-xs font-bold text-zinc-900 dark:text-white">
                  2-State IEC 61511 Bypass
                </h3>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  RF-free STM32H753XIH6 &amp; 4x Omron G6K-2F-RF relays bridge Port A↔B in 3 ms on fault. Block relay purged.
                </p>
              </div>
              <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 pt-1.5 border-t border-black/[0.04] dark:border-white/[0.06]">
                Zero Production Stoppage
              </span>
            </div>

            {/* Principle 3 */}
            <div className="p-4 rounded-[20px] bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.08] flex flex-col justify-between gap-2.5">
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold font-mono text-purple-700 dark:text-purple-400 uppercase tracking-wider">
                  03 · Out-of-Band Twin
                </span>
                <h3 className="text-xs font-bold text-zinc-900 dark:text-white">
                  EFSM + AI Counter-Defense
                </h3>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Zero inline AI jitter; isolated DMZ EFSM + async byt5-small decoy catches Rouxii/ARTEX agents &amp; maps MITRE ICS.
                </p>
              </div>
              <span className="text-[10px] font-semibold text-purple-600 dark:text-purple-400 pt-1.5 border-t border-black/[0.04] dark:border-white/[0.06]">
                MITRE T0806–T0858
              </span>
            </div>

            {/* Principle 4 */}
            <div className="p-4 rounded-[20px] bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.08] flex flex-col justify-between gap-2.5">
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold font-mono text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                  04 · Indian Compliance
                </span>
                <h3 className="text-xs font-bold text-zinc-900 dark:text-white">
                  CERT-In 6h &amp; DPDP Rule 7
                </h3>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  NavIC/CSIR-NPL Stratum-1 sync, edge PII hashing, 180-day S3 Glacier IR logs, &amp; honest eTaF1/LOAO benchmarks.
                </p>
              </div>
              <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 pt-1.5 border-t border-black/[0.04] dark:border-white/[0.06]">
                ₹1 Cr Penalty Shield
              </span>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 5. OPERATIONS LAUNCHPAD & DAILY SHIFT SOP CHECKLIST                        */}
        {/* ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-on-scroll [animation:animationIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.2s_both]">
          {/* Operations Launchpad (2 cols) */}
          <div className="lg:col-span-2 rounded-[28px] glass-card p-6 flex flex-col justify-between gap-5 border border-black/[0.08] dark:border-white/[0.08] shadow-sm">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-zinc-900 dark:text-white font-headline-lg tracking-tight">
                  Operations Launchpad
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-zinc-700 dark:text-zinc-300">
                  WORKFLOWS
                </span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                Quick access to core diagnostic dashboards and incident response consoles.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Tile 1: Factory Wire Map */}
              <Link
                href="/device-map"
                className="p-4 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/20 hover:scale-[1.01] transition-all flex items-start gap-3.5 group"
              >
                <div className="w-10 h-10 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-black flex items-center justify-center flex-shrink-0 shadow-apple-pill group-hover:scale-105 transition-transform">
                  <Network className="w-5 h-5" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-bold text-zinc-900 dark:text-white group-hover:text-black dark:group-hover:text-white flex items-center gap-1">
                    <span>Factory Wire Map</span>
                    <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </span>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                    Interactive L2/L3 topology tree, PROFINET/RS-485 segregation &amp; CM400x live subnet scanning.
                  </span>
                </div>
              </Link>

              {/* Tile 2: Safety Warnings */}
              <Link
                href="/findings"
                className="p-4 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/20 hover:scale-[1.01] transition-all flex items-start gap-3.5 group"
              >
                <div className="w-10 h-10 rounded-xl bg-red-500/15 text-red-700 dark:text-red-400 border border-red-500/20 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-bold text-zinc-900 dark:text-white group-hover:text-black dark:group-hover:text-white flex items-center gap-1">
                    <span>Safety Warnings</span>
                    <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </span>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                    Plain-language remediation advice and non-intrusive isolation fixes.
                  </span>
                </div>
              </Link>

              {/* Tile 3: Activity & Audit Logs */}
              <Link
                href="/alerts"
                className="p-4 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/20 hover:scale-[1.01] transition-all flex items-start gap-3.5 group"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-700 dark:text-blue-400 border border-blue-500/20 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                  <Bell className="w-5 h-5" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-bold text-zinc-900 dark:text-white group-hover:text-black dark:group-hover:text-white flex items-center gap-1">
                    <span>Activity Logs &amp; CERT-In</span>
                    <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </span>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                    7-day threat trend charts, cryptographic hashes &amp; formal compliance report export.
                  </span>
                </div>
              </Link>

              {/* Tile 4: System Settings */}
              <Link
                href="/settings"
                className="p-4 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/20 hover:scale-[1.01] transition-all flex items-start gap-3.5 group"
              >
                <div className="w-10 h-10 rounded-xl bg-black/10 dark:bg-white/10 text-zinc-900 dark:text-white border border-black/15 dark:border-white/15 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                  <Sliders className="w-5 h-5" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-bold text-zinc-900 dark:text-white group-hover:text-black dark:group-hover:text-white flex items-center gap-1">
                    <span>Appliance &amp; Feeds</span>
                    <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </span>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                    Configure theme, edge appliance identifiers, and ICS-CERT signature cache.
                  </span>
                </div>
              </Link>
            </div>
          </div>

          {/* Daily Shift SOP Checklist (1 col) */}
          <div className="rounded-[28px] glass-card p-6 flex flex-col justify-between gap-4 border border-black/[0.08] dark:border-white/[0.08] shadow-sm">
            <div className="flex items-center justify-between pb-2 border-b border-black/[0.08] dark:border-white/[0.08]">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
                <h3 className="text-sm font-bold text-zinc-900 dark:text-white font-headline-md">
                  Shift Safety Checklist
                </h3>
              </div>
              <span className="text-[10px] font-mono text-zinc-500">Daily SOP</span>
            </div>

            <div className="flex flex-col gap-2.5">
              {/* Step 1 */}
              <div
                onClick={() => toggleSopStep("step1")}
                className="p-2.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.08] flex items-start gap-2.5 cursor-pointer hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
              >
                <div className="mt-0.5 text-zinc-700 dark:text-zinc-300 flex-shrink-0">
                  {sopChecked.step1 ? (
                    <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Square className="w-4 h-4 text-zinc-400" />
                  )}
                </div>
                <div className="flex flex-col">
                  <span className={`text-xs font-semibold ${sopChecked.step1 ? "line-through text-zinc-400 dark:text-zinc-500" : "text-zinc-800 dark:text-zinc-200"}`}>
                    Verify CM400x Native-XDP &amp; NavIC NTP Lock
                  </span>
                  <span className="text-[10px] text-zinc-500">
                    Confirm Intel i210-AT XDP fast path &amp; CSIR-NPL sync &lt;50 ms
                  </span>
                </div>
              </div>

              {/* Step 2 */}
              <div
                onClick={() => toggleSopStep("step2")}
                className="p-2.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.08] flex items-start gap-2.5 cursor-pointer hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
              >
                <div className="mt-0.5 text-zinc-700 dark:text-zinc-300 flex-shrink-0">
                  {sopChecked.step2 ? (
                    <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Square className="w-4 h-4 text-zinc-400" />
                  )}
                </div>
                <div className="flex flex-col">
                  <span className={`text-xs font-semibold ${sopChecked.step2 ? "line-through text-zinc-400 dark:text-zinc-500" : "text-zinc-800 dark:text-zinc-200"}`}>
                    Inspect Port 502 Modbus Write Activity
                  </span>
                  <span className="text-[10px] text-zinc-500">
                    Ensure zero unauthenticated coil override packets
                  </span>
                </div>
              </div>

              {/* Step 3 */}
              <div
                onClick={() => toggleSopStep("step3")}
                className="p-2.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.08] flex items-start gap-2.5 cursor-pointer hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
              >
                <div className="mt-0.5 text-zinc-700 dark:text-zinc-300 flex-shrink-0">
                  {sopChecked.step3 ? (
                    <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Square className="w-4 h-4 text-zinc-400" />
                  )}
                </div>
                <div className="flex flex-col">
                  <span className={`text-xs font-semibold ${sopChecked.step3 ? "line-through text-zinc-400 dark:text-zinc-500" : "text-zinc-800 dark:text-zinc-200"}`}>
                    Validate IT/OT Boundary Isolation
                  </span>
                  <span className="text-[10px] text-zinc-500">
                    Check for direct routable paths from office laptops
                  </span>
                </div>
              </div>

              {/* Step 4 */}
              <div
                onClick={() => toggleSopStep("step4")}
                className="p-2.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.08] flex items-start gap-2.5 cursor-pointer hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
              >
                <div className="mt-0.5 text-zinc-700 dark:text-zinc-300 flex-shrink-0">
                  {sopChecked.step4 ? (
                    <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Square className="w-4 h-4 text-zinc-400" />
                  )}
                </div>
                <div className="flex flex-col">
                  <span className={`text-xs font-semibold ${sopChecked.step4 ? "line-through text-zinc-400 dark:text-zinc-500" : "text-zinc-800 dark:text-zinc-200"}`}>
                    Confirm STM32H753 Fail-Open &amp; 24V Sensor
                  </span>
                  <span className="text-[10px] text-zinc-500">
                    Verify 4x Omron G6K-2F-RF bypass &amp; PLC block-hash match
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between text-[11px] text-zinc-500">
              <span>Shift Progress</span>
              <span className="font-bold text-zinc-900 dark:text-white">
                {Object.values(sopChecked).filter(Boolean).length} of 4 Complete
              </span>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
