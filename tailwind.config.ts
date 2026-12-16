import type { Config } from "tailwindcss";

// צבעי המותג של זלדי
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        zeldi: {
          purple: "#4D2A7C", // סגול עמוק – כותרות, לוגו
          deep: "#2A1252",
          mauve: "#AC5081", // פס יצירת קשר, כוכבים
          lilac: "#A265A8",
          pink: "#E0389A",
          star: "#E58CBC", // ורוד כוכב בהיר – הדגשות על רקע כהה
          orange: "#F28A3C",
          gold: "#F5C04A",
          teal: "#2E8FA0",
          mist: "#F7F3FB", // רקע אפליקציה עדין
          line: "#ECE4F3",
        },
      },
      fontFamily: {
        sans: ["Assistant", "system-ui", "sans-serif"],
        display: ["Rubik", "Assistant", "sans-serif"],
        hand: ["ZeldiYadZorem", "Assistant", "sans-serif"],
      },
      backgroundImage: {
        hero: "linear-gradient(120deg, #5B1FA0 0%, #E0389A 60%, #F28A3C 110%)",
        xii: "linear-gradient(270deg, #A265A8, #4D2A7C)",
      },
      boxShadow: {
        card: "0 1px 2px rgba(77,42,124,.06), 0 8px 24px -12px rgba(77,42,124,.18)",
      },
      borderRadius: { curve: "88px" },
    },
  },
  plugins: [],
} satisfies Config;
