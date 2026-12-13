import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          50: "#eef3fb", 100: "#d9e4f5", 200: "#b3c9ea", 300: "#7f9fd0",
          400: "#4c74b3", 500: "#2b5190", 600: "#1b3d75", 700: "#132f5d",
          800: "#0e2447", 900: "#0a1a35", 950: "#06101f",
        },
        gold: { 300: "#e6cf93", 400: "#d9b96a", 500: "#c9a24b", 600: "#a98332" },
        cream: { 50: "#fffdf8", 100: "#faf6ec", 200: "#f3ecda" },
      },
      fontFamily: {
        sans: ["var(--font-heebo)", "system-ui", "sans-serif"],
        serif: ["var(--font-frank)", "Georgia", "serif"],
      },
      boxShadow: { soft: "0 10px 40px -12px rgba(10,26,53,.25)" },
      keyframes: {
        fadeUp: { from: { opacity: "0", transform: "translateY(14px)" }, to: { opacity: "1", transform: "none" } },
      },
      animation: { "fade-up": "fadeUp .7s cubic-bezier(.2,.7,.2,1) both" },
    },
  },
  plugins: [],
};
export default config;
