/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        'a11y-black': '#000000',       // Tło nadrzędne (maksymalny kontrast)
        'a11y-yellow': '#FFD700',      // Akcent o wysokiej widoczności (kontrast 12:1 do czerni)
        'a11y-white': '#FFFFFF',       // Tekst podstawowy (kontrast 21:1 do czerni)
        'a11y-zinc': '#18181B',        // Tło nagłówków i paneli (kontrast 12.6:1 do żółci)
        'a11y-red': '#FF6B6B',         // Czerwień ostrzegawcza (kontrast 7.6:1 do czerni - norma AAA)
      },
      minHeight: {
        'touch': '48px',               // WCAG 2.2 AAA Target Size (minimum 48 dp)
      },
      minWidth: {
        'touch': '48px',               // WCAG 2.2 AAA Target Size (minimum 48 dp)
      },
    },
  },
  plugins: [],
};

