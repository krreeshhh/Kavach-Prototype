"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Bell,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Radio,
  CheckCheck,
  Trash2,
  ChevronRight,
  X,
  ExternalLink,
} from "lucide-react";

export interface NotificationItem {
  id: string;
  type: "critical" | "warning" | "success" | "info";
  title: string;
  message: string;
  time: string;
  read: boolean;
  link?: string;
  tag: string;
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-1",
    type: "critical",
    title: "Port 502 Write Steered to EFSM Decoy",
    message: "Unauthorized FC05 coil write from 10.10.20.45 diverted to DMZ EFSM + byt5-small twin (MITRE T0855).",
    time: "4m ago",
    read: false,
    link: "/alerts",
    tag: "DECEPTION",
  },
  {
    id: "notif-2",
    type: "warning",
    title: "Native XDP Dropped SYN Flood",
    message: "1,420 hping3 Port-502 SYN frames dropped at wire speed before sk_buff on Intel i210-AT.",
    time: "12m ago",
    read: false,
    link: "/findings",
    tag: "XDP_DROP",
  },
  {
    id: "notif-3",
    type: "info",
    title: "NavIC / CSIR-NPL Stratum-1 Synced",
    message: "UTC(NPLI) NTPv4 offset 14 ms verified; DPDP Rule 7 PII redaction active for S3 Glacier IR.",
    time: "25m ago",
    read: false,
    link: "/settings",
    tag: "COMPLIANCE",
  },
  {
    id: "notif-4",
    type: "success",
    title: "24V Sensor & PLC Block-Hash Match",
    message: "Mitsubishi FX5U (418 mA) & program-block SHA-256 baseline verified with zero USB tamper.",
    time: "19m ago",
    read: true,
    link: "/device-map",
    tag: "PHYSICS",
  },
];

interface NotificationPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  onUnreadCountChange?: (count: number) => void;
}

export default function NotificationPopover({
  isOpen,
  onClose,
  onUnreadCountChange,
}: NotificationPopoverProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("kavach_notifications");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          return INITIAL_NOTIFICATIONS;
        }
      }
    }
    return INITIAL_NOTIFICATIONS;
  });

  const [activeFilter, setActiveFilter] = useState<"all" | "unread" | "critical">("all");
  const popoverRef = useRef<HTMLDivElement>(null);

  // Sync unread count
  useEffect(() => {
    const unreadCount = notifications.filter((n) => !n.read).length;
    if (onUnreadCountChange) {
      onUnreadCountChange(unreadCount);
    }
    if (typeof window !== "undefined") {
      localStorage.setItem("kavach_notifications", JSON.stringify(notifications));
    }
  }, [notifications, onUnreadCountChange]);

  // Handle outside click & escape key
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const clearAll = () => {
    setNotifications([]);
  };

  const filteredNotifications = notifications.filter((n) => {
    if (activeFilter === "unread") return !n.read;
    if (activeFilter === "critical") return n.type === "critical" || n.type === "warning";
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const getIcon = (type: NotificationItem["type"]) => {
    switch (type) {
      case "critical":
        return <ShieldAlert className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0" />;
      case "warning":
        return <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />;
      case "success":
        return <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />;
      case "info":
      default:
        return <Radio className="w-4 h-4 text-sky-600 dark:text-sky-400 flex-shrink-0" />;
    }
  };

  return (
    <div
      ref={popoverRef}
      className="absolute right-0 top-12 sm:top-14 w-[calc(100vw-2rem)] sm:w-96 max-w-sm rounded-3xl glass-card p-4 shadow-2xl border border-white/80 dark:border-white/15 z-50 animate-in fade-in zoom-in-95 duration-200 backdrop-blur-2xl"
      style={{
        boxShadow: "0 20px 50px rgba(0, 0, 0, 0.35)",
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-black/[0.08] dark:border-white/[0.08]">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-black/5 dark:bg-white/10 flex items-center justify-center text-slate-800 dark:text-white">
            <Bell className="w-3.5 h-3.5" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold font-headline-lg tracking-tight text-slate-900 dark:text-white">
              Notifications
            </span>
            {unreadCount > 0 && (
              <span className="px-1.5 py-0.2 bg-red-500 text-white text-[10px] font-extrabold rounded-full font-mono">
                {unreadCount}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="text-[11px] font-semibold text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white px-2 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors flex items-center gap-1"
              title="Mark all as read"
              type="button"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Read all</span>
            </button>
          )}
          <button
            onClick={onClose}
            className="w-6 h-6 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            type="button"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 py-2.5 border-b border-black/[0.06] dark:border-white/[0.06]">
        {(["all", "unread", "critical"] as const).map((filter) => (
          <button
            key={filter}
            onClick={() => setActiveFilter(filter)}
            className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold capitalize transition-all ${
              activeFilter === filter
                ? "glass-pill-dark shadow-sm"
                : "text-slate-600 dark:text-zinc-400 hover:bg-black/5 dark:hover:bg-white/10"
            }`}
            type="button"
          >
            {filter === "all" ? `All (${notifications.length})` : filter === "unread" ? `Unread (${unreadCount})` : "Critical"}
          </button>
        ))}
      </div>

      {/* Notifications List */}
      <div className="max-h-72 overflow-y-auto divide-y divide-black/[0.04] dark:divide-white/[0.04] py-1 custom-scrollbar">
        {filteredNotifications.length === 0 ? (
          <div className="py-8 flex flex-col items-center justify-center text-center gap-2">
            <div className="w-10 h-10 rounded-2xl bg-black/5 dark:bg-white/5 flex items-center justify-center text-slate-400">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            </div>
            <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
              No notifications here
            </span>
            <span className="text-[11px] text-slate-500 dark:text-zinc-400 max-w-[200px]">
              {activeFilter === "unread" ? "All alerts have been reviewed." : "Your notification inbox is clean."}
            </span>
          </div>
        ) : (
          filteredNotifications.map((n) => (
            <div
              key={n.id}
              onClick={() => markAsRead(n.id)}
              className={`p-2.5 rounded-2xl transition-all flex items-start gap-2.5 group cursor-pointer ${
                !n.read
                  ? "bg-black/[0.03] dark:bg-white/[0.04] hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                  : "hover:bg-black/[0.02] dark:hover:bg-white/[0.03] opacity-80 hover:opacity-100"
              }`}
            >
              <div className="pt-0.5">{getIcon(n.type)}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {n.title}
                  </span>
                  {!n.read && (
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
                  )}
                </div>
                <p className="text-[11px] text-slate-600 dark:text-zinc-300 leading-tight mt-0.5 line-clamp-2">
                  {n.message}
                </p>
                <div className="flex items-center justify-between mt-1.5 pt-1 text-[10px] text-slate-400 dark:text-zinc-500 font-mono">
                  <span className="px-1.5 py-0.2 rounded-md bg-black/5 dark:bg-white/5 text-[9px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-300">
                    {n.tag}
                  </span>
                  <span>{n.time}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer Actions */}
      <div className="pt-3 mt-1 border-t border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between">
        <Link
          href="/alerts"
          onClick={onClose}
          className="text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 group transition-colors"
        >
          <span>View All in Alerts</span>
          <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Link>
        {notifications.length > 0 && (
          <button
            onClick={clearAll}
            className="text-[11px] text-slate-400 hover:text-red-500 dark:text-zinc-500 dark:hover:text-red-400 flex items-center gap-1 transition-colors"
            title="Clear all notifications"
            type="button"
          >
            <Trash2 className="w-3 h-3" />
            <span>Clear</span>
          </button>
        )}
      </div>
    </div>
  );
}
