export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#FAF6EF",
        "cream-dark": "#F0E9DE",
        "gs-orange": "#D4622A",
        "gs-orange-light": "#E8875A",
        "gs-orange-pale": "#F5D5C3",
        "gs-brown": "#1C0F0A",
        "gs-brown-mid": "#3D1F12",
        "gs-green": "#2D5016",
        "gs-green-light": "#4A7A25",
        "gs-gray": "#6F665D",
        "gs-gray-light": "#C4BDB5",
        "gs-card": "#F0EBE3",
      },
      fontFamily: {
        serif: ["Georgia", "Times New Roman", "serif"],
        sans: ["Inter Variable", "system-ui", "sans-serif"],
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
        "4xl": "2rem",
      },
    },
  },
  plugins: [],
}
