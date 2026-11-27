/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        'a11y-black': '#000000',
        'a11y-yellow': '#FFD700',
        'a11y-white': '#FFFFFF',
        'a11y-zinc': '#18181B',
        'a11y-red': '#FF6B6B',
      },
      minHeight: {
        'touch': '48px',
      },
      minWidth: {
        'touch': '48px',
      },
    },
  },
  plugins: [],
};

