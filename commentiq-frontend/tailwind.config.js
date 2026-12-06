/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#0B1220",
          soft: "#1B2433",
          muted: "#5B6472",
        },
        paper: {
          DEFAULT: "#F7F5F0",
          deep: "#EFEBE2",
        },
        accent: {
          DEFAULT: "#0F5B4E",
          soft: "#E6F0EC",
          dark: "#0A3F36",
        },
        sand: "#E9E1D3",
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "sans-serif",
        ],
        display: [
          '"Instrument Serif"',
          "Georgia",
          "Cambria",
          "Times New Roman",
          "serif",
        ],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(11, 18, 32, 0.04), 0 12px 32px -12px rgba(11, 18, 32, 0.14)",
        lift: "0 2px 4px rgba(11, 18, 32, 0.04), 0 24px 48px -20px rgba(11, 18, 32, 0.22)",
      },
      backgroundImage: {
        "paper-grid":
          "linear-gradient(rgba(11, 18, 32, 0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(11, 18, 32, 0.045) 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
};
