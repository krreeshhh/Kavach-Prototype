"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { getDevices, getFindings } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import ThemeToggle from "./ThemeToggle";
import NotificationPopover from "@/components/NotificationPopover";
import ReportExportModal from "@/components/ReportExportModal";
import {
  Search,
  RefreshCw,
  Plus,
  Bell,
  Download,
  X,
  Cpu,
  ShieldAlert,
  ArrowRight,
  Sparkles,
  LayoutGrid,
  Network,
  Sliders,
} from "lucide-react";

interface TopHeaderProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onScanClick: () => void;
  isScanning?: boolean;
}

export default function TopHeader({
  searchQuery,
  onSearchChange,
  onScanClick,
  isScanning = false,
}: TopHeaderProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(3);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const { data: devices = [] } = useQuery({
    queryKey: ["devices"],
    queryFn: getDevices,
    staleTime: 30000,
  });

  const { data: findings = [] } = useQuery({
    queryKey: ["findings"],
    queryFn: () => getFindings(),
    staleTime: 30000,
  });

  // Close search dropdown on click outside or escape
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchFocused(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const userInitials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "AD";

  const q = searchQuery.trim().toLowerCase();

  // Filtered devices
  const matchingDevices = q
    ? devices.filter(
        (d) =>
          d.hostname?.toLowerCase().includes(q) ||
          d.ip_address.toLowerCase().includes(q) ||
          d.vendor.toLowerCase().includes(q) ||
          d.model.toLowerCase().includes(q) ||
          d.category.toLowerCase().includes(q) ||
          d.location?.toLowerCase().includes(q)
      )
    : [];

  // Filtered findings
  const matchingFindings = q
    ? findings.filter(
        (f) =>
          f.title.toLowerCase().includes(q) ||
          f.plain_language_title?.toLowerCase().includes(q) ||
          f.plain_language_description?.toLowerCase().includes(q) ||
          f.plain_language_fix?.toLowerCase().includes(q) ||
          f.cve_id?.toLowerCase().includes(q) ||
          f.severity.toLowerCase().includes(q)
      )
    : [];

  // Navigation shortcuts matching query
  const navShortcuts = [
    { label: "Dashboard", href: "/", icon: LayoutGrid, desc: "Operational posture & status" },
    { label: "Device Map", href: "/device-map", icon: Network, desc: "L2/L3 parent-child tree" },
    { label: "Findings", href: "/findings", icon: ShieldAlert, desc: "Vulnerabilities & safeguards" },
    { label: "Alerts", href: "/alerts", icon: Bell, desc: "Historical risk & telemetry audits" },
    { label: "Settings", href: "/settings", icon: Sliders, desc: "Appliance & network configuration" },
  ].filter((s) => q && (s.label.toLowerCase().includes(q) || s.desc.toLowerCase().includes(q)));

  const hasResults = matchingDevices.length > 0 || matchingFindings.length > 0 || navShortcuts.length > 0;
  const showSearchDropdown = isSearchFocused && q.length > 0;

  const handleSelectResult = (url: string) => {
    setIsSearchFocused(false);
    router.push(url);
  };

  return (
    <>
      <header className="w-full glass-card rounded-[28px] px-6 py-3.5 flex flex-col md:flex-row items-center justify-between gap-4 sticky top-0 z-30 transition-all duration-200">
        {/* Workable Spotlight Search Bar (Apex Tooling location pill removed) */}
        <div ref={searchContainerRef} className="relative flex-1 max-w-md w-full">
          <div className="relative w-full">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 pointer-events-none" />
            <input
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              className="w-full pl-10 pr-9 py-2 text-xs font-medium rounded-full bg-white/50 dark:bg-white/10 border border-white/80 dark:border-white/20 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:bg-white/90 dark:focus:bg-zinc-900 focus:ring-2 focus:ring-black/15 dark:focus:ring-white/25 transition-all backdrop-blur-sm"
              placeholder="Search machines, factory lines, or warnings (e.g. Haas, Line 2)..."
              type="text"
            />
            {searchQuery && (
              <button
                onClick={() => {
                  onSearchChange("");
                  setIsSearchFocused(false);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-black/10 dark:bg-white/10 hover:bg-black/20 dark:hover:bg-white/20 text-slate-500 dark:text-zinc-400 flex items-center justify-center transition-colors"
                title="Clear search"
                type="button"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            )}
          </div>

          {/* Instant Spotlight Search Results Dropdown */}
          {showSearchDropdown && (
            <div
              className="absolute left-0 right-0 top-12 rounded-3xl glass-card p-3.5 shadow-2xl border border-white/80 dark:border-white/15 z-50 animate-in fade-in zoom-in-95 duration-150 max-h-96 overflow-y-auto custom-scrollbar backdrop-blur-2xl"
              style={{
                boxShadow: "0 20px 50px rgba(0, 0, 0, 0.35)",
              }}
            >
              {!hasResults ? (
                <div className="py-6 text-center text-xs text-slate-500 dark:text-zinc-400 flex flex-col items-center gap-1.5">
                  <Search className="w-5 h-5 text-slate-400 opacity-60" />
                  <span>No machines or warnings found for &ldquo;{searchQuery}&rdquo;</span>
                  <span className="text-[10px] text-slate-400">Try searching &quot;Haas&quot;, &quot;Siemens&quot;, &quot;Line 2&quot;, or &quot;CNC&quot;</span>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Matching Devices */}
                  {matchingDevices.length > 0 && (
                    <div>
                      <div className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider px-2 pb-1.5 flex items-center justify-between">
                        <span>Factory Machines ({matchingDevices.length})</span>
                      </div>
                      <div className="space-y-1">
                        {matchingDevices.map((d) => (
                          <div
                            key={d.id}
                            onClick={() => handleSelectResult(`/device-map?highlight=${d.id}`)}
                            className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer transition-colors flex items-center justify-between group"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-7 h-7 rounded-lg bg-black/5 dark:bg-white/10 flex items-center justify-center text-slate-700 dark:text-zinc-300 flex-shrink-0">
                                <Cpu className="w-3.5 h-3.5" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                  {d.hostname || d.vendor + " " + d.model}
                                </div>
                                <div className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono truncate">
                                  {d.location || "Line 1"} • {d.category}
                                </div>
                              </div>
                            </div>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-slate-700 dark:text-zinc-300">
                              {d.risk_level === "HIGH" ? "Needs Check" : "Safe"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Matching Findings */}
                  {matchingFindings.length > 0 && (
                    <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.06]">
                      <div className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider px-2 pb-1.5 flex items-center justify-between">
                        <span>Safety Warnings &amp; Advice ({matchingFindings.length})</span>
                      </div>
                      <div className="space-y-1">
                        {matchingFindings.map((f) => (
                          <div
                            key={f.id}
                            onClick={() => handleSelectResult("/findings")}
                            className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer transition-colors flex items-center justify-between group"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-7 h-7 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center flex-shrink-0">
                                <ShieldAlert className="w-3.5 h-3.5" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                  {f.plain_language_title || f.title}
                                </div>
                                <div className="text-[10px] text-slate-500 dark:text-zinc-400 truncate">
                                  {f.severity === "HIGH" ? "High Priority Check" : "Normal Check"}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                                f.severity === "CRITICAL" || f.severity === "HIGH"
                                  ? "bg-red-500/15 text-red-700 dark:text-red-300"
                                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                              }`}
                            >
                              {f.severity === "HIGH" ? "Important" : "Normal"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Matching Navigation Pages */}
                  {navShortcuts.length > 0 && (
                    <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.06]">
                      <div className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider px-2 pb-1.5">
                        Pages
                      </div>
                      <div className="space-y-1">
                        {navShortcuts.map((s) => {
                          const IconComp = s.icon;
                          return (
                            <div
                              key={s.href}
                              onClick={() => handleSelectResult(s.href)}
                              className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer transition-colors flex items-center justify-between"
                            >
                              <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-lg bg-black/5 dark:bg-white/10 flex items-center justify-center text-slate-700 dark:text-zinc-300">
                                  <IconComp className="w-3.5 h-3.5" />
                                </div>
                                <div>
                                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                                    {s.label}
                                  </div>
                                  <div className="text-[10px] text-slate-500 dark:text-zinc-400">
                                    {s.desc}
                                  </div>
                                </div>
                              </div>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action Pills, Theme Switch & Profile */}
        <div className="flex items-center gap-2.5 self-end md:self-auto relative">
          <button
            onClick={onScanClick}
            disabled={isScanning}
            className="glass-pill-dark px-4 py-2 rounded-full shadow-md text-xs font-semibold flex items-center gap-1.5 transition-all disabled:opacity-60"
            type="button"
          >
            {isScanning ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
            <span>{isScanning ? "Checking Machines..." : "Check Machines Now"}</span>
          </button>

          {/* Theme Switcher Button */}
          <ThemeToggle />

          {/* Notifications Button & Popover */}
          <div className="relative">
            <button
              onClick={() => setIsNotificationsOpen((prev) => !prev)}
              className={`w-9 h-9 rounded-full glass-card hover:bg-white dark:hover:bg-white/20 text-slate-700 dark:text-zinc-200 flex items-center justify-center transition-all relative ${
                isNotificationsOpen ? "ring-2 ring-black/20 dark:ring-white/30" : ""
              }`}
              title="Security Notifications"
              type="button"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                </span>
              )}
            </button>

            <NotificationPopover
              isOpen={isNotificationsOpen}
              onClose={() => setIsNotificationsOpen(false)}
              onUnreadCountChange={setUnreadCount}
            />
          </div>

          {/* Download Report Button */}
          <button
            onClick={() => setIsExportModalOpen(true)}
            className="w-9 h-9 rounded-full glass-card hover:bg-white dark:hover:bg-white/20 text-slate-700 dark:text-zinc-200 flex items-center justify-center transition-all"
            title="Download Security Audit Report"
            type="button"
          >
            <Download className="w-4 h-4" />
          </button>

          {/* User Avatar */}
          <div
            className="w-9 h-9 rounded-full bg-slate-900 text-white dark:bg-white dark:text-black flex items-center justify-center font-bold text-xs shadow-md ring-2 ring-white/80 dark:ring-white/20"
            title={user ? `${user.name} (${user.role})` : "Account"}
          >
            {userInitials}
          </div>
        </div>
      </header>

      {/* Security Audit Report & Telemetry Export Modal */}
      <ReportExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
      />
    </>
  );
}
