"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export default function ScrollObserver() {
  const pathname = usePathname();

  useEffect(() => {
    let io: IntersectionObserver | null = null;

    const setupObserver = () => {
      if (typeof window === "undefined" || !("IntersectionObserver" in window)) return;
      
      io = new IntersectionObserver(
        (entries) => {
          for (let i = 0; i < entries.length; i++) {
            const entry = entries[i];
            if (entry.isIntersecting) {
              entry.target.classList.add("animate");
              io?.unobserve(entry.target);
            }
          }
        },
        {
          threshold: 0.01,
          rootMargin: "80px",
        }
      );

      const elements = document.querySelectorAll(".animate-on-scroll:not(.animate)");
      elements.forEach((el) => io?.observe(el));
    };

    // Fast initial scan
    const timer = setTimeout(setupObserver, 20);

    return () => {
      clearTimeout(timer);
      if (io) io.disconnect();
    };
  }, [pathname]);

  return null;
}
