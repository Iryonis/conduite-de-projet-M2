/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{html,ts}"],
  theme: {
    extend: {
      colors: { primary: { DEFAULT: "#2563eb" } },
      boxShadow: { soft: "0 10px 25px rgba(2,6,23,.06), 0 4px 10px rgba(2,6,23,.04)" }
    },
  },
  plugins: [],
};
