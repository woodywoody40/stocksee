export default {
  content: ['./index.html', './*.tsx', './components/**/*.tsx'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      colors: {
        primary: '#ea580c', // Brand Orange

        background: {
          light: '#f8f9fa', // Off-white
          dark: '#111113',  // Near black
        },
        surface: {
          light: '#ffffff', // White
          dark: '#1c1c1e',  // Dark grey
        },
        outline: {
          light: '#e5e7eb', // Light grey border
          dark: 'rgba(255, 255, 255, 0.1)', // Translucent white border
        },

        'on-primary': '#ffffff',
        'on-background': {
          light: '#1f2937', // Dark grey text
          dark: '#f4f4f5',  // Off-white text
        },
        'on-surface': {
          light: '#1f2937',
          dark: '#f4f4f5',
        },
        secondary: {
          light: '#6b7280', // Medium grey text
          dark: '#a1a1aa',  // Light grey text
        },
        tertiary: {
          light: '#9ca3af',
          dark: '#52525b',
        },

        positive: '#ef4444', // Red
        negative: '#22c55e', // Green
        'brand-gold': '#f59e0b',
        'brand-orange': '#f97316',
        'surface-dark-alt': '#27272a', // Slightly lighter dark for buttons/cards
      },
      borderRadius: {
        'xl': '0.75rem',
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        'glow-orange': '0 0 30px rgba(249, 115, 22, 0.25)',
        'glow-positive': '0 0 20px rgba(239, 68, 68, 0.2)',
        'glow-negative': '0 0 20px rgba(34, 197, 94, 0.2)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-up-fade': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'backdrop-fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'stagger-in': {
           '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'flip-in': {
          '0%': { transform: 'rotateY(75deg) scale(0.8)', opacity: '0' },
          '100%': { transform: 'rotateY(0deg) scale(1)', opacity: '1' },
        },
        'flip-out': {
          '0%': { transform: 'rotateY(0deg) scale(1)', opacity: '1' },
          '100%': { transform: 'rotateY(-75deg) scale(0.8)', opacity: '0' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.3s ease-out forwards',
        'slide-up-fade': 'slide-up-fade 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards',
        'backdrop-fade-in': 'backdrop-fade-in 0.3s ease-out',
        'stagger-in': 'stagger-in 0.5s ease-out forwards',
        'flip-in': 'flip-in 0.6s cubic-bezier(0.4, 0, 0.2, 1) forwards',
        'flip-out': 'flip-out 0.4s cubic-bezier(0.4, 0, 0.2, 1) forwards',
      },
    },
  },
};
