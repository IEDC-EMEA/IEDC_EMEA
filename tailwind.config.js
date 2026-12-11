const mossScale = {
  50: "#EEF4EC", 100: "#DCE7DA", 200: "#BCD3B9", 300: "#93B78F", 400: "#5E9468", 500: "#2F7D55",
  600: "#1D6B47", 700: "#124A31", 800: "#0F3E29", 900: "#0B2F1F", 950: "#061A11",
};
const neutral = {
  50: "#FAF8F3", 100: "#F2EEE3", 200: "#E8E2D2", 300: "#D3CCBA", 400: "#A9A291", 500: "#7A7465",
  600: "#5E594D", 700: "#4A463C", 800: "#2E2B24", 900: "#16140F", 950: "#0C0B08",
};
const signalScale = {
  50: "#FDF1EC", 100: "#FADFD4", 200: "#F4BFA9", 300: "#EC9673", 400: "#E36A43", 500: "#D9481C",
  600: "#C23E16", 700: "#A03312", 800: "#7E2A11", 900: "#5F2010", 950: "#361007",
};
const sunScale = {
  50: "#FEF8EB", 100: "#FCEFCF", 200: "#F9DF9E", 300: "#F5CB6A", 400: "#F0B43C", 500: "#E09D1F",
  600: "#C07E14", 700: "#9A6013", 800: "#7A4C15", 900: "#5E3A13", 950: "#36200A",
};

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        // Public site palette: warm paper, ink, one green accent, one signal.
        paper: {
          DEFAULT: "#F2EEE3",
          deep: "#E8E2D2",
        },
        ink: {
          DEFAULT: "#16140F",
          soft: "#4A463C",
          mute: "#7A7465",
        },
        moss: {
          DEFAULT: "#1D6B47",
          deep: "#124A31",
          tint: "#DCE7DA",
        },
        signal: "#D9481C",
        // Card / panel colour in the admin: a lighter paper, never pure white.
        surface: "#FBF9F3",
        sun: "#F0B43C",
        // Admin pages and shadcn components use Tailwind's named palettes. They are
        // mapped onto the brand so every screen shares one look:
        // grays -> warm neutrals, greens/blues -> moss, reds/oranges -> signal, yellows -> sun.
        gray: neutral,
        slate: neutral,
        zinc: neutral,
        neutral: neutral,
        stone: neutral,
        red: signalScale,
        orange: signalScale,
        rose: signalScale,
        yellow: sunScale,
        amber: sunScale,
        green: mossScale,
        blue: mossScale,
        sky: mossScale,
        indigo: mossScale,
        teal: mossScale,
        emerald: mossScale,
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', "system-ui", "sans-serif"],
        sans: ['"IBM Plex Sans"', "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "monospace"],
      },
      maxWidth: {
        page: "1240px",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
