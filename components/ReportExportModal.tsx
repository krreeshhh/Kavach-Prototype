"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { getDevices, getFindings, getMetrics } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { simplifyJargon } from "@/lib/simpleEnglish";
import {
  Download,
  FileText,
  FileSpreadsheet,
  FileCode,
  CheckCircle2,
  Printer,
  Shield,
  X,
  Sparkles,
  Loader2,
} from "lucide-react";

interface ReportExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ReportExportModal({ isOpen, onClose }: ReportExportModalProps) {
  const { user } = useAuth();
  const [downloadingFormat, setDownloadingFormat] = useState<string | null>(null);
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  const { data: devices = [] } = useQuery({
    queryKey: ["devices"],
    queryFn: () => getDevices(),
    enabled: isOpen,
  });

  const { data: findings = [] } = useQuery({
    queryKey: ["findings"],
    queryFn: () => getFindings(),
    enabled: isOpen,
  });

  const { data: metrics } = useQuery({
    queryKey: ["metrics"],
    queryFn: getMetrics,
    enabled: isOpen,
  });

  if (!isOpen) return null;

  const plantName = user?.plant || "Apex Tooling Plant 2";
  const auditorName = user?.name || "Plant Security Lead";
  const currentDate = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const timestampStr = new Date().toISOString().replace(/[:.]/g, "-");

  // 1. Export CSV
  const handleExportCSV = () => {
    setDownloadingFormat("csv");
    try {
      const headers = [
        "Device ID",
        "IP Address",
        "Hostname",
        "Category",
        "Vendor",
        "Model",
        "Risk Score",
        "Risk Level",
        "Open Ports",
        "Protocols",
        "Status",
        "Active Findings",
      ];

      const rows = devices.map((d) => {
        const deviceFindings = findings.filter((f) => f.device_id === d.id);
        const findingTitles = deviceFindings
          .map((f) => `[${f.severity}] ${simplifyJargon(f.plain_language_title || f.title)}`)
          .join("; ");
        return [
          `"${d.id}"`,
          `"${d.ip_address}"`,
          `"${d.hostname || "N/A"}"`,
          `"${d.category}"`,
          `"${d.vendor}"`,
          `"${d.model}"`,
          d.risk_score,
          `"${d.risk_level}"`,
          `"${d.open_ports.join(", ")}"`,
          `"${d.protocols.join(", ")}"`,
          `"${d.status}"`,
          `"${findingTitles.replace(/"/g, '""')}"`,
        ].join(",");
      });

      const csvContent = [headers.join(","), ...rows].join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `kavach_inventory_audit_${timestampStr}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setDownloadSuccess("CSV Inventory Matrix exported!");
      setTimeout(() => setDownloadSuccess(null), 3500);
    } catch (e) {
      console.error(e);
    } finally {
      setDownloadingFormat(null);
    }
  };

  // 2. Export JSON Telemetry
  const handleExportJSON = () => {
    setDownloadingFormat("json");
    try {
      const payload = {
        metadata: {
          app: "Kavach Shop Floor Defense",
          version: "v2.4.0-arm64",
          plant: plantName,
          generated_by: auditorName,
          timestamp: new Date().toISOString(),
          appliance_id: "shield-pi-04",
        },
        metrics_summary: metrics || {
          total_devices: devices.length,
          needs_attention: findings.filter((f) => f.status === "attention").length,
          hardware_reflex_armed: devices.length,
        },
        devices: devices,
        findings: findings,
        compliance: {
          standard: "IEC 62443 / NIST SP 800-82 r3",
          posture_score: 86.0,
          zone_isolation: "ACTIVE",
          modbus_inspection: "PASSIVE_FIRST",
        },
      };

      const jsonStr = JSON.stringify(payload, null, 2);
      const blob = new Blob([jsonStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `kavach_telemetry_dump_${timestampStr}.json`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setDownloadSuccess("Raw Telemetry JSON exported!");
      setTimeout(() => setDownloadSuccess(null), 3500);
    } catch (e) {
      console.error(e);
    } finally {
      setDownloadingFormat(null);
    }
  };

  // 3. Print / Executive PDF Report
  const handlePrintExecutiveReport = () => {
    setDownloadingFormat("pdf");
    try {
      const printWindow = window.open("", "_blank");
      if (!printWindow) return;

      const needsAttention = findings.filter((f) => f.status === "attention");
      const reviewedFindings = findings.filter((f) => f.status === "reviewed" || f.status === "fixed");

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Kavach Executive Security Audit - ${plantName}</title>
          <meta charset="utf-8" />
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
              color: #1d1d1f;
              line-height: 1.5;
              padding: 40px;
              max-width: 900px;
              margin: 0 auto;
            }
            .header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              border-bottom: 2px solid #000;
              padding-bottom: 16px;
              margin-bottom: 24px;
            }
            .title {
              font-size: 26px;
              font-weight: 800;
              letter-spacing: -0.5px;
            }
            .subtitle {
              font-size: 13px;
              color: #6e6e73;
              font-weight: 600;
              text-transform: uppercase;
              letter-spacing: 1px;
            }
            .meta-grid {
              display: grid;
              grid-template-columns: repeat(4, 1fr);
              gap: 12px;
              margin-bottom: 28px;
              background: #f5f5f7;
              padding: 16px;
              border-radius: 12px;
            }
            .meta-item span {
              display: block;
              font-size: 10px;
              color: #86868b;
              font-weight: 700;
              text-transform: uppercase;
            }
            .meta-item strong {
              font-size: 14px;
              font-weight: 700;
            }
            .section-title {
              font-size: 16px;
              font-weight: 800;
              margin-top: 28px;
              margin-bottom: 12px;
              border-bottom: 1px solid #e5e5ea;
              padding-bottom: 6px;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 24px;
              font-size: 12px;
            }
            th, td {
              text-align: left;
              padding: 10px 12px;
              border-bottom: 1px solid #e5e5ea;
            }
            th {
              background: #f5f5f7;
              font-weight: 700;
              color: #48484a;
              text-transform: uppercase;
              font-size: 10px;
              letter-spacing: 0.5px;
            }
            .badge {
              display: inline-block;
              padding: 2px 8px;
              border-radius: 999px;
              font-size: 10px;
              font-weight: 700;
            }
            .badge-critical { background: #fee2e2; color: #991b1b; }
            .badge-warning { background: #fef3c7; color: #92400e; }
            .badge-safe { background: #dcfce7; color: #166534; }
            .signature-box {
              margin-top: 40px;
              padding-top: 20px;
              border-top: 1px solid #d2d2d7;
              display: flex;
              justify-content: space-between;
              font-size: 12px;
              color: #6e6e73;
            }
            @media print {
              body { padding: 0; }
              button { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="title">KAVACH MACHINE SAFETY AUDIT</div>
              <div class="subtitle">Factory Machine Safety & Wire Guard Report</div>
            </div>
            <div style="text-align: right;">
              <div style="font-weight: 800; font-size: 14px;">${plantName}</div>
              <div style="font-size: 12px; color: #6e6e73;">${currentDate}</div>
            </div>
          </div>

          <div class="meta-grid">
            <div class="meta-item">
              <span>Auditor / Officer</span>
              <strong>${auditorName}</strong>
            </div>
            <div class="meta-item">
              <span>Factory Machines Monitored</span>
              <strong>${devices.length} Devices</strong>
            </div>
            <div class="meta-item">
              <span>Attention Needed</span>
              <strong style="color: #b91c1c;">${needsAttention.length} Warnings</strong>
            </div>
            <div class="meta-item">
              <span>Safety Guards Armed</span>
              <strong style="color: #15803d;">${devices.length} Machines Protected</strong>
            </div>
          </div>

          <div class="section-title">Critical & High Priority Machine Safety Warnings</div>
          <table>
            <thead>
              <tr>
                <th>Priority</th>
                <th>Target Machine</th>
                <th>Machine Warning & Impact</th>
                <th>Advice for Operator & Protection</th>
              </tr>
            </thead>
            <tbody>
              ${needsAttention
                .map(
                  (f) => `
                <tr>
                  <td><span class="badge ${f.severity === "CRITICAL" || f.severity === "HIGH" ? "badge-critical" : "badge-warning"}">${f.severity === "CRITICAL" || f.severity === "HIGH" ? "HIGH PRIORITY" : "NORMAL"}</span></td>
                  <td><strong>${f.device_id}</strong><br><span style="font-family: monospace; font-size: 11px; color: #6e6e73;">Port ${f.port || 502}</span></td>
                  <td><strong>${simplifyJargon(f.plain_language_title || f.title)}</strong><br><span style="color: #6e6e73;">${simplifyJargon(f.plain_language_description)}</span></td>
                  <td><span style="color: #15803d; font-weight: 600;">${simplifyJargon(f.plain_language_fix || "Check machine console passcode and keep Kavach safety switch armed.")}</span></td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>

          <div class="section-title">Monitored Industrial Asset Inventory</div>
          <table>
            <thead>
              <tr>
                <th>Asset Name</th>
                <th>IP / MAC Address</th>
                <th>Vendor / Model</th>
                <th>Category</th>
                <th>Risk Level</th>
              </tr>
            </thead>
            <tbody>
              ${devices
                .map(
                  (d) => `
                <tr>
                  <td><strong>${d.hostname || d.id}</strong></td>
                  <td><span style="font-family: monospace;">${d.ip_address}</span><br><span style="font-size: 10px; color: #86868b;">${d.mac_address || "N/A"}</span></td>
                  <td>${d.vendor} ${d.model}</td>
                  <td>${d.category}</td>
                  <td><span class="badge ${d.risk_level === "HIGH" ? "badge-critical" : "badge-safe"}">${d.risk_level}</span></td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>

          <div class="signature-box">
            <div>
              <strong>Report Generated:</strong> Shield Appliance #04 (Kavach v2.4)<br>
              <strong>Compliance Framework:</strong> IEC 62443 SL-2 / NIST SP 800-82
            </div>
            <div style="text-align: right;">
              <strong>Authorized Sign-off:</strong> ________________________<br>
              <span style="font-size: 10px;">Plant Operations & Cybersecurity Lead</span>
            </div>
          </div>

          <script>
            window.onload = function() {
              window.print();
            }
          </script>
        </body>
        </html>
      `;

      printWindow.document.write(htmlContent);
      printWindow.document.close();
      setDownloadSuccess("Executive PDF generated!");
      setTimeout(() => setDownloadSuccess(null), 3500);
    } catch (e) {
      console.error(e);
    } finally {
      setDownloadingFormat(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div
        className="relative w-full max-w-lg rounded-[32px] glass-card p-6 sm:p-8 shadow-2xl border border-white/80 dark:border-white/20 z-10 animate-in zoom-in-95 duration-200"
        style={{
          boxShadow: "0 25px 60px rgba(0, 0, 0, 0.4)",
        }}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-black/5 dark:bg-white/10 text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white flex items-center justify-center transition-colors"
          type="button"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3.5 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-black flex items-center justify-center flex-shrink-0 shadow-md">
            <Download className="w-6 h-6" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest font-mono">
                Report Download
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white font-headline-lg tracking-tight">
              Download Machine Safety Report
            </h2>
          </div>
        </div>

        {/* Success Toast */}
        {downloadSuccess && (
          <div className="mb-5 p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2.5 text-emerald-600 dark:text-emerald-400 text-xs font-semibold animate-in fade-in duration-200">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{downloadSuccess}</span>
          </div>
        )}

        {/* Export Options Grid */}
        <div className="space-y-3 mb-6">
          {/* Option 1: Executive PDF / Printable */}
          <button
            onClick={handlePrintExecutiveReport}
            disabled={downloadingFormat !== null}
            className="w-full text-left p-4 rounded-2xl glass-card hover:bg-white/60 dark:hover:bg-white/10 border border-black/[0.06] dark:border-white/[0.08] transition-all flex items-start justify-between gap-3 group"
            type="button"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center flex-shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                <Printer className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    Full Machine Safety Report (PDF / Print)
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-red-500/15 text-red-700 dark:text-red-300">
                    Recommended
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                  Easy-to-read factory report with machine safety summary, open warnings, simple recommended actions, and supervisor sign-off.
                </p>
              </div>
            </div>
            {downloadingFormat === "pdf" ? (
              <Loader2 className="w-4 h-4 animate-spin text-slate-500 flex-shrink-0" />
            ) : (
              <Download className="w-4 h-4 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white flex-shrink-0 transition-colors" />
            )}
          </button>

          {/* Option 2: CSV Inventory Matrix */}
          <button
            onClick={handleExportCSV}
            disabled={downloadingFormat !== null}
            className="w-full text-left p-4 rounded-2xl glass-card hover:bg-white/60 dark:hover:bg-white/10 border border-black/[0.06] dark:border-white/[0.08] transition-all flex items-start justify-between gap-3 group"
            type="button"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  Machine &amp; Warnings List (CSV / Excel)
                </span>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                  Excel-compatible spreadsheet with all factory machines, IP addresses, safety status, and active warnings.
                </p>
              </div>
            </div>
            {downloadingFormat === "csv" ? (
              <Loader2 className="w-4 h-4 animate-spin text-slate-500 flex-shrink-0" />
            ) : (
              <Download className="w-4 h-4 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white flex-shrink-0 transition-colors" />
            )}
          </button>

          {/* Option 3: JSON Telemetry Dump */}
          <button
            onClick={handleExportJSON}
            disabled={downloadingFormat !== null}
            className="w-full text-left p-4 rounded-2xl glass-card hover:bg-white/60 dark:hover:bg-white/10 border border-black/[0.06] dark:border-white/[0.08] transition-all flex items-start justify-between gap-3 group"
            type="button"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center flex-shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                <FileCode className="w-5 h-5" />
              </div>
              <div>
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  Raw Machine Data (JSON)
                </span>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                  Complete machine data file with wire details, ports, and safety metrics for technical teams.
                </p>
              </div>
            </div>
            {downloadingFormat === "json" ? (
              <Loader2 className="w-4 h-4 animate-spin text-slate-500 flex-shrink-0" />
            ) : (
              <Download className="w-4 h-4 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white flex-shrink-0 transition-colors" />
            )}
          </button>
        </div>

        {/* Modal Footer Info */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400 pt-3 border-t border-black/[0.08] dark:border-white/[0.08]">
          <span className="font-mono">Plant: {plantName}</span>
          <span className="flex items-center gap-1 text-slate-600 dark:text-zinc-300 font-medium">
            <Shield className="w-3.5 h-3.5 text-emerald-500" />
            Non-Invasive Wire Check
          </span>
        </div>
      </div>
    </div>
  );
}
