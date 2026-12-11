"use client";

import React, { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getFindings, getDevices, getMetrics, getImmuneStatus, triggerNetworkScan } from "@/lib/api";
import TopHeader from "@/components/TopHeader";
import OverviewHeroCards from "@/components/OverviewHeroCards";
import FindingCard from "@/components/FindingCard";
import ReportExportModal from "@/components/ReportExportModal";
import { FileText, SlidersHorizontal, SearchX } from "lucide-react";

export default function FindingsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "attention" | "reviewed" | "ignored">(
    "attention"
  );
  const [isScanning, setIsScanning] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  const queryClient = useQueryClient();

  const { data: findings = [] } = useQuery({
    queryKey: ["findings"],
    queryFn: () => getFindings(),
  });

  const { data: devices = [] } = useQuery({
    queryKey: ["devices"],
    queryFn: getDevices,
  });

  const { data: metrics } = useQuery({
    queryKey: ["metrics"],
    queryFn: getMetrics,
  });

  const { data: immuneStatus } = useQuery({
    queryKey: ["immune-status"],
    queryFn: getImmuneStatus,
    refetchInterval: 4000,
    staleTime: 3000,
  });

  // Calculate counts for filter pills
  const counts = useMemo(() => {
    const all = findings.length;
    const attention = findings.filter((f) => f.status === "attention").length;
    const reviewed = findings.filter((f) => f.status === "reviewed" || f.status === "fixed").length;
    const ignored = findings.filter((f) => f.status === "ignored").length;
    return { all, attention, reviewed, ignored };
  }, [findings]);

  // Filter findings based on active tab and search query
  const filteredFindings = useMemo(() => {
    return findings.filter((f) => {
      let matchesFilter = false;
      if (activeFilter === "all") matchesFilter = true;
      else if (activeFilter === "reviewed") matchesFilter = f.status === "reviewed" || f.status === "fixed";
      else matchesFilter = f.status === activeFilter;

      if (!matchesFilter) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const titleMatch =
        f.title.toLowerCase().includes(q) || f.plain_language_title.toLowerCase().includes(q);
      const descMatch = f.plain_language_description.toLowerCase().includes(q);
      const fixMatch = f.plain_language_fix.toLowerCase().includes(q);
      const cveMatch = f.cve_id?.toLowerCase().includes(q);
      return titleMatch || descMatch || fixMatch || cveMatch;
    });
  }, [findings, activeFilter, searchQuery]);

  const handleScanNow = async () => {
    setIsScanning(true);
    try {
      await triggerNetworkScan();
    } finally {
      queryClient.invalidateQueries({ queryKey: ["findings"] });
      queryClient.invalidateQueries({ queryKey: ["metrics"] });
      queryClient.invalidateQueries({ queryKey: ["devices"] });
      setIsScanning(false);
    }
  };

  const getDeviceForFinding = (deviceId: string) => {
    return devices.find((d) => d.id === deviceId);
  };

  return (
    <>
      <TopHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onScanClick={handleScanNow}
        isScanning={isScanning}
      />

      <main className="flex flex-col gap-6 w-full pb-8">
        {/* Header Banner */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 animate-on-scroll [animation:animationIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.05s_both]">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold tracking-wider uppercase text-zinc-900 dark:text-zinc-100 bg-black/5 dark:bg-white/10 border border-black/10 dark:border-white/15 px-2.5 py-0.5 rounded-full backdrop-blur-sm">
                Machine Safety Checks
              </span>
              <span className="text-zinc-400 dark:text-zinc-600">•</span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">
                Live Wire Watch
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white tracking-tight font-headline-lg">
              Factory Machine Safety Warnings
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
              Simple advice to keep your factory machines running safely with zero stoppage.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            <button
              onClick={() => setIsExportModalOpen(true)}
              className="h-9 px-4 rounded-full apple-pill-dark text-zinc-800 dark:text-zinc-200 hover:text-black dark:hover:text-white transition-all flex items-center gap-1.5 text-xs font-semibold"
              type="button"
            >
              <FileText className="w-4 h-4 text-zinc-600 dark:text-zinc-400" />
              <span>Download Report</span>
            </button>
          </div>
        </div>

        {/* Overview Hero Stat Cards */}
        <OverviewHeroCards metrics={metrics} sentinelNode1={immuneStatus?.sentinels?.node_1} />

        {/* Filter Chips & Machine Search Row (Clean rounded segmented glass bar) */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-1.5 rounded-2xl glass-card animate-on-scroll [animation:animationIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.1s_both]">
          <div className="flex items-center gap-1 overflow-x-auto p-0.5" id="findingsFilterGroup">
            <button
              onClick={() => setActiveFilter("all")}
              className={`filter-pill h-8 px-3.5 rounded-full text-xs font-semibold transition-all flex items-center gap-2 ${
                activeFilter === "all"
                  ? "glass-pill-dark shadow-sm"
                  : "text-slate-600 dark:text-zinc-400 hover:bg-white/60 dark:hover:bg-white/10"
              }`}
              type="button"
            >
              <span>All</span>
              <span
                className={`px-1.5 py-0.2 text-[11px] rounded-full ${
                  activeFilter === "all"
                    ? "bg-black/10 dark:bg-black/20 font-bold"
                    : "bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-zinc-300"
                }`}
              >
                {counts.all}
              </span>
            </button>
            <button
              onClick={() => setActiveFilter("attention")}
              className={`filter-pill h-8 px-3.5 rounded-full text-xs font-semibold transition-all flex items-center gap-2 ${
                activeFilter === "attention"
                  ? "glass-pill-dark shadow-sm"
                  : "text-slate-600 dark:text-zinc-400 hover:bg-white/60 dark:hover:bg-white/10"
              }`}
              type="button"
            >
              <span>Needs Check</span>
              <span
                className={`px-1.5 py-0.2 text-[11px] rounded-full ${
                  activeFilter === "attention"
                    ? "bg-red-500/30 text-red-700 dark:text-red-700 font-bold"
                    : "bg-red-500/15 text-red-700 dark:text-red-300 font-bold"
                }`}
              >
                {counts.attention}
              </span>
            </button>
            <button
              onClick={() => setActiveFilter("reviewed")}
              className={`filter-pill h-8 px-3.5 rounded-full text-xs font-semibold transition-all flex items-center gap-2 ${
                activeFilter === "reviewed"
                  ? "glass-pill-dark shadow-sm"
                  : "text-slate-600 dark:text-zinc-400 hover:bg-white/60 dark:hover:bg-white/10"
              }`}
              type="button"
            >
              <span>Checked &amp; Protected</span>
              <span
                className={`px-1.5 py-0.2 text-[11px] rounded-full ${
                  activeFilter === "reviewed"
                    ? "bg-black/10 dark:bg-black/20 font-bold"
                    : "bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-zinc-300 font-bold"
                }`}
              >
                {counts.reviewed}
              </span>
            </button>
            <button
              onClick={() => setActiveFilter("ignored")}
              className={`filter-pill h-8 px-3.5 rounded-full text-xs font-semibold transition-all flex items-center gap-2 ${
                activeFilter === "ignored"
                  ? "glass-pill-dark shadow-sm"
                  : "text-slate-600 dark:text-zinc-400 hover:bg-white/60 dark:hover:bg-white/10"
              }`}
              type="button"
            >
              <span>Dismissed</span>
              <span
                className={`px-1.5 py-0.2 text-[11px] rounded-full ${
                  activeFilter === "ignored"
                    ? "bg-black/10 dark:bg-black/20 font-bold"
                    : "bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-zinc-300"
                }`}
              >
                {counts.ignored}
              </span>
            </button>
          </div>
          <div className="relative sm:w-72 px-1">
            <SlidersHorizontal className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs font-medium rounded-full bg-white/50 dark:bg-white/10 border border-white/80 dark:border-white/20 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:bg-white dark:focus:bg-zinc-900 transition-all backdrop-blur-sm"
              placeholder="Search machine or line..."
              type="text"
            />
          </div>
        </div>

        {/* Findings Feed Container */}
        <div className="flex flex-col gap-4" id="findingsFeedContainer">
          {filteredFindings.length > 0 ? (
            filteredFindings.map((finding) => {
              const dev = getDeviceForFinding(finding.device_id);
              return (
                <FindingCard
                  key={finding.id}
                  finding={finding}
                  machineName={dev?.model || dev?.hostname || finding.plain_language_title || "Protected Industrial Node"}
                  machineLocation={dev?.location || "OT Segment"}
                  machineIp={dev?.ip_address || "OT Bus"}
                />
              );
            })
          ) : (
            <div className="rounded-[26px] glass-card p-8 text-center flex flex-col items-center justify-center gap-2">
              <SearchX className="w-9 h-9 text-slate-400 dark:text-zinc-500" />
              <p className="font-bold text-slate-900 dark:text-white">
                No matching warnings found
              </p>
              <p className="text-xs text-slate-600 dark:text-zinc-400 max-w-sm">
                Try clearing your search query or selecting a different filter.
              </p>
              <button
                onClick={() => {
                  setSearchQuery("");
                  setActiveFilter("all");
                }}
                className="mt-2 px-4 py-1.5 rounded-full glass-pill-dark text-xs font-semibold shadow-sm"
                type="button"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      </main>
      <ReportExportModal isOpen={isExportModalOpen} onClose={() => setIsExportModalOpen(false)} />
    </>
  );
}
