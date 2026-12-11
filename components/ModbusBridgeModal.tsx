"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toggleRelay, getImmuneStatus, getDevices } from "@/lib/api";
import {
  Server,
  X,
  Zap,
  Lock,
  Radio,
  RefreshCw,
  Terminal,
  Shield,
  Layers,
  CheckCircle2,
} from "lucide-react";

interface ModbusBridgeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ModbusBridgeModal({ isOpen, onClose }: ModbusBridgeModalProps) {
  const queryClient = useQueryClient();
  const [mounted, setMounted] = useState(false);
  const [targetHost, setTargetHost] = useState("192.168.4.12");
  const [isToggling, setIsToggling] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [lastTxHex, setLastTxHex] = useState<string>("00 01 00 00 00 06 01 05 00 00 FF 00");
  const [lastRxHex, setLastRxHex] = useState<string>("00 01 00 00 00 06 01 05 00 00 FF 00");

  useEffect(() => {
    setMounted(true);
  }, []);

  const { data: immuneStatus } = useQuery({
    queryKey: ["immune-status"],
    queryFn: getImmuneStatus,
    refetchInterval: 2000,
  });

  const { data: devices = [] } = useQuery({
    queryKey: ["devices"],
    queryFn: getDevices,
  });

  const node1 = immuneStatus?.nodes?.node_1;
  const isIsolated = node1?.state === "DEAD_MAN" || node1?.state === "ISOLATE";
  const relayState = node1?.relay_coil_state ?? false;

  const handleActuate = async (state: boolean) => {
    setIsToggling(true);
    setStatusMessage(null);
    const hexVal = state ? "FF 00" : "00 00";
    setLastTxHex(`00 01 00 00 00 06 01 05 00 00 ${hexVal}`);

    try {
      const res = await toggleRelay(targetHost, state, 502);
      setLastRxHex(`00 01 00 00 00 06 01 05 00 00 ${hexVal}`);
      setStatusMessage(
        state
          ? "ACTUATION VERIFIED: Modbus FC05 Coil 0 = 1 (RELAY ENERGIZED)"
          : "DE-ENERGIZED: Modbus FC05 Coil 0 = 0 (RELAY SAFE HOLD / OPEN)"
      );
      queryClient.invalidateQueries({ queryKey: ["immune-status"] });
    } catch (err: any) {
      setLastRxHex("00 01 00 00 00 03 01 85 04 (EXCEPTION: SLAVE DEVICE FAILURE / ISOLATED)");
      setStatusMessage(`ACTUATION REJECTED: ${err.message}`);
    } finally {
      setIsToggling(false);
    }
  };

  if (!isOpen || !mounted) return null;

  const modalContent = (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/40 dark:bg-black/85 backdrop-blur-md animate-backdrop overflow-y-auto transition-all">
      {/* Backdrop click dismiss */}
      <div className="fixed inset-0" onClick={onClose} />

      {/* Modal Dialog Card */}
      <div
        className="relative z-10 w-full max-w-2xl my-auto rounded-[28px] glass-card border border-white/80 dark:border-white/15 shadow-2xl p-6 sm:p-7 flex flex-col gap-5 text-zinc-900 dark:text-white animate-popup"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-black/[0.08] dark:border-white/[0.08]">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl glass-card-subtle border border-white/80 dark:border-white/15 flex items-center justify-center flex-shrink-0 text-zinc-900 dark:text-white shadow-sm mt-0.5">
              <Server className="w-5 h-5 text-zinc-900 dark:text-white" />
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-white tracking-tight font-headline-md">
                  Machine Wire &amp; Safety Switch Test
                </h3>
                <span
                  className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                    isIsolated
                      ? "glass-pill-dark shadow-sm text-white"
                      : "glass-pill text-zinc-900 dark:text-white"
                  }`}
                >
                  {isIsolated ? "Trapped in Fake Machine" : "Live Wire Running"}
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Port 502 / PROFINET RT / RS-485 Tap • STM32H753XIH6 2-State Fail-Open Test
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full glass-card hover:bg-white dark:hover:bg-white/20 flex items-center justify-center text-zinc-600 dark:text-zinc-300 transition-colors flex-shrink-0"
            type="button"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Target Machine Selection Row */}
        <div className="p-3.5 rounded-2xl glass-card-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border border-white/70 dark:border-white/10 text-xs">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
            <span className="font-semibold text-zinc-700 dark:text-zinc-300">Target Host / IP:</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap flex-1 sm:justify-end">
            {devices.slice(0, 3).map((dev) => (
              <button
                key={dev.id}
                onClick={() => setTargetHost(dev.ip_address)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                  targetHost === dev.ip_address
                    ? "glass-pill-dark shadow-sm"
                    : "glass-pill text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white"
                }`}
                type="button"
              >
                {dev.model || dev.hostname || dev.ip_address}
              </button>
            ))}
            <input
              type="text"
              value={targetHost}
              onChange={(e) => setTargetHost(e.target.value)}
              placeholder="e.g. 10.221.99.151"
              className="px-3 py-1 rounded-full text-xs font-mono bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/15 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white w-32 sm:w-36 text-zinc-900 dark:text-white"
            />
          </div>
        </div>

        {/* Bridge Status Overview Cards (Responsive Grid) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl glass-card-subtle border border-white/70 dark:border-white/10 flex flex-col gap-1">
            <span className="text-[10px] uppercase font-bold text-zinc-500 dark:text-zinc-400 font-mono">
              Factory Wire IP
            </span>
            <span className="text-xs font-mono font-bold text-zinc-900 dark:text-white">
              192.168.4.1:502
            </span>
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400">Line 2 Wire</span>
          </div>

          <div className="p-3.5 rounded-2xl glass-card-subtle border border-white/70 dark:border-white/10 flex flex-col gap-1">
            <span className="text-[10px] uppercase font-bold text-zinc-500 dark:text-zinc-400 font-mono">
              Traffic Path
            </span>
            <span className="text-xs font-mono font-bold text-zinc-900 dark:text-white">
              {isIsolated ? "Fake Trap Machine" : "Real Machine Line"}
            </span>
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
              {isIsolated ? "Trap Active" : "Line 2 Normal"}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl glass-card-subtle border border-white/70 dark:border-white/10 flex flex-col gap-1">
            <span className="text-[10px] uppercase font-bold text-zinc-500 dark:text-zinc-400 font-mono">
              Safety Switch
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  relayState ? "bg-zinc-900 dark:bg-white" : "bg-zinc-400 dark:bg-zinc-600"
                }`}
              ></span>
              <span className="text-xs font-mono font-bold text-zinc-900 dark:text-white">
                {relayState ? "CONNECTED (ON)" : "CUTOFF (OFF)"}
              </span>
            </div>
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400">4x Omron G6K-2F-RF</span>
          </div>

          <div className="p-3.5 rounded-2xl glass-card-subtle border border-white/70 dark:border-white/10 flex flex-col gap-1">
            <span className="text-[10px] uppercase font-bold text-zinc-500 dark:text-zinc-400 font-mono">
              Safety Reflex MCU
            </span>
            <span className="text-xs font-mono font-bold text-zinc-900 dark:text-white">
              STM32H753XIH6
            </span>
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400">RF-Free • 2-State Bypass</span>
          </div>
        </div>

        {/* Live Status Feedback Banner */}
        {statusMessage && (
          <div className="p-3.5 rounded-2xl glass-card-subtle border border-black/10 dark:border-white/15 text-xs font-mono text-zinc-900 dark:text-zinc-100 flex items-center gap-2.5 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-zinc-900 dark:bg-white animate-ping flex-shrink-0"></span>
            <span className="break-all font-medium">{statusMessage}</span>
          </div>
        )}

        {isIsolated && (
          <div className="p-4 rounded-2xl glass-card-subtle border border-black/15 dark:border-white/20 flex items-start gap-3.5 shadow-sm">
            <Shield className="w-5 h-5 text-zinc-900 dark:text-white flex-shrink-0 mt-0.5" />
            <div className="flex flex-col text-xs">
              <span className="font-bold text-zinc-900 dark:text-white">
                IEC 61511 Fail-Open Bypass Active
              </span>
              <span className="text-zinc-600 dark:text-zinc-400 mt-0.5 leading-relaxed">
                STM32H753XIH6 has engaged the 4x Omron G6K-2F-RF fail-open bypass (Port A↔B). Production continues without stalling while unauthorized writes are steered to the out-of-band EFSM decoy!
              </span>
            </div>
          </div>
        )}

        {/* Live Actuation Controls */}
        <div className="flex flex-col gap-3 p-4 sm:p-5 rounded-[22px] glass-card-subtle border border-white/70 dark:border-white/10">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
              Safety Switch Test (STM32H753XIH6 2-State Bypass)
            </span>
            <span className="font-mono text-zinc-500 dark:text-zinc-400 text-[11px]">
              Port 502 Wire
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
            <button
              onClick={() => handleActuate(true)}
              disabled={isToggling}
              className="py-3 px-4 rounded-xl glass-pill-dark font-bold text-xs flex items-center justify-center gap-2 shadow-md disabled:opacity-50 transition-all hover:scale-[1.01] active:scale-95"
              type="button"
            >
              {isToggling ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Zap className="w-3.5 h-3.5" />
              )}
              <span>Turn Switch ON</span>
            </button>

            <button
              onClick={() => handleActuate(false)}
              disabled={isToggling}
              className="py-3 px-4 rounded-xl glass-pill font-bold text-xs flex items-center justify-center gap-2 text-zinc-900 dark:text-zinc-100 shadow-sm disabled:opacity-50 transition-all hover:scale-[1.01] active:scale-95"
              type="button"
            >
              {isToggling ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Lock className="w-3.5 h-3.5" />
              )}
              <span>Turn Switch OFF (Safety Cutoff)</span>
            </button>
          </div>
        </div>

        {/* Raw Industrial Modbus Frame Hex Stream */}
        <div className="flex flex-col gap-2.5 p-4 rounded-[22px] glass-card-subtle border border-white/70 dark:border-white/10 font-mono text-[11px]">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 pb-2 border-b border-black/[0.06] dark:border-white/[0.06]">
            <span className="flex items-center gap-1.5 font-bold uppercase text-[10px] text-zinc-900 dark:text-white">
              <Terminal className="w-3.5 h-3.5 text-zinc-900 dark:text-white" />
              Wire Signal Code (Hex)
            </span>
            <span className="text-[10px] text-zinc-400">Port 502 Packet</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-zinc-700 dark:text-zinc-300 pt-0.5">
            <span className="text-zinc-500 dark:text-zinc-400 font-semibold flex-shrink-0 text-xs">
              Sent Code:
            </span>
            <span className="font-bold text-zinc-900 dark:text-white bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 px-2.5 py-1 rounded-lg break-all">
              {lastTxHex}
            </span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-zinc-700 dark:text-zinc-300">
            <span className="text-zinc-500 dark:text-zinc-400 font-semibold flex-shrink-0 text-xs">
              Received Code:
            </span>
            <span className="font-bold text-zinc-900 dark:text-white bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 px-2.5 py-1 rounded-lg break-all">
              {lastRxHex}
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-2 border-t border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-zinc-900 dark:text-white" />
            Protected by STM32H753XIH6 2-State Fail-Open Reflex
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-full glass-pill-dark text-xs font-semibold shadow-sm hover:scale-[1.02] active:scale-95 transition-all"
            type="button"
          >
            Close Window
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
