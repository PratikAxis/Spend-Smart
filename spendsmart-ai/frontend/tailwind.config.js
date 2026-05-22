/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        darkbg: "#0d0f14",
        accent: {
          DEFAULT: "#6c6fff",
          hover: "#575ae6",
          light: "rgba(108, 111, 255, 0.1)",
        },
        successGreen: {
          DEFAULT: "#2dd4a0",
          light: "rgba(45, 212, 160, 0.1)",
        },
        dangerRed: {
          DEFAULT: "#ff5f6d",
          light: "rgba(255, 95, 109, 0.1)",
        },
        infoBlue: {
          DEFAULT: "#4facfe",
          light: "rgba(79, 172, 254, 0.1)",
        },
        cardbg: "#161920",
        bordergrey: "#232836",
        textgrey: "#8a94a6",
      },
      fontFamily: {
        sans: ["Inter", "DM Sans", "sans-serif"],
      }
    },
  },
  plugins: [],
}
