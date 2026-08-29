import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "#07090d",
        panel: "#0e1218",
        raised: "#141a22",
        line: "#1c2430",
        ink: "#e8edf4",
        mute: "#7a8799",
        nominal: "#3ecf8e",
        warn: "#e8b84a",
        crit: "#f07167",
        info: "#5b9fd4",
        accent: "#6ee7f5",
      },
      fontFamily: {
        sans: ["var(--font-plex-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-plex-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        glow: "0 0 40px -12px rgba(110, 231, 245, 0.25)",
      },
    },
  },
  plugins: [],
};

export default config;
