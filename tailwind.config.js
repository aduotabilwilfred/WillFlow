/** @type {import('tailwindcss').Config} */
// Colours come from CSS variables in index.css, so light and dark themes share one set of names.
const v = (name) => `var(--${name})`;

export default {
  darkMode: 'class',
  content: [
    './index.html',
    './index.tsx',
    './App.tsx',
    './constants.ts',
    './components/**/*.{ts,tsx}',
    './pages/**/*.{ts,tsx}',
    './ui/**/*.{ts,tsx}',
    './state/**/*.{ts,tsx}',
    './services/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        canvas: v('canvas'),
        surface: v('surface'),
        sunken: v('sunken'),
        outline: v('outline'),
        line: v('line'),
        ink: v('ink'),
        muted: v('muted'),
        inverse: v('inverse'),
        'on-inverse': v('on-inverse'),
        brand: v('brand'),
        'brand-soft': v('brand-soft'),
        accent: v('accent'),
        'accent-soft': v('accent-soft'),
        'accent-text': v('accent-text'),
        sky: v('sky'),
        mint: v('mint'),
        pink: v('pink'),
        grape: v('grape'),
        success: v('success'),
        danger: v('danger'),
        focus: v('focus'),
      },
      fontFamily: {
        sans: ['"Work Sans"', '"Noto Sans Arabic"', '"Noto Sans SC"', 'system-ui', 'sans-serif'],
      },
      screens: {
        xs: '420px',
      },
    },
  },
  plugins: [],
};
