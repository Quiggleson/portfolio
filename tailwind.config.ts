import type { Config } from "tailwindcss";

// Semantic color backed by a CSS variable from app/globals.css (supports opacity modifiers).
const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  // `dark:` variants are available for rare one-offs, but prefer semantic tokens.
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic":
          "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
      },
      keyframes: {
        fadeInBottom: {
          '0%': {
            opacity: '0',
            transform: 'translateY(20px)',
          },
          '100%': {
            opacity: '1',
            transform: 'translateY(0)',
          },
        },
        toastIn: {
          '0%': { opacity: '0', transform: 'translateY(120%) scale(.96)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        toastOut: {
          '0%': { opacity: '1', transform: 'translateY(0)' },
          '100%': { opacity: '0', transform: 'translateY(120%)' },
        },
        badgePop: {
          '0%': { transform: 'scale(.4) rotate(-20deg)', opacity: '0' },
          '60%': { transform: 'scale(1.15) rotate(4deg)', opacity: '1' },
          '100%': { transform: 'scale(1) rotate(0)' },
        },
      },
      animation: {
        fadeInBottom: 'fadeInBottom 1s ease-out',
        toastIn: 'toastIn .5s cubic-bezier(.2,.9,.3,1.2) both',
        toastOut: 'toastOut .4s ease-in both',
        badgePop: 'badgePop .6s .25s ease-out both',
      },
      colors: {
        background: token('background'),
        foreground: token('foreground'),
        surface: { DEFAULT: token('surface'), foreground: token('surface-foreground') },
        muted: { DEFAULT: token('muted'), foreground: token('muted-foreground') },
        primary: { DEFAULT: token('primary'), foreground: token('primary-foreground') },
        secondary: { DEFAULT: token('secondary'), foreground: token('secondary-foreground') },
        accent: { DEFAULT: token('accent'), foreground: token('accent-foreground') },
        border: token('border'),
        ring: token('ring'),

        // Legacy palette for the 3SAT analyzer (not themed yet; it renders in light mode).
        sat: {
          bg: '#bfbfbf',
          surface: '#cfcefd',
          'surface-dark': '#846df8',
          'btn-hover': '#fff',
          scrim: 'rgba(0, 0, 0, .5)',
        },
      },
      transitionProperty: {
        'max-height': 'max-height',
        'max-width': 'max-width',
        'filter': 'filter',
        'grid-rows': 'grid-template-rows',
      }
    },
  },
  plugins: [],
};
export default config;
