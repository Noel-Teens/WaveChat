/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        whatsapp: {
          dark: '#111b21',
          darker: '#0b141a',
          panel: '#202c33',
          lighter: '#2a3942',
          hover: '#2a3942',
          green: '#00a884',
          'green-dark': '#008069',
          'green-light': '#d9fdd3',
          gray: '#8696a0',
          'gray-light': '#aebac1',
          'blue': '#53bdeb',
          'teal': '#005c4b',
          'teal-light': '#025c4b',
          'message-out': '#005c4b',
          'message-in': '#202c33',
        }
      },
      fontFamily: {
        sans: ['Segoe UI', 'Helvetica Neue', 'Helvetica', 'Arial', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'bounce-slight': 'bounce-slight 1s infinite',
      },
      keyframes: {
        'bounce-slight': {
          '0%, 100%': { transform: 'translateY(-5%)' },
          '50%': { transform: 'translateY(0)' },
        }
      }
    },
  },
  plugins: [],
}
