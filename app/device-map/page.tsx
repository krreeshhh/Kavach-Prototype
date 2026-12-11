"use client";

import React, { useEffect, useRef, useState, useMemo } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import cytoscape from "cytoscape";
import { getDevices, toggleRelay, triggerNetworkScan, Device } from "@/lib/api";
import TopHeader from "@/components/TopHeader";
import { useTheme } from "@/lib/theme-provider";
import {
  Zap,
  MousePointerClick,
  ZoomIn,
  ZoomOut,
  Maximize2,
  FolderTree,
  ArrowDown,
  Wifi,
  RadioTower,
  Cpu,
  RefreshCw,
  Network,
  Shield,
  Server,
  AlertTriangle,
  ExternalLink,
  Search,
} from "lucide-react";

type ViewMode = "treemap" | "graph";
type FilterCategory = "all" | "lan" | "ot_cells" | "attention" | "secured" | "modbus";

export default function DeviceMapPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<cytoscape.Core | null>(null);
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [relayState, setRelayState] = useState(false);
  const [isToggling, setIsToggling] = useState(false);
  const [toggleStatusMsg, setToggleStatusMsg] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [mapSearch, setMapSearch] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("treemap");
  const [filterCategory, setFilterCategory] = useState<FilterCategory>("all");
  const [isNetworkScanning, setIsNetworkScanning] = useState(false);
  const [scanBannerMsg, setScanBannerMsg] = useState<string | null>(null);
  const { theme } = useTheme();

  const isDark = theme === "dark";

  const { data: devices = [], refetch, isFetching } = useQuery({
    queryKey: ["devices"],
    queryFn: getDevices,
    refetchInterval: 3000,
    staleTime: 2000,
  });

  // Dynamically extract detected subnets from active devices
  const detectedSubnets = useMemo(() => {
    const subs = new Set<string>();
    devices.forEach((d) => {
      const parts = d.ip_address.split(".");
      if (parts.length === 4 && !d.ip_address.startsWith("127.")) {
        subs.add(`${parts[0]}.${parts[1]}.${parts[2]}.0/24`);
      }
    });
    return Array.from(subs);
  }, [devices]);

  const activeSubnetDisplay = detectedSubnets.length > 0 ? detectedSubnets.join(" & ") : "Dynamic Local Network";

  // Identify Gateway, Sentinel, Host devices dynamically
  const gatewayDevice = useMemo(() => {
    return devices.find(
      (d) =>
        d.category.toLowerCase().includes("gateway") ||
        d.hostname === "_gateway" ||
        d.model.toLowerCase().includes("gateway") ||
        d.model.toLowerCase().includes("hotspot") ||
        d.model.toLowerCase().includes("router")
    );
  }, [devices]);

  const sentinelDevice = useMemo(() => {
    return devices.find(
      (d) =>
        d.category.toLowerCase().includes("sentinel") ||
        d.hostname?.includes("sentinel") ||
        d.model.toLowerCase().includes("sentinel") ||
        d.model.toLowerCase().includes("raspberry pi")
    );
  }, [devices]);

  const hostDevice = useMemo(() => {
    return devices.find(
      (d) =>
        d.category.toLowerCase().includes("dashboard") ||
        d.hostname?.includes("kavach-defense") ||
        d.model.toLowerCase().includes("defense center") ||
        d.model.toLowerCase().includes("workstation")
    );
  }, [devices]);

  const handleTriggerRpiNetworkScan = async () => {
    setIsNetworkScanning(true);
    setScanBannerMsg(`📡 Scanning all active network connections and discovering connected devices...`);
    try {
      const res = await triggerNetworkScan();
      await refetch();
      setScanBannerMsg(
        `✅ Scan Complete: Discovered ${res.scanned_devices_count} active devices on ${res.subnet || activeSubnetDisplay} with ${res.findings_count} security findings.`
      );
    } catch (err: any) {
      setScanBannerMsg(`❌ Network scan error: ${err.message}`);
    } finally {
      setIsNetworkScanning(false);
    }
  };

  // Calculate device category counts
  const attentionDevices = useMemo(
    () => devices.filter((d) => d.risk_level === "HIGH" || d.risk_level === "CRITICAL"),
    [devices]
  );
  const securedDevices = useMemo(
    () => devices.filter((d) => d.risk_level === "LOW" || d.status === "safe" || d.status === "fixed" || d.status === "monitored"),
    [devices]
  );
  const lanDevices = useMemo(
    () => devices.filter((d) => !d.ip_address.startsWith("192.168.4.") && !d.category.includes("CNC") && !d.category.includes("PLC") && !d.category.includes("Packaging") && !d.category.includes("Utilities")),
    [devices]
  );
  const otDevices = useMemo(
    () => devices.filter((d) => d.ip_address.startsWith("192.168.4.") || d.category.includes("CNC") || d.category.includes("PLC") || d.category.includes("Packaging") || d.category.includes("Utilities")),
    [devices]
  );

  // Filtered devices based on active category & search
  const filteredDevices = useMemo(() => {
    return devices.filter((dev) => {
      // Category filter
      if (filterCategory === "lan") {
        if (dev.ip_address.startsWith("192.168.4.") || dev.category.includes("CNC") || dev.category.includes("PLC") || dev.category.includes("Packaging") || dev.category.includes("Utilities")) return false;
      } else if (filterCategory === "ot_cells") {
        if (!dev.ip_address.startsWith("192.168.4.") && !dev.category.includes("CNC") && !dev.category.includes("PLC") && !dev.category.includes("Packaging") && !dev.category.includes("Utilities")) return false;
      } else if (filterCategory === "attention") {
        if (dev.risk_level !== "HIGH" && dev.risk_level !== "CRITICAL") return false;
      } else if (filterCategory === "secured") {
        if (dev.risk_level !== "LOW" && dev.status !== "safe" && dev.status !== "fixed" && dev.status !== "monitored") return false;
      } else if (filterCategory === "modbus") {
        if (!dev.protocols.some((p) => p.toLowerCase().includes("modbus"))) return false;
      }

      // Search query filter
      if (mapSearch.trim()) {
        const q = mapSearch.toLowerCase();
        const matchModel = (dev.model || "").toLowerCase().includes(q);
        const matchVendor = (dev.vendor || "").toLowerCase().includes(q);
        const matchIp = (dev.ip_address || "").toLowerCase().includes(q);
        const matchLoc = (dev.location || "").toLowerCase().includes(q);
        if (!matchModel && !matchVendor && !matchIp && !matchLoc) return false;
      }

      return true;
    });
  }, [devices, filterCategory, mapSearch]);

  // Initialize and update Cytoscape tree graph
  useEffect(() => {
    if (viewMode !== "graph" || !containerRef.current) return;

    const applianceBg = isDark ? "#ffffff" : "#09090b";
    const switchBg = isDark ? "#27272a" : "#f4f4f5";
    const switchBorder = isDark ? "#52525b" : "#71717a";
    const nodeText = isDark ? "#f4f4f5" : "#18181b";
    const edgeColor = isDark ? "rgba(255, 255, 255, 0.3)" : "rgba(0, 0, 0, 0.3)";
    const edgeLabelBg = isDark ? "#18181b" : "#ffffff";
    const edgeLabelText = isDark ? "#a1a1aa" : "#52525b";

    const width = containerRef.current.clientWidth || 800;
    const centerX = width / 2;

    const rootLabel = sentinelDevice
      ? `🛡️ CM400x Native-XDP\n(${sentinelDevice.model || "Dual Intel i210-AT"})\n${sentinelDevice.ip_address}`
      : hostDevice
      ? `🛡️ SOC Defense Center\n(${hostDevice.model})\n${hostDevice.ip_address}`
      : `🛡️ CM400x Security Node\n(Native XDP + STM32H753)\n192.168.4.254`;

    const gwLabel = gatewayDevice
      ? `${gatewayDevice.model || "Wi-Fi Hotspot Gateway"}\n(${gatewayDevice.vendor || "Default Gateway"})\n${gatewayDevice.ip_address}`
      : `Wi-Fi Hotspot Gateway\n(Connected Network Router)\n${detectedSubnets[0] ? detectedSubnets[0].replace('.0/24', '.1') : 'Default Gateway'}`;

    const elements: cytoscape.ElementDefinition[] = [
      // Top Level 0 Root: Main Safety Checker (Raspberry Pi Sentinel / Host Console)
      {
        data: {
          id: "shield-appliance",
          label: rootLabel,
          type: "appliance",
          bg: applianceBg,
          textBg: isDark ? "rgba(0,0,0,0.85)" : "rgba(255,255,255,0.9)",
          textColor: nodeText,
          borderColor: isDark ? "#ffffff" : "#000000",
          borderWidth: 3,
        },
        position: { x: centerX, y: 70 },
      },
      // Level 1: Wi-Fi Hotspot / Switch Gateway
      {
        data: {
          id: "switch-ot",
          label: gwLabel,
          type: "switch",
          bg: switchBg,
          textBg: isDark ? "rgba(0,0,0,0.85)" : "rgba(255,255,255,0.9)",
          textColor: nodeText,
          borderColor: switchBorder,
          borderWidth: 2,
        },
        position: { x: centerX, y: 200 },
      },
      // Edge Root -> Switch
      {
        data: {
          id: "edge-shield-switch",
          source: "shield-appliance",
          target: "switch-ot",
          label: "Wi-Fi / LAN Link",
        },
      },
    ];

    // Level 2: Field Devices branched across horizontally
    const nonRootDevices = devices.filter((d) => d.id !== sentinelDevice?.id && d.id !== gatewayDevice?.id);
    const count = nonRootDevices.length;
    const spacing = Math.min(240, (width - 120) / Math.max(1, count));
    const startX = centerX - ((count - 1) * spacing) / 2;

    nonRootDevices.forEach((dev, idx) => {
      const isAttention = dev.risk_level === "HIGH" || dev.risk_level === "CRITICAL";
      const devBg = isDark ? "#18181b" : "#ffffff";
      const devBorder = isAttention
        ? isDark
          ? "#ffffff"
          : "#000000"
        : isDark
        ? "#52525b"
        : "#a1a1aa";

      const badgePrefix = isAttention ? "⚠️ " : "✓ ";
      const protoLabel = dev.protocols.join(", ") || "IP / Ethernet";
      const posX = startX + idx * spacing;
      const posY = 360;

      elements.push({
        data: {
          id: dev.id,
          label: `${badgePrefix}${dev.model || dev.vendor}\n${dev.ip_address}\n${dev.location || "Connected Node"}`,
          type: "device",
          category: isAttention ? "attention" : "secured",
          protocols: dev.protocols,
          bg: devBg,
          textBg: isDark ? "rgba(0,0,0,0.85)" : "rgba(255,255,255,0.9)",
          textColor: nodeText,
          borderColor: devBorder,
          borderWidth: isAttention ? 2.5 : 1.5,
          rawDevice: dev,
        },
        position: { x: posX, y: posY },
      });

      // Edge from switch down to device
      elements.push({
        data: {
          id: `edge-${dev.id}`,
          source: "switch-ot",
          target: dev.id,
          label: dev.open_ports.length > 0 ? `${protoLabel} :${dev.open_ports[0]}` : protoLabel,
        },
      });
    });

    const cy = cytoscape({
      container: containerRef.current,
      elements: elements,
      boxSelectionEnabled: false,
      autoungrabify: false,
      style: [
        {
          selector: "node",
          style: {
            "background-color": "data(bg)",
            "border-color": "data(borderColor)",
            "border-width": "data(borderWidth)",
            label: "data(label)",
            "text-valign": "bottom",
            "text-margin-y": 8,
            color: "data(textColor)",
            "font-family": "-apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, sans-serif",
            "font-size": 11,
            "font-weight": 600,
            "text-wrap": "wrap",
            "text-max-width": "150px",
            "text-background-opacity": 0.85,
            "text-background-color": "data(textBg)",
            "text-background-padding": "3px",
            "text-background-shape": "roundrectangle",
            width: 48,
            height: 48,
          },
        },
        {
          selector: "node[type = 'appliance']",
          style: {
            width: 60,
            height: 60,
            shape: "round-rectangle",
            "border-width": 3,
          },
        },
        {
          selector: "node[type = 'switch']",
          style: {
            width: 52,
            height: 52,
            shape: "diamond",
            "border-width": 2.5,
          },
        },
        {
          selector: "node[type = 'device']",
          style: {
            width: 44,
            height: 44,
            shape: "ellipse",
          },
        },
        {
          selector: "edge",
          style: {
            width: 2,
            "line-color": edgeColor,
            "target-arrow-color": isDark ? "#ffffff" : "#000000",
            "target-arrow-shape": "triangle",
            "arrow-scale": 0.9,
            "curve-style": "taxi",
            "taxi-direction": "downward",
            "taxi-turn": 20,
            "line-style": "dashed",
            "line-dash-pattern": [6, 4],
            label: "data(label)",
            "font-size": 9.5,
            "font-family": "ui-monospace, SFMono-Regular, Menlo, monospace",
            "font-weight": 500,
            color: edgeLabelText,
            "text-rotation": "none",
            "text-background-opacity": 0.85,
            "text-background-color": edgeLabelBg,
            "text-background-padding": "3px",
            "text-background-shape": "roundrectangle",
            "text-border-opacity": 0.2,
            "text-border-width": 1,
            "text-border-color": isDark ? "#52525b" : "#cbd5e1",
          },
        },
        {
          selector: "edge[id = 'edge-shield-switch']",
          style: {
            width: 3,
            "line-color": isDark ? "#ffffff" : "#000000",
            "line-style": "solid",
            "curve-style": "straight",
          },
        },
        {
          selector: "node:selected",
          style: {
            "border-color": isDark ? "#ffffff" : "#000000",
            "border-width": 4,
            width: 56,
            height: 56,
          },
        },
        {
          selector: ".faded",
          style: {
            opacity: 0.2,
          },
        },
        {
          selector: ".highlighted",
          style: {
            "border-color": isDark ? "#ffffff" : "#000000",
            "border-width": 5,
            "background-color": isDark ? "#27272a" : "#f4f4f5",
          },
        },
      ],
      layout: {
        name: "preset",
        fit: true,
        padding: 50,
      },
    });

    cy.on("tap", "node", (evt) => {
      const node = evt.target;
      const raw = node.data("rawDevice");
      if (raw) {
        setSelectedDevice(raw);
      } else if (node.data("type") === "appliance") {
        setSelectedDevice(
          sentinelDevice ||
          hostDevice || {
            id: "shield-04",
            vendor: "Kavach Security",
            model: "CM400x Native-XDP Core (Dual i210-AT)",
            ip_address: "192.168.4.254",
            mac_address: "DC:A6:32:8F:04:1B",
            location: "Main Electrical Panel A2",
            device_type: "Safe Network Watch",
            protocols: ["Continuous Network Watch", "Zero Slowdown", "Safety Breaker"],
            open_ports: [22, 5000, 8082],
            status: "active",
            risk_level: "SECURE",
            last_seen: "Just now",
          } as any
        );
      } else if (node.data("type") === "switch") {
        setSelectedDevice(
          gatewayDevice || {
            id: "switch-08",
            vendor: "Network Gateway",
            model: "Wi-Fi Hotspot & Core Switch",
            ip_address: "192.168.4.1",
            mac_address: "00:26:0B:44:A1:08",
            location: "Wi-Fi Access Point / Switch",
            device_type: "Network Switch",
            protocols: ["Wi-Fi", "Routing", "DNS"],
            open_ports: [80, 443, 53],
            status: "active",
            risk_level: "SECURE",
            last_seen: "Just now",
          } as any
        );
      }
    });

    cyRef.current = cy;

    return () => {
      cy.destroy();
    };
  }, [devices, isDark, viewMode, sentinelDevice, gatewayDevice, hostDevice, detectedSubnets]);

  return (
    <>
      <TopHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onScanClick={handleTriggerRpiNetworkScan}
        isScanning={isNetworkScanning || isFetching}
      />

      <main className="flex flex-col gap-6 w-full pb-8">
        {/* Title Header Banner & Network Scanner Trigger */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-on-scroll [animation:animationIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.05s_both]">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold tracking-wider uppercase text-zinc-900 dark:text-zinc-100 bg-black/5 dark:bg-white/10 border border-black/10 dark:border-white/15 px-2.5 py-0.5 rounded-full backdrop-blur-sm">
                Factory &amp; Live Network Map
              </span>
              <span className="text-zinc-400 dark:text-zinc-600">•</span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">
                Subnet: {activeSubnetDisplay}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white tracking-tight font-headline-lg">
              Dynamic Network Asset Map
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
              Scanned live over the active local network connections. Dynamically discovers all active smartphones, laptops, IoT nodes, default gateway, and shop floor controllers.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap self-start sm:self-auto">
            {/* Direct Scan Network Button */}
            <button
              onClick={handleTriggerRpiNetworkScan}
              disabled={isNetworkScanning}
              className="px-4 py-2 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-black text-xs font-extrabold shadow-apple-pill hover:scale-105 transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              type="button"
            >
              {isNetworkScanning ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Wifi className="w-3.5 h-3.5" />
              )}
              <span>{isNetworkScanning ? "Scanning Connections..." : "⚡ Scan Network"}</span>
            </button>

            <span className="text-xs px-3 py-1.5 rounded-full bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.08] text-zinc-700 dark:text-zinc-300 font-mono font-semibold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              {devices.length} Live Devices Found
            </span>
          </div>
        </div>

        {/* Scan Status Feedback Banner */}
        {scanBannerMsg && (
          <div className="p-3.5 px-4 rounded-[20px] bg-black/[0.03] dark:bg-white/[0.05] border border-black/[0.08] dark:border-white/[0.1] text-xs font-mono flex items-center justify-between gap-3 text-zinc-800 dark:text-zinc-200 animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center gap-2">
              <RadioTower className="w-4 h-4 text-teal-600 dark:text-teal-400 animate-pulse" />
              <span>{scanBannerMsg}</span>
            </div>
            <button
              onClick={() => setScanBannerMsg(null)}
              className="text-[11px] underline text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
              type="button"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Filter & View Mode Navigation Bar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-2 rounded-[22px] glass-card border border-black/[0.08] dark:border-white/[0.08] animate-on-scroll [animation:animationIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.1s_both]">
          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto p-0.5">
            <button
              onClick={() => setFilterCategory("all")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                filterCategory === "all"
                  ? "glass-pill-dark shadow-apple-pill"
                  : "glass-pill text-zinc-700 dark:text-zinc-200"
              }`}
              type="button"
            >
              <FolderTree className="w-3.5 h-3.5" />
              <span>All Devices</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${filterCategory === "all" ? "bg-black/10 dark:bg-black/20" : "bg-black/5 dark:bg-white/10"}`}>
                {devices.length}
              </span>
            </button>

            <button
              onClick={() => setFilterCategory("lan")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                filterCategory === "lan"
                  ? "glass-pill-dark shadow-apple-pill"
                  : "glass-pill text-zinc-700 dark:text-zinc-200"
              }`}
              type="button"
            >
              <Wifi className="w-3.5 h-3.5" />
              <span>Live LAN &amp; Wi-Fi</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${filterCategory === "lan" ? "bg-black/10 dark:bg-black/20" : "bg-black/5 dark:bg-white/10"}`}>
                {lanDevices.length}
              </span>
            </button>

            <button
              onClick={() => setFilterCategory("ot_cells")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                filterCategory === "ot_cells"
                  ? "glass-pill-dark shadow-apple-pill"
                  : "glass-pill text-zinc-700 dark:text-zinc-200"
              }`}
              type="button"
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>Shop Floor Cells (192.168.4.x)</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${filterCategory === "ot_cells" ? "bg-black/10 dark:bg-black/20" : "bg-black/5 dark:bg-white/10"}`}>
                {otDevices.length}
              </span>
            </button>

            <button
              onClick={() => setFilterCategory("attention")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                filterCategory === "attention"
                  ? "glass-pill-dark shadow-apple-pill"
                  : "glass-pill text-zinc-700 dark:text-zinc-200"
              }`}
              type="button"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Needs Check</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${filterCategory === "attention" ? "bg-red-500/20 text-red-700 dark:text-red-700" : "bg-red-500/15 text-red-700 dark:text-red-300"}`}>
                {attentionDevices.length}
              </span>
            </button>

            <button
              onClick={() => setFilterCategory("secured")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                filterCategory === "secured"
                  ? "glass-pill-dark shadow-apple-pill"
                  : "glass-pill text-zinc-700 dark:text-zinc-200"
              }`}
              type="button"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Protected</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${filterCategory === "secured" ? "bg-black/10 dark:bg-black/20" : "bg-black/5 dark:bg-white/10"}`}>
                {securedDevices.length}
              </span>
            </button>

            <button
              onClick={() => setFilterCategory("modbus")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                filterCategory === "modbus"
                  ? "glass-pill-dark shadow-apple-pill"
                  : "glass-pill text-zinc-700 dark:text-zinc-200"
              }`}
              type="button"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Modbus / PROFINET / RS-485</span>
            </button>
          </div>

          {/* Protocol Segregation Legend */}
          <div className="hidden xl:flex items-center gap-1.5 text-[10px] font-mono">
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
              PROFINET RT: L2 XDP
            </span>
            <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20">
              IRT/EtherCAT: Passive TAP
            </span>
            <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
              RS-485: Isolated Tap
            </span>
          </div>

          {/* View Mode Switcher + Search */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-black/[0.04] dark:bg-white/[0.06] p-1 rounded-full border border-black/[0.06] dark:border-white/[0.08]">
              <button
                onClick={() => setViewMode("treemap")}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                  viewMode === "treemap"
                    ? "bg-white text-black dark:bg-zinc-900 dark:text-white shadow-sm"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white"
                }`}
                type="button"
              >
                <FolderTree className="w-3.5 h-3.5" />
                <span>Tree Map</span>
              </button>
              <button
                onClick={() => setViewMode("graph")}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                  viewMode === "graph"
                    ? "bg-white text-black dark:bg-zinc-900 dark:text-white shadow-sm"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white"
                }`}
                type="button"
              >
                <Network className="w-3.5 h-3.5" />
                <span>Tree Canvas</span>
              </button>
            </div>

            {/* Search filter */}
            <div className="relative w-48">
              <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
              <input
                value={mapSearch}
                onChange={(e) => setMapSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs font-medium rounded-full bg-black/[0.04] dark:bg-zinc-900/90 border border-black/[0.08] dark:border-white/[0.08] text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-black/30 dark:focus:border-white/30 transition-all backdrop-blur-md"
                placeholder="Search machine..."
                type="text"
              />
            </div>
          </div>
        </div>

        {/* Tree Map & Inspector Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Tree Map Container (2 cols) */}
          <div className="lg:col-span-2 rounded-[26px] glass-card p-6 flex flex-col justify-between gap-6 border border-black/[0.08] dark:border-white/[0.08] relative overflow-hidden animate-on-scroll [animation:animationIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.15s_both]">
            {viewMode === "treemap" ? (
              /* ========================================================================= */
              /* 🌳 DEDICATED VISUAL HIERARCHICAL TREE MAP                                  */
              /* ========================================================================= */
              <div className="flex flex-col items-center w-full py-2">
                {/* Level 0: Top Main Checker Root Node */}
                <div
                  onClick={() =>
                    setSelectedDevice(
                      sentinelDevice ||
                      hostDevice || {
                        id: "host-workstation",
                        vendor: "Kavach Security",
                        model: "Kavach Defense Workstation",
                        ip_address: "10.221.99.164",
                        mac_address: "DYNAMIC-HOST",
                        location: "Host Machine (Local Workstation)",
                        category: "Kavach Security Host",
                        protocols: ["Passive Wi-Fi Monitor", "Zero Machine Slowdown"],
                        open_ports: [80, 8080],
                        status: "active",
                        risk_level: "SECURE",
                        last_seen: "Just now",
                      } as any
                    )
                  }
                  className={`w-full max-w-md p-4 rounded-[22px] glass-card text-zinc-900 dark:text-white border transition-all cursor-pointer flex items-center justify-between gap-4 group ${
                    selectedDevice?.id === (sentinelDevice?.id || hostDevice?.id || "host-workstation")
                      ? "ring-2 ring-black dark:ring-white border-black dark:border-white scale-[1.02]"
                      : "border-black/[0.1] dark:border-white/[0.15] hover:border-black/30 dark:hover:border-white/40"
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-black flex items-center justify-center font-bold text-sm shadow-apple-pill flex-shrink-0">
                      🛡️
                    </div>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-zinc-900 dark:text-white">
                          {sentinelDevice?.model || hostDevice?.model || "Kavach Defense Workstation"}
                        </span>
                        <span className="text-[10px] px-2 py-0.2 rounded-full bg-black/5 dark:bg-white/20 text-zinc-900 dark:text-white font-bold border border-black/10 dark:border-white/20">
                          MAIN SENTINEL
                        </span>
                      </div>
                      <span className="text-xs text-zinc-500 dark:text-zinc-300 font-mono mt-0.5">
                        {sentinelDevice?.ip_address || hostDevice?.ip_address || "10.221.99.164"} • {sentinelDevice?.vendor || hostDevice?.vendor || "Kavach Security"}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end text-xs text-zinc-500 dark:text-zinc-300">
                    <span className="font-semibold text-zinc-900 dark:text-white">Live Wire Watch</span>
                    <span className="text-[10px] text-zinc-400">Zero Slowdown</span>
                  </div>
                </div>

                {/* Tree Trunk Connector (Level 0 -> Level 1) */}
                <div className="flex flex-col items-center my-1">
                  <div className="w-0.5 h-6 bg-black/30 dark:bg-white/30"></div>
                  <div className="px-2.5 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] border border-black/10 dark:border-white/10 text-[10px] font-mono text-zinc-600 dark:text-zinc-300">
                    Wi-Fi &amp; Core Bus
                  </div>
                  <div className="w-0.5 h-6 bg-black/30 dark:bg-white/30"></div>
                  <ArrowDown className="w-3.5 h-3.5 text-zinc-400 -mt-1" />
                </div>

                {/* Level 1: Managed Core Switch / Gateway Node */}
                <div
                  onClick={() =>
                    setSelectedDevice(
                      gatewayDevice || {
                        id: "switch-08",
                        vendor: "Network Infrastructure",
                        model: "Wi-Fi Hotspot & Core Switch",
                        ip_address: "192.168.4.1",
                        mac_address: "00:26:0B:44:A1:08",
                        location: "Main Distribution Gateway",
                        device_type: "Network Switch",
                        protocols: ["Wi-Fi Gateway", "Machine Wire Link"],
                        open_ports: [80, 443, 53],
                        status: "active",
                        risk_level: "SECURE",
                        last_seen: "Just now",
                      } as any
                    )
                  }
                  className={`w-full max-w-md p-3.5 rounded-[22px] glass-card border transition-all cursor-pointer shadow-sm flex items-center justify-between gap-4 group ${
                    selectedDevice?.id === (gatewayDevice?.id || "switch-08")
                      ? "ring-2 ring-black dark:ring-white border-black dark:border-white scale-[1.02]"
                      : "border-black/[0.08] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-black/[0.06] dark:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.1] text-zinc-900 dark:text-white flex items-center justify-center font-bold text-sm shadow-sm flex-shrink-0">
                      <Network className="w-5 h-5" />
                    </div>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-zinc-900 dark:text-white">
                          {gatewayDevice?.model || "Wi-Fi Hotspot Gateway & Router"}
                        </span>
                        <span className="text-[10px] px-2 py-0.2 rounded-full bg-black/5 dark:bg-white/10 text-zinc-700 dark:text-zinc-300 font-bold border border-black/10 dark:border-white/10">
                          GATEWAY
                        </span>
                      </div>
                      <span className="text-xs text-zinc-500 font-mono mt-0.5">
                        {gatewayDevice?.ip_address || (detectedSubnets[0] ? detectedSubnets[0].replace('.0/24', '.1') : 'Default Gateway')} • {gatewayDevice?.vendor || "Network Access Point"}
                      </span>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 bg-black/[0.04] dark:bg-white/[0.06] px-2 py-0.5 rounded-md">
                    {filteredDevices.length} Connected Devices
                  </span>
                </div>

                {/* Tree Branching Orthogonal Connectors (Level 1 -> Level 2) */}
                <div className="w-full flex flex-col items-center mt-1 mb-3">
                  <div className="w-0.5 h-6 bg-black/30 dark:bg-white/30"></div>
                  {/* Horizontal Tree Bus Line spanning child columns */}
                  <div className="w-[85%] h-0.5 bg-black/30 dark:bg-white/30 relative">
                    <div className="absolute left-0 -top-1 w-2.5 h-2.5 rounded-full bg-black dark:bg-white"></div>
                    <div className="absolute right-0 -top-1 w-2.5 h-2.5 rounded-full bg-black dark:bg-white"></div>
                    <div className="absolute left-1/2 -translate-x-1/2 -top-1 w-2.5 h-2.5 rounded-full bg-black dark:bg-white"></div>
                  </div>
                </div>

                {/* Level 2: Field Machines & Connected Nodes Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full pt-1">
                  {filteredDevices.map((dev, idx) => {
                    const isAttention =
                      dev.risk_level === "HIGH" || dev.risk_level === "CRITICAL";
                    const isSelected = selectedDevice?.id === dev.id;

                    return (
                      <div
                        key={dev.id}
                        onClick={() => setSelectedDevice(dev)}
                        className={`p-4 rounded-[22px] glass-card border transition-all cursor-pointer shadow-sm flex flex-col justify-between gap-3 relative overflow-hidden group ${
                          isSelected
                            ? "ring-2 ring-black dark:ring-white border-black dark:border-white bg-black/[0.02] dark:bg-white/[0.06] scale-[1.01]"
                            : "border-black/[0.08] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/20"
                        }`}
                      >
                        {/* Card Header with Status Badge */}
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                            Node 0{idx + 1} • {dev.location || "Connected Node"}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              isAttention
                                ? "bg-black/10 dark:bg-white/20 text-zinc-900 dark:text-white border border-black/15 dark:border-white/25"
                                : "bg-black/5 dark:bg-white/10 text-zinc-700 dark:text-zinc-300 border border-black/10 dark:border-white/10"
                            }`}
                          >
                            {isAttention ? "⚠️ Needs Check" : "✓ Protected"}
                          </span>
                        </div>

                        {/* Machine Details */}
                        <div>
                          <h4 className="text-sm font-bold text-zinc-900 dark:text-white group-hover:text-black dark:group-hover:text-white transition-colors">
                            {dev.model || dev.vendor}
                          </h4>
                          <p className="text-xs text-zinc-500 font-mono mt-0.5">
                            IP {dev.ip_address} • Port {dev.open_ports.join(", ") || "Standard"}
                          </p>
                          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                            {dev.protocols.map((proto) => (
                              <span
                                key={proto}
                                className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-black/[0.04] dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-300 border border-black/[0.06] dark:border-white/[0.08]"
                              >
                                {proto}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Card Footer */}
                        <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.06] flex items-center justify-between text-xs text-zinc-500">
                          <span className="font-mono text-[10px]">ID: {dev.mac_address || "Auto-assigned"}</span>
                          <span className="font-bold text-zinc-900 dark:text-white flex items-center gap-1 text-[11px]">
                            Check Details &rarr;
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* ========================================================================= */
              /* 🕸️ CYTOSCAPE TOPOLOGICAL TREE CANVAS                                       */
              /* ========================================================================= */
              <div className="relative w-full flex-1 min-h-[500px] rounded-xl overflow-hidden bg-black/[0.02] dark:bg-white/[0.01]">
                <div
                  ref={containerRef}
                  className="w-full h-full min-h-[500px]"
                  style={{
                    backgroundImage: isDark
                      ? "radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px)"
                      : "radial-gradient(rgba(0, 0, 0, 0.08) 1px, transparent 1px)",
                    backgroundSize: "24px 24px",
                  }}
                />

                {/* Floating Canvas Zoom Controls */}
                <div className="absolute bottom-3 right-3 flex flex-col gap-1.5 z-10 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md p-1.5 rounded-2xl border border-black/[0.08] dark:border-white/[0.1] shadow-lg">
                  <button
                    onClick={() =>
                      cyRef.current?.animate({
                        zoom: cyRef.current.zoom() * 1.25,
                        duration: 200,
                      })
                    }
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] transition-colors"
                    type="button"
                    title="Zoom In"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() =>
                      cyRef.current?.animate({
                        zoom: cyRef.current.zoom() * 0.8,
                        duration: 200,
                      })
                    }
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] transition-colors"
                    type="button"
                    title="Zoom Out"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() =>
                      cyRef.current?.animate({
                        fit: { eles: cyRef.current.elements(), padding: 45 },
                        duration: 300,
                      })
                    }
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] transition-colors"
                    type="button"
                    title="Fit to Screen"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Tree Map Footer */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-3 border-t border-black/[0.08] dark:border-white/[0.08] text-[11px] text-zinc-500 dark:text-zinc-400">
              <div className="flex items-center gap-4 flex-wrap">
                <span className="flex items-center gap-1.5 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-black dark:bg-white"></span>
                  <span>Safety Sentinel / Host</span>
                </span>
                <span className="flex items-center gap-1.5 font-medium">
                  <span className="w-2.5 h-2.5 rounded-md bg-zinc-400 dark:bg-zinc-600"></span>
                  <span>Wi-Fi Hotspot Gateway</span>
                </span>
                <span className="flex items-center gap-1.5 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full border-2 border-black dark:border-white"></span>
                  <span>Connected Devices</span>
                </span>
              </div>
              <span className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
                Non-Invasive Wire Check • Zero Machine Slowdown
              </span>
            </div>
          </div>

          {/* Node Inspector Panel */}
          <div className="rounded-[26px] glass-card p-6 flex flex-col justify-between gap-5 border border-black/[0.08] dark:border-white/[0.08] animate-on-scroll [animation:animationIn_0.6s_cubic-bezier(0.16,1,0.3,1)_0.2s_both]">
            {selectedDevice ? (
              <div className="flex flex-col gap-5">
                {/* Inspector Header */}
                <div className="flex items-center justify-between pb-3 border-b border-black/[0.08] dark:border-white/[0.08]">
                  <div className="flex items-center gap-2">
                    <Server className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-800 dark:text-zinc-300">
                      Device Specifications
                    </span>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-zinc-900 dark:text-white border border-black/10 dark:border-white/15">
                    {selectedDevice.risk_level === "HIGH" || selectedDevice.risk_level === "CRITICAL" ? "NEEDS CHECK" : "PROTECTED"}
                  </span>
                </div>

                {/* Device Primary Metadata */}
                <div className="flex flex-col gap-1.5">
                  <h3 className="text-xl font-extrabold text-zinc-900 dark:text-white tracking-tight font-headline-md">
                    {selectedDevice.model || selectedDevice.vendor}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 flex-wrap">
                    <span className="font-mono font-semibold text-zinc-900 dark:text-white bg-black/[0.04] dark:bg-white/[0.06] px-2 py-0.5 rounded-md">
                      IP {selectedDevice.ip_address}
                    </span>
                    <span>•</span>
                    <span>{selectedDevice.location || "Connected Node"}</span>
                  </div>
                </div>

                {/* Technical Specifications Grid */}
                <div className="rounded-2xl glass-card-subtle p-4 border border-black/[0.06] dark:border-white/[0.08] flex flex-col gap-2.5 text-xs">
                  <div className="flex justify-between items-center py-0.5">
                    <span className="text-zinc-500 dark:text-zinc-400">Hardware ID / MAC:</span>
                    <span className="font-mono text-zinc-900 dark:text-white font-medium">
                      {selectedDevice.mac_address || "Auto-assigned"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-0.5">
                    <span className="text-zinc-500 dark:text-zinc-400">Communication Type:</span>
                    <span className="font-semibold text-zinc-900 dark:text-white">
                      {selectedDevice.protocols?.join(", ") || "IP / Ethernet"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-0.5">
                    <span className="text-zinc-500 dark:text-zinc-400">Open Ports:</span>
                    <span className="font-mono text-zinc-900 dark:text-white font-semibold">
                      {selectedDevice.open_ports?.length ? `Port ${selectedDevice.open_ports.join(", ")}` : "None (Closed/Stealth)"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-0.5">
                    <span className="text-zinc-500 dark:text-zinc-400">Live Signal:</span>
                    <span className="text-zinc-900 dark:text-white font-bold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>{" "}
                      Connected &amp; Active
                    </span>
                  </div>
                </div>

                {/* Direct Link to Findings */}
                <Link
                  href={`/findings`}
                  className="w-full py-2.5 px-3 rounded-xl glass-pill text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-black dark:hover:text-white flex items-center justify-center gap-1.5 transition-colors border border-black/[0.08] dark:border-white/[0.08]"
                >
                  <span>View Safety Warnings for this Machine</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <div className="my-auto text-center p-8 flex flex-col items-center gap-3 text-zinc-400 dark:text-zinc-500">
                <div className="w-14 h-14 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/[0.08] dark:border-white/[0.08] flex items-center justify-center">
                  <MousePointerClick className="w-7 h-7 text-zinc-400 dark:text-zinc-500" />
                </div>
                <div>
                  <p className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                    No Device Selected
                  </p>
                  <p className="text-xs text-zinc-500 max-w-[220px] mt-1">
                    Click any device on the network map above to inspect its details and security posture.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
