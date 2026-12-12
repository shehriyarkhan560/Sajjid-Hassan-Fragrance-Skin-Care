import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    screens: {
      xs: "375px",
      sm: "640px",
      md: "768px",
      lg: "1024px",
      xl: "1280px",
      "2xl": "1536px",
    },
    extend: {
      colors: {
        brand: {
          black: "#0B0B0D",
          espresso: "#2B211B",
          gold: {
            DEFAULT: "#C8A96A",
            light: "#E1CD9D",
            dark: "#9E7F41",
            hover: "#D6BC83",
          },
          ivory: {
            DEFAULT: "#F6F1E8",
            light: "#FAF7F2",
            card: "#FBF9F5",
            dark: "#E8DEC8",
          },
          beige: {
            DEFAULT: "#D8CFC1",
            light: "#EFECE6",
            dark: "#B8AC99",
          },
          white: "#FFFFFF",
        },
      },
      fontFamily: {
        serif: ["var(--font-cinzel)", "Georgia", "serif"],
        display: ["var(--font-playfair)", "Cormorant Garamond", "serif"],
        sans: ["var(--font-sans)", "Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
      },
      boxShadow: {
        luxury: "0 10px 30px -10px rgba(11, 11, 13, 0.08), 0 4px 6px -2px rgba(11, 11, 13, 0.04)",
        gold: "0 4px 20px -2px rgba(200, 169, 106, 0.25)",
        dark: "0 20px 40px -15px rgba(0, 0, 0, 0.6)",
      },
    },
  },
  plugins: [],
};

export default config;
