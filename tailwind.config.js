/** @type {import('tailwindcss').Config} */
// Palette: Sanzo Wada, "A Dictionary of Colour Combinations", no. 151
//   Vandar Poel's Blue #064f6e · Yellow Orange #f99d1b · Sulphur Yellow #f5ecc2
export default {
  content: [
    './index.html',
    './index.tsx',
    './App.tsx',
    './constants.ts',
    './components/**/*.{ts,tsx}',
    './services/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          // Vandar Poel's Blue
          50: '#e8f1f4',
          100: '#c9dee6',
          200: '#94bccc',
          300: '#5a95ad',
          400: '#2a7090',
          500: '#0b5f82',
          600: '#064f6e', // primary
          700: '#053f58',
          800: '#043244',
          900: '#041e2a',
        },
        accent: {
          // Yellow Orange: record / go / streak. Use dark ink (ink or brand-900) on it, never white.
          100: '#fee8c4',
          400: '#fbb24d',
          500: '#f99d1b',
          600: '#d9820a',
        },
        paper: {
          // Sulphur Yellow
          DEFAULT: '#f5ecc2',
          light: '#fffdf3',
          line: '#e3d49b',
        },
        ink: '#0d2530',
      },
      fontFamily: {
        sans: ['"Figtree Variable"', 'Figtree', 'system-ui', 'sans-serif'],
        display: ['"Zen Kaku Gothic New"', '"Figtree Variable"', 'system-ui', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'bounce-subtle': 'bounce-subtle 3s ease-in-out infinite',
        wave: 'wave 1.5s ease-in-out infinite',
        'fade-in': 'fade-in 0.3s ease-out both',
        'fade-in-up': 'fade-in-up 0.4s ease-out both',
        'scale-in': 'scale-in 0.2s ease-out both',
      },
      keyframes: {
        'bounce-subtle': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-4px)' },
        },
        wave: {
          '0%, 100%': { height: '10px' },
          '50%': { height: '20px' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'fade-in-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.96)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
      },
    },
  },
  plugins: [],
};
