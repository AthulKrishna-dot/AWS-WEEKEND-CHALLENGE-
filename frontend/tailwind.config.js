/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        darkBg: '#090d16',
        darkCard: 'rgba(17, 25, 40, 0.65)',
        darkBorder: 'rgba(255, 255, 255, 0.08)',
        lightBg: '#f8fafc',
        lightCard: 'rgba(255, 255, 255, 0.75)',
        lightBorder: 'rgba(0, 0, 0, 0.06)',
        brandViolet: '#8b5cf6',
        brandTeal: '#14b8a6',
        brandCyan: '#06b6d4',
      },
      backdropBlur: {
        xs: '2px',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        }
      }
    },
  },
  plugins: [],
}
