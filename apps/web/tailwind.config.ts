import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "system-ui",
          "-apple-system",
          "SF Pro Text",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      colors: {
        apple: {
          blue: "#0071E3",
          "blue-hover": "#0077ED",
          text: "#1D1D1F",
          "text-secondary": "#6E6E73",
          "text-tertiary": "#86868B",
          bg: "#F5F5F7",
          separator: "rgba(0,0,0,0.10)",
          success: "#1B9E5B",
          warning: "#C07E00",
          danger: "#FF3B30",
          info: "#007AFF",
        },
      },
    },
  },
  plugins: [],
};

export default config;
