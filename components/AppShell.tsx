"use client";

import React from "react";
import Image from "next/image";
import { useAuth } from "@/lib/auth-context";
import LoginPageView from "@/components/LoginPageView";
import Sidebar from "@/components/Sidebar";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  // Loading Splash Screen with Apple Glassmorphic Aura
  if (isLoading) {
    return (
      <div className="relative z-10 flex items-center justify-center w-full h-screen">
        <div className="glass-card rounded-[32px] p-8 flex flex-col items-center gap-4 border border-white/60 dark:border-white/10 shadow-2xl backdrop-blur-2xl">
          <div className="relative flex items-center justify-center w-16 h-16 rounded-2xl bg-black/5 dark:bg-white/5 border border-white/30 dark:border-white/10 overflow-hidden shadow-inner">
            <span className="absolute inset-0 rounded-2xl animate-ping bg-emerald-500/20 opacity-60"></span>
            <Image
              src="/Kavach-light.png"
              alt="Kavach Shield"
              width={48}
              height={48}
              className="w-10 h-10 object-contain block dark:hidden relative z-10 animate-pulse"
            />
            <Image
              src="/Kavach-dark.png"
              alt="Kavach Shield"
              width={48}
              height={48}
              className="w-10 h-10 object-contain hidden dark:block relative z-10 animate-pulse"
            />
          </div>
          <div className="flex flex-col items-center gap-1 text-center">
            <span className="text-sm font-bold font-headline-lg tracking-tight text-slate-800 dark:text-white">
              KAVACH DEFENSE
            </span>
            <span className="text-xs text-slate-500 dark:text-zinc-400 font-mono">
              Verifying security session...
            </span>
          </div>
        </div>
      </div>
    );
  }

  // If user is not authenticated, display the Login screen
  if (!isAuthenticated) {
    return (
      <div className="relative z-10 flex w-full h-screen overflow-hidden">
        <LoginPageView />
      </div>
    );
  }

  // Authenticated Application Shell with Sidebar and Main Content
  return (
    <div className="relative z-10 flex flex-row w-full h-screen overflow-hidden p-3.5 sm:p-5 lg:p-6 gap-6">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-y-auto space-y-6 pr-2 lg:pr-3">
        {children}
      </div>
    </div>
  );
}
