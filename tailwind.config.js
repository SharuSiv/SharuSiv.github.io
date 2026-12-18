/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#08090c',
          900: '#0f1116',
          800: '#161922',
          700: '#232733',
          600: '#343a48',
          500: '#5c6476',
          400: '#8a93a6',
          300: '#b4bbc9',
          200: '#d7dbe4',
          100: '#eef0f4',
        },
        accent: {
          DEFAULT: '#ff7a2f',
          soft: '#ffb072',
          deep: '#d8551c',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        panel: '0 30px 60px -20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.06)',
        card: '0px 1px 2px 0px rgba(0, 0, 0, 0.05)',
      },
    },
  },
  plugins: [],
};
