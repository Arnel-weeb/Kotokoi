import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "sans-serif",
        ],
        display: [
          "Outfit",
          '"Plus Jakarta Sans"',
          "-apple-system",
          "BlinkMacSystemFont",
          "sans-serif",
        ],
      },
      colors: {
        kairo: {
          cream: "#FAF3E6",
          ivory: "#FFFDF9",
          sand: "#A99872",
          sandLight: "#EFE5D4",
          terracotta: "#D16D3A",
          terracottaDark: "#B85B2C",
          cocoa: "#88583B",
          ink: "#1E1E1C",
          muted: "#7A6F5D",
        },
      },
      boxShadow: {
        soft: "0 4px 20px -4px rgba(104, 78, 48, 0.08)",
        float: "0 16px 36px -8px rgba(30, 30, 28, 0.22)",
        card: "0 2px 14px -3px rgba(104, 78, 48, 0.07)",
      },
      keyframes: {
        "check-pop": {
          "0%": { transform: "scale(0.82)" },
          "55%": { transform: "scale(1.14)" },
          "100%": { transform: "scale(1)" },
        },
        "slide-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
      animation: {
        "check-pop": "check-pop 230ms cubic-bezier(0.34, 1.56, 0.64, 1)",
        "slide-up": "slide-up 210ms cubic-bezier(0.16, 1, 0.3, 1)",
        "fade-in": "fade-in 170ms ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
