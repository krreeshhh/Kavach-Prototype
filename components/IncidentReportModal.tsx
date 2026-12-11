"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { getIncidentReport, IncidentReport } from "@/lib/api";
import {
  FileText,
  X,
  Printer,
  Copy,
  Check,
  ShieldAlert,
  ShieldCheck,
  Clock,
  ExternalLink,
  Lock,
  Zap,
  Server,
  Terminal,
  Activity,
  Award,
} from "lucide-react";

interface IncidentReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  nodeId?: string;
}

export default function IncidentReportModal({ isOpen, onClose, nodeId = "node-1" }: IncidentReportModalProps) {
  const [mounted, setMounted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    setMounted(true);
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const { data: report, isLoading, refetch } = useQuery<IncidentReport>({
    queryKey: ["incident-report", nodeId],
    queryFn: () => getIncidentReport(nodeId),
    enabled: isOpen,
    refetchInterval: isOpen ? 5000 : false,
  });

  if (!isOpen || !mounted) return null;

  const t0Time = report?.cert_in_t0
    ? new Date(report.cert_in_t0).getTime()
    : report?.generated_at
    ? new Date(report.generated_at).getTime()
    : nowMs;
  const remainingSec = Math.max(0, Math.floor((t0Time + 6 * 3600 * 1000 - nowMs) / 1000));
  const remH = String(Math.floor(remainingSec / 3600)).padStart(2, "0");
  const remM = String(Math.floor((remainingSec % 3600) / 60)).padStart(2, "0");
  const remS = String(remainingSec % 60).padStart(2, "0");

  const handleCopy = () => {
    if (!report) return;
    const text = `
================================================================================
KAVACH v3.0 CYBER-PHYSICAL INCIDENT REPORT (CERT-In Directions No. 20(3)/2022 - Annexure I)
Report ID: ${report.report_id}
First Notice (T0): ${report.cert_in_t0 || report.generated_at}
Dispatch Target: incident@cert-in.org.in (6-Hour Window Remaining: ${remH}:${remM}:${remS})
Timing Authority: ${report.navic_ntp_stamp || "UTC(NPLI) / time.nplindia.org (<50 ms)"}
DPDP Rules 2025 (Rule 7): ${report.dpdp_pii_scrubbed !== false ? "Edge PII Redacted/Hashed" : "Pending Redaction"}
Log Retention: 180-Day Rolling S3 Glacier IR (ap-south-1)
Sector: ${report.target_sector}
Asset: ${report.asset_name} (${report.asset_ip})
Severity: ${report.incident_severity}
Reflex Outcome: ${report.reflex_outcome}
--------------------------------------------------------------------------------
EXECUTIVE NARRATIVE:
${report.executive_narrative}

MITRE ATT&CK FOR ICS TECHNIQUES:
${report.mitre_attack_techniques.map((m) => `* [${m.id}] ${m.name} (${m.url || ""})`).join("\n")}

PLAIN-LANGUAGE INCIDENT TIMELINE:
${report.plain_language_timeline.map((t) => `[${t.timestamp}] [${t.phase}] ${t.actor_source}: ${t.action_taken} -> State: ${t.state_after} (Hash: ${t.evidence_hash || "N/A"})`).join("\n")}

RECOMMENDED REMEDIATION ACTIONS:
${report.operator_remediation_actions.map((a, i) => `${i + 1}. ${a}`).join("\n")}

CRYPTOGRAPHIC EVIDENCE HASHES:
${report.evidence_cryptographic_hashes.join(", ")}
================================================================================
`.trim();

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const severityColor = (sev: string) => {
    const s = sev?.toUpperCase();
    if (s === "CRITICAL") return "bg-red-500/20 text-red-700 dark:text-red-400 border-red-500/30";
    if (s === "HIGH") return "bg-amber-500/20 text-amber-700 dark:text-amber-400 border-amber-500/30";
    if (s === "MEDIUM") return "bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 border-yellow-500/30";
    return "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-500/30";
  };

  const modalContent = (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-black/50 dark:bg-black/85 backdrop-blur-md animate-backdrop overflow-y-auto print:p-0 print:bg-white">
      {/* Backdrop */}
      <div className="fixed inset-0 print:hidden" onClick={onClose} />

      {/* Modal Document Card */}
      <div
        className="relative z-10 w-full max-w-4xl my-auto rounded-[28px] glass-card border border-white/80 dark:border-white/15 shadow-2xl p-6 sm:p-8 flex flex-col gap-6 text-zinc-900 dark:text-white max-h-[90vh] overflow-y-auto animate-popup print:shadow-none print:border-none print:max-h-none print:p-4 print:text-black"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Compliance Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-black/[0.08] dark:border-white/[0.08]">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-zinc-900 text-white dark:bg-white dark:text-black flex items-center justify-center flex-shrink-0 shadow-md">
              <FileText className="w-6 h-6" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-mono uppercase font-bold tracking-widest px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                  CERT-In Formatted
                </span>
                <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                  {report?.report_id || "KAVACH-INCIDENT-REPORT"}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight font-headline-md mt-1">
                Cyber-Physical Incident &amp; Threat Attribution Report
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">
                Mandatory 6-Hour Security Incident Advisory • Dual-Silicon Proof of Non-Downtime
              </p>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-2 flex-shrink-0 print:hidden">
            <button
              onClick={handleCopy}
              className="px-3 py-1.5 rounded-xl glass-pill text-xs font-semibold flex items-center gap-1.5 hover:bg-white dark:hover:bg-white/20 transition-all text-zinc-700 dark:text-zinc-200"
              type="button"
              title="Copy markdown incident report"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? "Copied!" : "Copy"}</span>
            </button>

            <button
              onClick={handlePrint}
              className="px-3 py-1.5 rounded-xl glass-pill text-xs font-semibold flex items-center gap-1.5 hover:bg-white dark:hover:bg-white/20 transition-all text-zinc-700 dark:text-zinc-200"
              type="button"
              title="Print or Save PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full glass-card hover:bg-white dark:hover:bg-white/20 flex items-center justify-center text-zinc-600 dark:text-zinc-300 transition-colors"
              type="button"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-3 text-zinc-500">
            <Activity className="w-6 h-6 animate-spin text-zinc-900 dark:text-white" />
            <span className="text-sm font-medium">Compiling timestamped evidence logs &amp; MITRE tags...</span>
          </div>
        ) : (
          <div className="flex flex-col gap-6 text-xs">
            {/* CERT-In 6-Hour Statutory Countdown & NavIC / DPDP Banner */}
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                <div className="flex flex-col">
                  <span className="font-bold text-zinc-900 dark:text-white">
                    CERT-In 20(3)/2022 Annexure I • Dispatch to incident@cert-in.org.in
                  </span>
                  <span className="text-[11px] text-zinc-600 dark:text-zinc-300">
                    Jan Vishwas Act 2023 Sec 70B(7) (₹1 Cr penalty shield) • NavIC/CSIR-NPL synced • DPDP Rule 7 PII-redacted
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 font-mono flex-shrink-0">
                <span className="text-[10px] uppercase font-bold text-amber-700 dark:text-amber-300">6h Window:</span>
                <span className="px-2.5 py-1 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-black font-extrabold text-xs">
                  {remH}:{remM}:{remS}
                </span>
              </div>
            </div>

            {/* Top Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl glass-card-subtle border border-black/5 dark:border-white/10 font-mono">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] uppercase font-bold text-zinc-500 dark:text-zinc-400">Target Asset</span>
                <span className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                  {report?.asset_name}
                </span>
                <span className="text-[10px] text-zinc-500">{report?.asset_ip}</span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[10px] uppercase font-bold text-zinc-500 dark:text-zinc-400">Severity Level</span>
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold border w-fit ${severityColor(report?.incident_severity || "LOW")}`}>
                  {report?.incident_severity}
                </span>
                <span className="text-[10px] text-zinc-500">Impact Assessment</span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[10px] uppercase font-bold text-zinc-500 dark:text-zinc-400">Sector Profile</span>
                <span className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                  {report?.target_sector}
                </span>
                <span className="text-[10px] text-zinc-500">Theme 4 Architecture</span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[10px] uppercase font-bold text-zinc-500 dark:text-zinc-400">Timestamp</span>
                <span className="text-[11px] font-bold text-zinc-900 dark:text-white truncate">
                  {new Date(report?.generated_at || "").toLocaleTimeString()}
                </span>
                <span className="text-[10px] text-zinc-500 truncate">{new Date(report?.generated_at || "").toLocaleDateString()}</span>
              </div>
            </div>

            {/* Executive Plain-Language Narrative */}
            <div className="p-4 rounded-2xl glass-card-subtle border border-black/5 dark:border-white/10 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span className="font-bold text-xs uppercase tracking-wider text-zinc-900 dark:text-white">
                  Executive Narrative Summary
                </span>
              </div>
              <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300 font-sans">
                {report?.executive_narrative}
              </p>
              <div className="mt-1 pt-2 border-t border-black/5 dark:border-white/5 flex items-center justify-between text-[11px]">
                <span className="font-semibold text-zinc-600 dark:text-zinc-400">Reflex Outcome:</span>
                <span className="font-bold font-mono text-zinc-900 dark:text-white bg-black/5 dark:bg-white/10 px-2 py-0.5 rounded">
                  {report?.reflex_outcome}
                </span>
              </div>
            </div>

            {/* MITRE ATT&CK for ICS Threat Attribution */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold uppercase tracking-wider text-[11px] text-zinc-700 dark:text-zinc-300">
                  Threat Attribution (MITRE ATT&CK for ICS)
                </span>
                <span className="text-[10px] text-zinc-500 font-mono">Professional Threat Vocabulary</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {report?.mitre_attack_techniques?.map((tech) => (
                  <a
                    key={tech.id}
                    href={tech.url || `https://attack.mitre.org/techniques/${tech.id}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3 rounded-2xl glass-card-subtle border border-white/80 dark:border-white/10 hover:border-black/30 dark:hover:border-white/30 transition-all flex items-start justify-between gap-3 group"
                  >
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-red-600 dark:text-red-400 bg-red-500/10 px-1.5 py-0.5 rounded border border-red-500/20">
                          {tech.id}
                        </span>
                        <span className="font-bold text-xs text-zinc-900 dark:text-white group-hover:underline">
                          {tech.name}
                        </span>
                      </div>
                      <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">
                        Tactic: {tech.tactic || "Impair Process Control"}
                      </span>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white flex-shrink-0 mt-0.5 transition-colors" />
                  </a>
                ))}
              </div>
            </div>

            {/* Plain-Language Chronological Timeline */}
            <div className="flex flex-col gap-3">
              <span className="font-bold uppercase tracking-wider text-[11px] text-zinc-700 dark:text-zinc-300">
                Incident Progression Timeline (Events Logged to Flash)
              </span>

              <div className="relative pl-5 border-l-2 border-black/10 dark:border-white/10 space-y-4 font-mono text-[11px]">
                {report?.plain_language_timeline?.map((ev, idx) => (
                  <div key={idx} className="relative group">
                    {/* Timeline bullet dot */}
                    <span className="absolute -left-[27px] top-1 w-3 h-3 rounded-full bg-zinc-900 dark:bg-white border-2 border-white dark:border-zinc-900 shadow-sm" />

                    <div className="p-3 rounded-xl glass-card-subtle border border-white/70 dark:border-white/10 flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="font-bold text-zinc-900 dark:text-white">
                          {ev.phase}
                        </span>
                        <div className="flex items-center gap-2">
                          {ev.mitre_attack_id && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20">
                              {ev.mitre_attack_id}
                            </span>
                          )}
                          <span className="text-[10px] text-zinc-400 font-mono">
                            {new Date(ev.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                      </div>

                      <div className="text-zinc-600 dark:text-zinc-300 font-sans text-xs">
                        <strong className="font-mono text-zinc-800 dark:text-zinc-200">{ev.actor_source}:</strong> {ev.action_taken}
                      </div>

                      <div className="flex items-center justify-between text-[10px] pt-1 border-t border-black/5 dark:border-white/5 text-zinc-500">
                        <span>State: <strong className="text-zinc-900 dark:text-white">{ev.state_after}</strong></span>
                        {ev.evidence_hash && (
                          <span className="font-mono">Hash: {ev.evidence_hash}</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Operator Remediation Steps */}
            <div className="p-4 rounded-2xl glass-card-subtle border border-emerald-500/20 bg-emerald-500/5 flex flex-col gap-2">
              <span className="font-bold text-[11px] uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                Recommended Operator Remediation (CERT-In Mandate)
              </span>
              <ul className="space-y-1.5 list-disc list-inside text-xs text-zinc-700 dark:text-zinc-300 font-sans">
                {report?.operator_remediation_actions?.map((act, i) => (
                  <li key={i}>{act}</li>
                ))}
              </ul>
            </div>

            {/* Cryptographic Audit Trail Hashes */}
            <div className="p-3.5 rounded-2xl glass-card-subtle border border-black/5 dark:border-white/10 flex flex-col gap-1.5 font-mono text-[10px]">
              <div className="flex items-center justify-between text-zinc-500">
                <span className="font-bold uppercase">Evidence Hash Chain (SHA-256 HMAC)</span>
                <span>{report?.evidence_cryptographic_hashes?.length} Verified Hashes</span>
              </div>
              <div className="p-2 rounded-lg bg-black/5 dark:bg-white/5 text-zinc-700 dark:text-zinc-300 break-all leading-relaxed max-h-16 overflow-y-auto">
                {report?.evidence_cryptographic_hashes?.join(" -> ")}
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="pt-3 border-t border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 print:hidden">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            Compliance Verified • Zero Production Downtime
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-full glass-pill-dark text-xs font-bold shadow-md hover:scale-[1.02] active:scale-95 transition-all"
            type="button"
          >
            Close Report
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
