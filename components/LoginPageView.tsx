"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-provider";
import ThemeToggle from "@/components/ThemeToggle";
import {
  Shield,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  KeyRound,
  CheckCircle2,
} from "lucide-react";

export default function LoginPageView() {
  const { login } = useAuth();
  const { theme } = useTheme();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("password");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setErrorMsg("Please enter both username and password");
      return;
    }

    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      await login(username.trim(), password);
    } catch (err: any) {
      setErrorMsg(err.message || "Invalid username or password");
    } finally {
      setIsSubmitting(false);
    }
  };

  const fillCredentials = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setErrorMsg(null);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 relative z-10 selection:bg-black selection:text-white dark:selection:bg-white dark:selection:text-black">
      {/* Top Bar with Theme Switcher */}
      <div className="absolute top-5 right-5 sm:top-8 sm:right-8 flex items-center gap-3">
        <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 hidden sm:inline">
          Appearance
        </span>
        <ThemeToggle />
      </div>

      {/* Main Login Card */}
      <div className="w-full max-w-md rounded-[32px] glass-card p-7 sm:p-9 border border-white/80 dark:border-white/15 shadow-2xl flex flex-col gap-6 text-zinc-900 dark:text-white animate-popup relative overflow-hidden">
        {/* Glow Refraction Accent */}
        <div className="absolute -top-24 -right-24 w-48 h-48 rounded-full bg-zinc-400/10 dark:bg-white/5 blur-3xl pointer-events-none" />

        {/* Brand Header */}
        <div className="flex flex-col items-center text-center gap-3">
          <div className="w-16 h-16 rounded-2xl glass-card-subtle border border-white/80 dark:border-white/20 p-2.5 flex items-center justify-center shadow-md relative">
            <Image
              src="/Kavach-dark.png"
              alt="Kavach Logo"
              width={48}
              height={48}
              className="object-contain dark:block hidden"
              priority
            />
            <Image
              src="/Kavach-light.png"
              alt="Kavach Logo"
              width={48}
              height={48}
              className="object-contain dark:hidden block"
              priority
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-center gap-1.5">
              <span className="text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-black/5 dark:bg-white/10 border border-black/10 dark:border-white/15 text-zinc-800 dark:text-zinc-200">
                Plant 2 Gateway
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-headline-lg text-zinc-900 dark:text-white">
              Kavach Defense
            </h1>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-xs">
              Industrial OT/ICS Telemetry, Passive Threat Analysis &amp; Zero-Downtime Defense.
            </p>
          </div>
        </div>

        {/* Error Alert Message */}
        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-700 dark:text-red-300 text-xs flex items-center gap-2.5 animate-on-scroll [animation:animationIn_0.3s_ease-out_both]">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span className="leading-tight">{errorMsg}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Username Input */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
              <span>Username</span>
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
              <input
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username (e.g. admin)"
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.12] text-xs font-semibold text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-black/30 dark:focus:border-white/40 focus:ring-1 focus:ring-black/10 dark:focus:ring-white/20 transition-all"
              />
            </div>
          </div>

          {/* Password Input */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
              <span>Password</span>
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.12] text-xs font-semibold text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-black/30 dark:focus:border-white/40 focus:ring-1 focus:ring-black/10 dark:focus:ring-white/20 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-2 py-3 rounded-2xl glass-pill-dark font-bold text-xs flex items-center justify-center gap-2 shadow-apple-pill transition-all disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Authenticating...</span>
              </>
            ) : (
              <>
                <span>Sign In to Plant Console</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Quick Demo Credentials Fill Pills */}
        <div className="pt-4 border-t border-black/[0.08] dark:border-white/[0.08] flex flex-col gap-2.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 text-center">
            Quick Fill Demo Accounts
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillCredentials("admin", "password")}
              className="p-2 rounded-xl glass-card-subtle hover:border-black/30 dark:hover:border-white/30 text-left flex flex-col transition-all text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-900 dark:text-white">Admin</span>
                <span className="text-[10px] text-zinc-500">All Access</span>
              </div>
              <span className="text-[11px] font-mono text-zinc-500 mt-0.5">admin / password</span>
            </button>

            <button
              type="button"
              onClick={() => fillCredentials("operator", "password")}
              className="p-2 rounded-xl glass-card-subtle hover:border-black/30 dark:hover:border-white/30 text-left flex flex-col transition-all text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-900 dark:text-white">Operator</span>
                <span className="text-[10px] text-zinc-500">Floor View</span>
              </div>
              <span className="text-[11px] font-mono text-zinc-500 mt-0.5">operator / password</span>
            </button>
          </div>
        </div>

        {/* Security Footnote */}
        <div className="flex items-center justify-center gap-2 text-[10px] text-zinc-500 dark:text-zinc-400 text-center">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Encrypted Session • HMAC SHA-256 Authority</span>
        </div>
      </div>
    </div>
  );
}
