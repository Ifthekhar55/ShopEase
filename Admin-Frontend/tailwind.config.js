/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f6f3ff", 100: "#ede7ff", 200: "#ddd2ff", 300: "#c2adff", 400: "#a07cff",
          500: "#7f4fff", 600: "#6525ef", 700: "#5119c8", 800: "#3f169a", 900: "#2a1170", 950: "#160a3d",
        },
        ink: { 50: "#f7f6fb", 100: "#efedf6", 200: "#e1deee", 300: "#c7c3dc", 400: "#9a95b8", 500: "#6f6a8f", 600: "#4f4a6e", 700: "#37334f", 800: "#25223a", 900: "#17142b" },
      },
      fontFamily: {
        sans: ['"DM Sans"', "system-ui", "-apple-system", '"Segoe UI"', "sans-serif"],
        display: ["Manrope", '"DM Sans"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(23,20,43,.05), 0 4px 16px rgba(23,20,43,.04)",
        pop: "0 12px 40px rgba(37,20,100,.18)",
      },
      keyframes: {
        fade: { from: { opacity: 0 }, to: { opacity: 1 } },
        slideIn: { from: { transform: "translateX(100%)" }, to: { transform: "translateX(0)" } },
        slideLeft: { from: { transform: "translateX(-100%)" }, to: { transform: "translateX(0)" } },
        pop: { from: { opacity: 0, transform: "translateY(8px) scale(.98)" }, to: { opacity: 1, transform: "none" } },
        shimmer: { to: { backgroundPosition: "-200% 0" } },
      },
      animation: {
        fade: "fade .16s ease-out",
        "slide-in": "slideIn .26s cubic-bezier(.2,.8,.2,1)",
        "slide-left": "slideLeft .24s cubic-bezier(.2,.8,.2,1)",
        pop: "pop .18s ease-out",
        shimmer: "shimmer 1.3s linear infinite",
      },
    },
  },
  plugins: [],
};
