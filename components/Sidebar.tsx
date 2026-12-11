"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { getMetrics, getImmuneStatus } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import ModbusBridgeModal from "@/components/ModbusBridgeModal";

import {
  LayoutGrid,
  Network,
  ShieldAlert,
  Bell,
  Sliders,
  GitFork,
  Server,
  Wifi,
  Radio,
  LogOut,
  Cpu,
  Usb,
  CheckCircle2,
  AlertCircle,
  Activity,
  Zap,
} from "lucide-react";

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [isBridgeModalOpen, setIsBridgeModalOpen] = useState(false);
  
  const { data: metrics } = useQuery({
    queryKey: ["metrics"],
    queryFn: getMetrics,
  });

  const { data: immuneStatus } = useQuery({
    queryKey: ["immune-status"],
    queryFn: getImmuneStatus,
    refetchInterval: 3000,
  });

  const needsAttentionCount = metrics?.needs_attention_count ?? 2;
  const node1 = immuneStatus?.nodes?.node_1;
  const sentinel1 = immuneStatus?.sentinels?.node_1;

  // Arduino Uno Q connection state
  const isBoardConnected = Boolean(
    node1?.is_hardware_connected ||
      (node1 && node1.state !== ("UNKNOWN" as any) && (node1 as any).status !== "offline" && node1.sentinel_alive)
  );
  const isPhysicalSerial = Boolean(node1?.is_hardware_connected);
  const serialPort = node1?.serial_port || (isPhysicalSerial ? "/dev/ttyACM1" : null);

  // Raspberry Pi 4 Model B connection state
  const isRpiConnected = Boolean(
    sentinel1 && sentinel1.status !== "offline" && sentinel1.state !== "UNKNOWN" && !sentinel1.error
  );
  const rpiSiliconBridge = sentinel1?.silicon_bridge_status || "XDP_NATIVE";
  const rpiMonitoredCells = sentinel1?.active_monitored_cells ?? 0;

  const navItems = [
    { href: "/", label: "Overview", icon: LayoutGrid, badge: null },
    { href: "/device-map", label: "Factory Machines", icon: Network, badge: null },
    {
      href: "/findings",
      label: "Safety Warnings",
      icon: ShieldAlert,
      badge: needsAttentionCount,
      badgeColor:
        "bg-black/10 text-zinc-900 dark:bg-white/15 dark:text-white border border-black/10 dark:border-white/10",
    },
    {
      href: "/alerts",
      label: "Activity Logs",
      icon: Bell,
      badge: null,
      badgeColor:
        "bg-black/10 text-zinc-800 dark:bg-white/15 dark:text-white border border-black/10 dark:border-white/10",
    },
    { href: "/settings", label: "Settings", icon: Sliders, badge: null },
  ];

  const userInitials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "OP";

  return (
    <aside className="w-64 flex-shrink-0 h-full rounded-[30px] glass-card p-5 flex flex-col justify-between gap-6 z-20 overflow-y-auto transition-all duration-200">
      <div className="flex flex-col gap-6">
        {/* Logo Section with Kavach Brand */}
        <div className="flex items-center px-1.5 py-1">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl overflow-hidden shadow-md relative border border-white/40 dark:border-white/20 flex items-center justify-center bg-slate-900 transition-transform duration-200 group-hover:scale-105 flex-shrink-0">
              <Image
                src="/Kavach-light.png"
                alt="Kavach Logo"
                width={40}
                height={40}
                className="w-full h-full object-cover block dark:hidden"
                priority
              />
              <Image
                src="/Kavach-dark.png"
                alt="Kavach Logo"
                width={40}
                height={40}
                className="w-full h-full object-cover hidden dark:block"
                priority
              />
            </div>
            <div className="flex flex-col">
              <span className="font-headline-lg text-lg font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                KAVACH
              </span>
              <span className="text-[9px] font-bold text-slate-500 dark:text-zinc-400 tracking-widest uppercase font-mono">
                Machine Safety Shield
              </span>
            </div>
          </Link>
        </div>

        {/* Navigation Menu */}
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const IconComponent = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl transition-all font-medium text-sm ${
                  isActive
                    ? "glass-pill-dark font-semibold shadow-md"
                    : "text-slate-600 dark:text-zinc-400 hover:bg-white/40 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  <IconComponent
                    className={`w-4 h-4 ${
                      isActive
                        ? ""
                        : "text-slate-500 dark:text-zinc-400"
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
                {item.badge !== null && item.badge > 0 && (
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      isActive
                        ? "bg-red-500/25 text-red-200 border border-red-400/30"
                        : item.badgeColor || "bg-white/60 text-slate-700 dark:bg-white/10 dark:text-zinc-300"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Telemetry, Hardware Board Status & User Profile */}
      <div className="flex flex-col gap-2.5">
        
        {/* Raspberry Pi 4 Model B Live Connection Status */}
        <div 
          className={`rounded-2xl p-3 flex flex-col gap-2 border transition-all shadow-sm ${
            isRpiConnected
              ? "bg-teal-500/10 dark:bg-teal-500/15 border-teal-500/30 hover:border-teal-500/50 hover:bg-teal-500/20"
              : "bg-amber-500/10 dark:bg-amber-500/15 border-amber-500/30 hover:border-amber-500/50"
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <div className={`w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 ${
                isRpiConnected
                  ? "bg-teal-500 text-white shadow-sm"
                  : "bg-amber-500 text-white shadow-sm"
              }`}>
                <Server className="w-3.5 h-3.5" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  CM400x Edge Core
                </span>
                <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono truncate">
                  {isRpiConnected ? `i210-AT • ${rpiSiliconBridge}` : "No Connection"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-shrink-0">
              <span className="relative flex h-2 w-2">
                {isRpiConnected && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                )}
                <span className={`relative inline-flex rounded-full h-2 w-2 ${
                  isRpiConnected ? "bg-teal-500" : "bg-amber-500"
                }`}></span>
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-black/5 dark:border-white/10 font-medium">
            <span className="text-slate-600 dark:text-zinc-300 flex items-center gap-1">
              <Activity className="w-3 h-3 text-slate-400 dark:text-zinc-400" />
              {isRpiConnected ? `${rpiMonitoredCells} Cells` : "Sentinel MPU"}
            </span>
            <span className={`font-bold inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] ${
              isRpiConnected
                ? "bg-teal-500/20 text-teal-700 dark:text-teal-300"
                : "bg-amber-500/20 text-amber-700 dark:text-amber-300"
            }`}>
              {isRpiConnected ? (
                <>
                  <CheckCircle2 className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                  Connected
                </>
              ) : (
                <>
                  <AlertCircle className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                  Disconnected
                </>
              )}
            </span>
          </div>
        </div>

        {/* Hardware Board Live Connection Status */}
        <div 
          onClick={() => setIsBridgeModalOpen(true)}
          className={`rounded-2xl p-3 flex flex-col gap-2 border transition-all cursor-pointer group shadow-sm ${
            isBoardConnected
              ? "bg-emerald-500/10 dark:bg-emerald-500/15 border-emerald-500/30 hover:border-emerald-500/50 hover:bg-emerald-500/20"
              : "bg-amber-500/10 dark:bg-amber-500/15 border-amber-500/30 hover:border-amber-500/50"
          }`}
          title="Click to view Hardware Diagnostic, 2-State Bypass & Protocol Tap details"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <div className={`w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 ${
                isBoardConnected
                  ? "bg-emerald-500 text-white shadow-sm"
                  : "bg-amber-500 text-white shadow-sm"
              }`}>
                <Cpu className="w-3.5 h-3.5" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  STM32H753XIH6
                </span>
                <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono truncate">
                  {isPhysicalSerial && serialPort ? serialPort : (isBoardConnected ? "RF-Free • 4x Omron G6K-2F-RF" : "No Serial Port")}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-shrink-0">
              <span className="relative flex h-2 w-2">
                {isBoardConnected && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                )}
                <span className={`relative inline-flex rounded-full h-2 w-2 ${
                  isBoardConnected ? "bg-emerald-500" : "bg-amber-500"
                }`}></span>
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-black/5 dark:border-white/10 font-medium">
            <span className="text-slate-600 dark:text-zinc-300 flex items-center gap-1">
              <Usb className="w-3 h-3 text-slate-400 dark:text-zinc-400" />
              2-State Fail-Open
            </span>
            <span className={`font-bold inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] ${
              isBoardConnected
                ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                : "bg-amber-500/20 text-amber-700 dark:text-amber-300"
            }`}>
              {isBoardConnected ? (
                <>
                  <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                  {node1?.bypass_mode || (node1?.state === "DEAD_MAN" || node1?.state === "ISOLATE" || node1?.state === "BYPASS" ? "BYPASS" : "INSPECT")}
                </>
              ) : (
                <>
                  <AlertCircle className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                  Disconnected
                </>
              )}
            </span>
          </div>
        </div>

        {/* User Card with Sign Out Button */}
        <div className="rounded-2xl glass-card p-2.5 flex items-center justify-between border border-white/60 dark:border-white/10 shadow-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-slate-900 text-white dark:bg-white dark:text-black font-bold text-[11px] flex items-center justify-center flex-shrink-0 shadow-sm border border-white/20">
              {userInitials}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {user?.name || "Operator"}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-zinc-400 capitalize truncate font-mono">
                {user?.role || "user"}
              </span>
            </div>
          </div>
          <button
            onClick={() => logout()}
            className="p-1.5 rounded-xl hover:bg-red-500/15 text-slate-500 hover:text-red-600 dark:text-zinc-400 dark:hover:text-red-400 transition-colors flex-shrink-0"
            title="Sign Out"
            type="button"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Interactive Modbus Bridge Diagnostic Modal */}
      <ModbusBridgeModal
        isOpen={isBridgeModalOpen}
        onClose={() => setIsBridgeModalOpen(false)}
      />
    </aside>
  );
}


