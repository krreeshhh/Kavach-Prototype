import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        canvas: "#000000",
        surface: {
          DEFAULT: "#09090b",
          elevated: "#121214",
          card: "rgba(255, 255, 255, 0.04)",
          cardHover: "rgba(255, 255, 255, 0.07)",
          border: "rgba(255, 255, 255, 0.08)",
          borderHover: "rgba(255, 255, 255, 0.16)",
        },
        obsidian: {
          base: "#000000",
          dark: "#050507",
          card: "#0d0d0f",
          surface: "#141416",
        },
        safeguard: {
          DEFAULT: "#10b981",
          dark: "#059669",
          bg: "rgba(16, 185, 129, 0.12)",
          border: "rgba(16, 185, 129, 0.24)",
          text: "#34d399",
        },
        attention: {
          DEFAULT: "#ef4444",
          dark: "#dc2626",
          bg: "rgba(239, 68, 68, 0.12)",
          border: "rgba(239, 68, 68, 0.24)",
          text: "#f87171",
        },
        teal: {
          accent: "#2dd4bf",
          dark: "#0f766e",
        }
      },
      fontFamily: {
        sans: ["var(--font-inter)", "-apple-system", "BlinkMacSystemFont", "SF Pro Text", "Inter", "sans-serif"],
        headline: ["var(--font-plus-jakarta)", "-apple-system", "BlinkMacSystemFont", "SF Pro Display", "Plus Jakarta Sans", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "SF Mono", "JetBrains Mono", "monospace"],
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
        "4xl": "2rem",
        "card": "20px",
        "pill": "9999px",
      },
      boxShadow: {
        "apple-card": "0 8px 32px 0 rgba(0, 0, 0, 0.6), inset 0 1px 0 0 rgba(255, 255, 255, 0.12)",
        "apple-hover": "0 16px 48px 0 rgba(0, 0, 0, 0.8), inset 0 1px 0 0 rgba(255, 255, 255, 0.2)",
        "apple-pill": "0 2px 8px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.15)",
        "apple-glow": "0 0 24px rgba(255, 255, 255, 0.15)",
        "apple-emerald": "0 0 20px rgba(16, 185, 129, 0.25)",
        "apple-crimson": "0 0 20px rgba(239, 68, 68, 0.25)",
      },
      transitionTimingFunction: {
        "apple-spring": "cubic-bezier(0.16, 1, 0.3, 1)",
      }
    },
  },
  plugins: [],
};
export default config;
