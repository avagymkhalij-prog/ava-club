import type { Config } from "tailwindcss";

// Design tokens for the women's sports club — dark luxury fitness palette:
// Navy Blue surfaces + Turquoise CTAs + Crimson accents, Vazirmatn font, RTL-friendly.
const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-vazirmatn)", "Vazirmatn", "Tahoma", "sans-serif"],
      },
      colors: {
        // Brand palette — dark luxury: navy surfaces, turquoise CTAs, crimson accents
        navy: {
          DEFAULT: "#0A192F", // primary background
          800: "#112240", // cards / surfaces
          900: "#061020", // deep footer/header contrast
        },
        turquoise: {
          DEFAULT: "#06B6D4",
          light: "#22D3EE",
        },
        crimson: {
          DEFAULT: "#881337",
          light: "#9F1239",
        },
        // Semantic aliases (backwards-compatible with existing class names)
        primary: {
          DEFAULT: "#06B6D4",
          50: "#0A192F",
          100: "#112240",
          200: "#0A192F",
          300: "#22D3EE",
          400: "#22D3EE",
          500: "#06B6D4",
          600: "#22D3EE",
          700: "#22D3EE",
          800: "#155E75",
          900: "#164E63",
        },
        accent: {
          DEFAULT: "#881337",
          light: "#9F1239",
        },
        cream: "#F8FAFC", // high-contrast text color on dark navy surfaces
        plum: "#E2E8F0", // secondary text color (soft slate)
      },
      borderRadius: {
        "4xl": "2rem",
      },
      boxShadow: {
        soft: "0 4px 24px rgba(6, 182, 212, 0.15)",
      },
    },
  },
  plugins: [],
};
export default config;
