import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0F1420",
        panel: "#161C2C",
        line: "#2A3242",
        paper: "#EDEAE2",
        muted: "#9AA3B5",
        signal: "#E8A33D",
        teal: "#4F7C82",
        danger: "#C4553F",
      },
      fontFamily: {
        display: ["var(--font-display)"],
        serif: ["var(--font-serif)"],
        mono: ["var(--font-mono)"],
      },
    },
  },
  plugins: [],
};
export default config;
