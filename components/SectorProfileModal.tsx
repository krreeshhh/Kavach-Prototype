"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { listSectorProfiles, getSectorProfile, setSectorProfile, SectorProfile } from "@/lib/api";
import {
  Layers,
  X,
  CheckCircle2,
  Cpu,
  Zap,
  Activity,
  Radio,
  ShieldAlert,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";

interface SectorProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SectorProfileModal({ isOpen, onClose }: SectorProfileModalProps) {
  const [mounted, setMounted] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    setMounted(true);
  }, []);

  const { data: currentProfile } = useQuery<SectorProfile>({
    queryKey: ["sector-profile"],
    queryFn: getSectorProfile,
    enabled: isOpen,
  });

  const { data: allProfiles = [] } = useQuery<SectorProfile[]>({
    queryKey: ["all-sector-profiles"],
    queryFn: listSectorProfiles,
    enabled: isOpen,
  });

  const mutation = useMutation({
    mutationFn: setSectorProfile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sector-profile"] });
      queryClient.invalidateQueries({ queryKey: ["incident-report"] });
      queryClient.invalidateQueries({ queryKey: ["immune-status"] });
    },
  });

  if (!isOpen || !mounted) return null;

  const getIcon = (iconName: string) => {
    if (iconName === "Zap") return Zap;
    if (iconName === "Activity") return Activity;
    if (iconName === "Radio") return Radio;
    if (iconName === "ShieldAlert") return ShieldAlert;
    return Cpu;
  };

  const modalContent = (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/50 dark:bg-black/85 backdrop-blur-md animate-backdrop overflow-y-auto">
      {/* Backdrop */}
      <div className="fixed inset-0" onClick={onClose} />

      {/* Modal Dialog Card */}
      <div
        className="relative z-10 w-full max-w-2xl my-auto rounded-[28px] glass-card border border-white/80 dark:border-white/15 shadow-2xl p-6 sm:p-7 flex flex-col gap-5 text-zinc-900 dark:text-white animate-popup max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-black/[0.08] dark:border-white/[0.08]">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-zinc-900 text-white dark:bg-white dark:text-black flex items-center justify-center flex-shrink-0 shadow-sm mt-0.5">
              <Layers className="w-5 h-5" />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-white tracking-tight font-headline-md">
                Cross-Sector Actuator Configuration (§4.6)
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Generalize the 4-State Lifeline Reflex Engine across all 5 Industry 4.0 track themes with zero code rewrite.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full glass-card hover:bg-white dark:hover:bg-white/20 flex items-center justify-center text-zinc-600 dark:text-zinc-300 transition-colors flex-shrink-0"
            type="button"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sector Profile Selection Cards */}
        <div className="flex flex-col gap-3">
          {allProfiles.map((prof) => {
            const isSelected = currentProfile?.id === prof.id;
            const IconComponent = getIcon(prof.icon);
            return (
              <div
                key={prof.id}
                onClick={() => mutation.mutate(prof.id)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col gap-2 relative ${
                  isSelected
                    ? "bg-zinc-900 text-white dark:bg-white dark:text-black border-transparent shadow-md"
                    : "glass-card-subtle hover:border-black/30 dark:hover:border-white/30"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      isSelected ? "bg-white/20 dark:bg-black/10" : "bg-black/5 dark:bg-white/10"
                    }`}>
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-bold truncate">{prof.sector_name}</span>
                      <span className={`text-[10px] font-mono truncate ${isSelected ? "text-white/75 dark:text-black/75" : "text-zinc-500"}`}>
                        {prof.asset_name} • {prof.protocol}
                      </span>
                    </div>
                  </div>

                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    isSelected ? "bg-emerald-500 text-white" : "bg-black/5 dark:bg-white/10 text-zinc-600 dark:text-zinc-400"
                  }`}>
                    {isSelected ? "Active Target" : "Select"}
                  </span>
                </div>

                <div className={`grid grid-cols-2 gap-2 text-[11px] pt-2 border-t font-mono ${
                  isSelected ? "border-white/15 dark:border-black/15 text-white/90 dark:text-black/90" : "border-black/5 dark:border-white/5 text-zinc-600 dark:text-zinc-400"
                }`}>
                  <div>
                    <span className="opacity-75">Actuator:</span> <strong>{prof.actuator_name}</strong>
                  </div>
                  <div>
                    <span className="opacity-75">Safe Hold:</span> <strong>{prof.safe_setpoint}</strong>
                  </div>
                </div>

                <p className={`text-[11px] font-sans leading-relaxed mt-0.5 ${
                  isSelected ? "text-white/80 dark:text-black/80" : "text-zinc-500 dark:text-zinc-400"
                }`}>
                  🛡️ <strong>Prevents:</strong> {prof.impact_prevented}
                </p>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="pt-2 border-t border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-zinc-900 dark:text-white" />
            Same 40-line Lifeline decision core保護
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-full glass-pill-dark text-xs font-bold shadow-md hover:scale-[1.02] active:scale-95 transition-all"
            type="button"
          >
            Apply &amp; Return
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
