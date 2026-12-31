/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter_400Regular'],
        'sans-medium': ['Inter_500Medium'],
        'sans-semibold': ['Inter_600SemiBold'],
        'sans-bold': ['Inter_700Bold'],
        heading: ['Manrope_700Bold'],
        'heading-semibold': ['Manrope_600SemiBold'],
      },
      colors: {
        primary: '#128C7E',
        'primary-dark': '#075E54',
        secondary: '#075E54',
        background: '#F7F9F8',
        surface: '#FFFFFF',
        'bubble-user': '#D9FDD3',
        'bubble-assistant': '#FFFFFF',
        ink: '#172B26',
        muted: '#74847E',
        success: '#22C55E',
        warning: '#F59E0B',
        danger: '#EF4444',
        border: '#E4E9E7',
        'dark-background': '#0B1413',
        'dark-surface': '#122320',
        'dark-ink': '#EAF2F0',
        'dark-muted': '#8FA29C',
        'dark-border': '#1E322E',
      },
      borderRadius: {
        card: '16px',
        bubble: '18px',
      },
    },
  },
  plugins: [],
};
