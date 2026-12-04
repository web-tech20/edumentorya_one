import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["selector", '[data-theme="dark"]'],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "rgb(var(--color-primary) / <alpha-value>)",
          dark: "rgb(var(--color-primary-dark) / <alpha-value>)",
          container: "rgb(var(--color-primary) / <alpha-value>)",
          on: "rgb(var(--color-on-primary) / <alpha-value>)",
        },
        secondary: {
          DEFAULT: "rgb(var(--color-secondary) / <alpha-value>)",
          container: "rgb(var(--color-secondary-container) / <alpha-value>)",
          on: "rgb(var(--color-on-secondary) / <alpha-value>)",
        },
        tertiary: {
          DEFAULT: "rgb(var(--color-tertiary) / <alpha-value>)",
          container: "rgb(var(--color-tertiary-container) / <alpha-value>)",
        },
        surface: {
          base: "rgb(var(--color-surface-base) / <alpha-value>)",
          canvas: "rgb(var(--color-surface-canvas) / <alpha-value>)",
          dim: "rgb(var(--color-surface-dim) / <alpha-value>)",
          variant: "rgb(var(--color-surface-variant) / <alpha-value>)",
        },
        petrol: "rgb(var(--color-petrol) / <alpha-value>)",
        deepViolet: "rgb(var(--color-deep-violet) / <alpha-value>)",
        border: {
          subtle: "rgb(var(--color-border-subtle) / <alpha-value>)",
        },
      },
      backgroundImage: {
        "signature-gradient":
          "linear-gradient(135deg, rgb(var(--color-gradient-start)) 0%, rgb(var(--color-gradient-end)) 100%)",
        "mesh-radial":
          "radial-gradient(at 15% 15%, rgba(28, 110, 117, 0.09) 0px, transparent 58%), radial-gradient(at 85% 20%, rgba(142, 92, 138, 0.08) 0px, transparent 52%)",
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
        poppins: ["var(--font-poppins)", "system-ui", "sans-serif"],
        inter: ["var(--font-jakarta)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "monospace"],
      },
      borderRadius: {
        xl: "10px",
        "2xl": "16px",
        "3xl": "24px",
        "4xl": "32px",
      },
      spacing: {
        xs: "0.5rem",
        sm: "0.75rem",
        md: "1rem",
        lg: "1.5rem",
        xl: "2rem",
        "2xl": "3rem",
        "3xl": "4rem",
      },
      boxShadow: {
        "level-1":
          "0 2px 8px -2px rgba(28, 74, 88, 0.05), 0 1px 4px -1px rgba(28, 74, 88, 0.03)",
        "level-2":
          "0 10px 26px -6px rgba(28, 74, 88, 0.08), 0 4px 10px -2px rgba(28, 74, 88, 0.04)",
        "level-3": "0 22px 44px -12px rgba(28, 74, 88, 0.14)",
        "ai-glow": "0 10px 32px -6px rgba(142, 92, 138, 0.18)",
      },
      transitionTimingFunction: {
        fluid: "cubic-bezier(0.22, 1, 0.36, 1)",
        apple: "cubic-bezier(0.32, 0.72, 0, 1)",
      },
      keyframes: {
        shimmer: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "0.5", transform: "scale(1)" },
          "50%": { opacity: "1", transform: "scale(1.06)" },
        },
      },
      animation: {
        shimmer: "shimmer 1.8s cubic-bezier(0.32, 0.72, 0, 1) infinite",
        "pulse-soft": "pulse-soft 2.6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
