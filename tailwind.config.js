/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      colors: {
        ink: {
          50: '#fafaf9',
          100: '#f4f4f2',
          200: '#e7e6e2',
          300: '#d4d3cd',
          400: '#a8a79f',
          500: '#7a7973',
          600: '#52514d',
          700: '#3a3936',
          800: '#252523',
          900: '#161615',
        },
      },
    },
  },
  plugins: [],
};
