"use client";

import React, { useState } from "react";
import { Finding, acknowledgeFinding } from "@/lib/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ShieldCheck,
  Check,
  LockOpen,
  GitFork,
  Factory,
  HelpCircle,
  Terminal,
  ChevronDown,
  Clock,
  Radio,
} from "lucide-react";

import { simplifyJargon } from "@/lib/simpleEnglish";

interface FindingCardProps {
  finding: Finding;
  machineName?: string;
  machineLocation?: string;
  machineIp?: string;
}

export default function FindingCard({
  finding,
  machineName = "Industrial Controller",
  machineLocation = "OT Segment",
  machineIp = "OT Wire",
}: FindingCardProps) {
  const [techOpen, setTechOpen] = useState(false);
  const [isReviewed, setIsReviewed] = useState(
    finding.status === "reviewed" || finding.status === "fixed"
  );
  const [isDismissed, setIsDismissed] = useState(finding.status === "ignored");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const displayTitle = simplifyJargon(finding.plain_language_title || finding.title);
  const displayDescription = simplifyJargon(finding.plain_language_description);
  const displayFix = simplifyJargon(finding.plain_language_fix);

  const queryClient = useQueryClient();

  const acknowledgeMutation = useMutation({
    mutationFn: () => acknowledgeFinding(finding.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["findings"] });
      queryClient.invalidateQueries({ queryKey: ["metrics"] });
      queryClient.invalidateQueries({ queryKey: ["devices"] });
    },
  });

  const handleAcknowledge = async () => {
    setIsSubmitting(true);
    try {
      await acknowledgeMutation.mutateAsync();
      setIsReviewed(true);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDismiss = () => {
    setIsDismissed(true);
  };

  return (
    <div
      className={`finding-card rounded-[26px] glass-card p-5 sm:p-6 transition-all flex flex-col gap-4 relative overflow-hidden animate-on-scroll [animation:animationIn_0.6s_cubic-bezier(0.16,1,0.3,1)_both] ${
        isDismissed ? "opacity-40 pointer-events-none" : ""
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          {/* Icon Box */}
          <div className="w-12 h-12 rounded-2xl glass-card-subtle flex items-center justify-center text-slate-900 dark:text-white flex-shrink-0 shadow-sm border border-white/90 dark:border-white/20">
            {finding.finding_type.includes("modbus") ? (
              <LockOpen className="w-5 h-5 text-slate-900 dark:text-white" />
            ) : (
              <GitFork className="w-5 h-5 text-slate-900 dark:text-white" />
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              {isReviewed ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-emerald-800 dark:text-emerald-300 text-xs font-bold backdrop-blur-sm">
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  Checked • Safety Switch Ready
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-500/15 border border-red-500/20 text-red-800 dark:text-red-300 text-xs font-bold backdrop-blur-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse"></span>
                  Safety Warning • Needs Check
                </span>
              )}

              <span className="text-xs font-medium text-slate-700 dark:text-zinc-300 px-2.5 py-0.5 rounded-full glass-pill">
                {finding.severity === "CRITICAL" || finding.severity === "HIGH"
                  ? "High Priority"
                  : "Normal Priority"}
              </span>

              {finding.confidence && (
                <span className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300 glass-pill px-2.5 py-0.5 rounded-full">
                  {finding.confidence}
                </span>
              )}

              {finding.mitre_attack_id && (
                <a
                  href={finding.mitre_url || `https://attack.mitre.org/techniques/${finding.mitre_attack_id}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-500/10 text-red-700 dark:text-red-400 border border-red-500/20 text-[11px] font-mono font-bold hover:bg-red-500/20 transition-all"
                  title={`MITRE ATT&CK for ICS: ${finding.mitre_technique_name || "Industrial Attack Technique"}`}
                >
                  <span>MITRE: {finding.mitre_attack_id}</span>
                </a>
              )}

              <span className="text-xs text-slate-500 dark:text-zinc-400 flex items-center gap-1">
                <Radio className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                CM400x Native-XDP Core
              </span>
            </div>

            <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight font-headline-md">
              {displayTitle}
            </h3>
            <p className="text-sm text-slate-600 dark:text-zinc-300 max-w-3xl">
              {displayDescription}
            </p>

            {/* Machine Metadata Tags */}
            <div className="flex items-center gap-2 text-slate-500 dark:text-zinc-400 text-xs pt-0.5 flex-wrap">
              <Factory className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span className="text-slate-900 dark:text-white font-semibold">{machineLocation}</span>
              <span className="text-slate-300 dark:text-zinc-600">•</span>
              <span className="text-slate-700 dark:text-zinc-300 font-medium">{machineName}</span>
              <span className="text-slate-300 dark:text-zinc-600">•</span>
              <span className="font-mono text-slate-600 dark:text-zinc-300 glass-pill px-2 py-0.5 rounded-md">
                IP: {machineIp}
              </span>
              {finding.port && (
                <>
                  <span className="text-slate-300 dark:text-zinc-600">•</span>
                  <span className="font-mono text-slate-600 dark:text-zinc-300 glass-pill px-2 py-0.5 rounded-md">
                    Wire Port: {finding.port}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 3 Structured Visual Information Blocks */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 my-1">
        {/* Block 1: How Sentinel Sees It (Passive Wire Detection) */}
        <div className="p-4 rounded-2xl bg-amber-500/[0.06] dark:bg-amber-500/[0.08] border border-amber-500/20 flex flex-col justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wide">
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            <span>1. How Sentinel Sees It (Passive)</span>
          </div>
          <p className="text-xs text-slate-700 dark:text-zinc-200 leading-relaxed font-normal">
            {finding.technical_details?.detection_method || displayDescription}
          </p>
        </div>

        {/* Block 2: Why It's Strong & Research Grounding */}
        <div className="p-4 rounded-2xl bg-blue-500/[0.06] dark:bg-blue-500/[0.08] border border-blue-500/20 flex flex-col justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-blue-800 dark:text-blue-300 uppercase tracking-wide">
            <span className="w-2 h-2 rounded-full bg-blue-500"></span>
            <span>2. Why It's Strong (ATT&amp;CK &amp; Impact)</span>
          </div>
          <p className="text-xs text-slate-700 dark:text-zinc-200 leading-relaxed font-normal">
            {finding.why_it_matters || "Maps cleanly to real research and named MITRE ATT&CK for ICS technique with zero-probe safety."}
          </p>
        </div>

        {/* Block 3: Kavach One-Line Fix */}
        <div className="p-4 rounded-2xl bg-emerald-500/[0.06] dark:bg-emerald-500/[0.08] border border-emerald-500/20 flex flex-col justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wide">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>3. One-Line Fix</span>
          </div>
          <p className="text-xs text-slate-700 dark:text-zinc-200 leading-relaxed font-semibold">
            {displayFix || finding.technical_details?.one_line_fix || "Disable public access or bind to Kavach Gateway IP."}
          </p>
        </div>
      </div>

      {/* Machine Wire & Connection Details Accordion */}
      <div className="rounded-2xl glass-card-subtle p-3 flex flex-col gap-2">
        <button
          onClick={() => setTechOpen(!techOpen)}
          className="technical-toggle flex items-center justify-between w-full text-left text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white transition-colors"
          type="button"
        >
          <div className="flex items-center gap-2">
            <Terminal className="w-3.5 h-3.5 text-slate-500 dark:text-zinc-400" />
            <span>
              Passive Telemetry &amp; Technical Wire Details (
              {finding.port
                ? `Port ${finding.port} • ${finding.protocol?.toUpperCase() || "Modbus"}`
                : "Monitored OT Segment"}
              )
            </span>
          </div>
          <ChevronDown
            className={`w-3.5 h-3.5 transform transition-transform ${
              techOpen ? "rotate-180" : "rotate-0"
            }`}
          />
        </button>

        {techOpen && (
          <div className="technical-content pt-2.5 border-t border-slate-300/40 dark:border-white/10 flex flex-col gap-1.5 text-xs font-mono text-slate-700 dark:text-zinc-300">
            {finding.port && (
              <div className="flex justify-between py-0.5">
                <span className="text-slate-500">Wire Port &amp; Protocol:</span>
                <span className="text-slate-900 dark:text-white font-medium">
                  Port {finding.port} ({finding.protocol?.toUpperCase() || "Industrial Communication Wire"})
                </span>
              </div>
            )}
            {finding.mitre_attack_id && (
              <div className="flex justify-between py-0.5">
                <span className="text-slate-500">MITRE ATT&amp;CK for ICS:</span>
                <span className="text-red-700 dark:text-red-400 font-semibold">
                  {finding.mitre_attack_id} — {finding.mitre_technique_name || "ICS Technique"}
                </span>
              </div>
            )}
            {finding.cve_id && (
              <div className="flex justify-between py-0.5">
                <span className="text-slate-500">CVE Identifier:</span>
                <span className="text-amber-700 dark:text-amber-400 font-semibold">
                  {finding.cve_id}
                </span>
              </div>
            )}
            {finding.technical_details?.epss_score && (
              <div className="flex justify-between py-0.5">
                <span className="text-slate-500">EPSS Exploit Probability:</span>
                <span className="text-red-700 dark:text-red-400 font-bold">
                  {finding.technical_details.epss_score} (EPSS-over-CVSS Prioritized)
                </span>
              </div>
            )}
            <div className="flex justify-between py-0.5">
              <span className="text-slate-500">Detection Methodology:</span>
              <span className="text-teal-700 dark:text-teal-400 font-semibold">
                100% Passive Wire Observation (Zero Active Probing / Zero PLC Crash Risk)
              </span>
            </div>
            {finding.technical_details?.firmware_version && (
              <div className="flex justify-between py-0.5">
                <span className="text-slate-500">Device Firmware Revision:</span>
                <span className="text-slate-900 dark:text-white">
                  {finding.technical_details.firmware_version}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Action Buttons Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleAcknowledge}
            disabled={isSubmitting || isReviewed}
            className={`h-9 px-5 rounded-full text-xs font-semibold transition-all flex items-center justify-center gap-2 ${
              isReviewed
                ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/20"
                : "glass-pill-dark shadow-md disabled:opacity-60"
            }`}
            type="button"
          >
            {isReviewed ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Marked as Checked</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{isSubmitting ? "Marking Checked..." : "I Understand (Mark Checked)"}</span>
              </>
            )}
          </button>
          <button
            className="h-9 px-4 rounded-full glass-pill text-zinc-800 dark:text-zinc-100 transition-colors flex items-center justify-center gap-1.5 text-xs font-medium"
            type="button"
          >
            <Clock className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
            <span>Remind Later (7 days)</span>
          </button>
        </div>
        <button
          onClick={handleDismiss}
          className="dismiss-btn text-slate-400 hover:text-slate-800 dark:hover:text-zinc-200 text-xs font-semibold self-end sm:self-auto py-1.5 px-3 transition-colors"
          type="button"
        >
          {isDismissed ? "Hidden" : "Hide Warning"}
        </button>
      </div>
    </div>
  );
}
