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
        sun: "#F0B43C",
        // Admin pages use Tailwind's emerald scale; map it to the brand green.
        emerald: {
          50: "#EEF4EC",
          100: "#DCE7DA",
          200: "#BCD3B9",
          300: "#93B78F",
          400: "#5E9468",
          500: "#2F7D55",
          600: "#1D6B47",
          700: "#124A31",
          800: "#0F3E29",
          900: "#0B2F1F",
          950: "#061A11",
        },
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
