/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // LifeGraph dark theme — mirrors the web app palette
        bg: "#070a14",
        surface: "#0d1220",
        card: "#111827",
        primary: "#22d3ee", // cyan-400
        accent: "#a78bfa", // violet-400
        success: "#34d399",
        danger: "#f87171",
        ink: "#f8fafc",
        muted: "#94a3b8",
      },
      fontFamily: {
        sans: ["System"],
      },
    },
  },
  plugins: [],
};
