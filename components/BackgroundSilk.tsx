"use client";

import React from "react";

export default function BackgroundSilk() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 transition-colors duration-250">
      {/* Light Theme Hardware-Accelerated Static Canvas */}
      <div
        className="block dark:hidden absolute inset-0 bg-[#cbd2db]"
        style={{
          backgroundImage: `
            radial-gradient(circle at 10% 10%, rgba(255, 255, 255, 0.45) 0%, transparent 50%),
            radial-gradient(circle at 90% 40%, rgba(148, 163, 184, 0.20) 0%, transparent 60%),
            radial-gradient(circle at 45% 90%, rgba(203, 213, 225, 0.35) 0%, transparent 60%)
          `,
        }}
      />

      {/* Dark Theme Hardware-Accelerated OLED Black Canvas */}
      <div
        className="hidden dark:block absolute inset-0 bg-[#000000]"
        style={{
          backgroundImage: `
            radial-gradient(circle at 10% 10%, rgba(39, 39, 42, 0.15) 0%, transparent 45%),
            radial-gradient(circle at 90% 40%, rgba(24, 24, 27, 0.25) 0%, transparent 55%),
            radial-gradient(circle at 45% 90%, rgba(9, 9, 11, 0.40) 0%, transparent 60%)
          `,
        }}
      />
    </div>
  );
}

