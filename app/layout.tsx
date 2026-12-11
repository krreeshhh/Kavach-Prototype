import type { Metadata } from "next";
import "./globals.css";
import Providers from "@/lib/providers";
import BackgroundSilk from "@/components/BackgroundSilk";
import AppShell from "@/components/AppShell";
import ScrollObserver from "@/components/ScrollObserver";

export const metadata: Metadata = {
  title: "Kavach | Shop Floor Defense",
  description: "Passive-first OT/ICS network security scanner & telemetry platform",
  icons: {
    icon: "/Kavach-dark.png",
    shortcut: "/Kavach-dark.png",
    apple: "/Kavach-dark.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="text-slate-900 dark:text-white bg-[#cbd2db] dark:bg-[#000000] h-screen overflow-hidden relative selection:bg-black selection:text-white dark:selection:bg-white dark:selection:text-black flex flex-row transition-colors duration-250">
        <BackgroundSilk />
        {/* Full-Screen Frosted Glass Canvas Wrapper */}
        <Providers>
          <ScrollObserver />
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}

