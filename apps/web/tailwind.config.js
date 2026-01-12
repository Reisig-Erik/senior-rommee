/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    screens: {
      'xs': '375px',
      'sm': '640px',
      'md': '768px',
      'lg': '1024px',
      'xl': '1280px',
      '2xl': '1536px',
    },
    extend: {
      // Warm Kartenstube Colors
      colors: {
        wood: {
          dark: '#3d2314',
          medium: '#5d3a1a',
          light: '#8b5a2b',
          highlight: '#a67c52',
        },
        felt: {
          dark: '#0d3d1a',
          medium: '#1a5c2e',
          light: '#2d7a46',
          highlight: '#3d9456',
        },
        cream: {
          light: '#fdfbf7',
          medium: '#f8f4eb',
          dark: '#ebe3d5',
          shadow: '#d4c9b8',
        },
        gold: {
          light: '#f5deb3',
          medium: '#d4a54a',
          dark: '#b8860b',
        },
        card: {
          back: '#1e3a5f',
          front: '#fefefe',
          red: '#b22234',
          black: '#1a1a1a',
        },
      },
      fontFamily: {
        display: ['Crimson Pro', 'Georgia', 'serif'],
        body: ['Source Sans 3', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'senior-sm': ['1rem', { lineHeight: '1.5' }],
        'senior-base': ['1.125rem', { lineHeight: '1.6' }],
        'senior-lg': ['1.25rem', { lineHeight: '1.6' }],
        'senior-xl': ['1.5rem', { lineHeight: '1.5' }],
        'senior-2xl': ['1.875rem', { lineHeight: '1.4' }],
        'senior-3xl': ['2.25rem', { lineHeight: '1.3' }],
        'senior-4xl': ['3rem', { lineHeight: '1.2' }],
      },
      spacing: {
        'touch': '48px',
        'touch-lg': '64px',
      },
      borderRadius: {
        'card': '12px',
        'button': '10px',
      },
      boxShadow: {
        'soft': '0 4px 20px rgba(61, 35, 20, 0.15)',
        'medium': '0 8px 30px rgba(61, 35, 20, 0.2)',
        'strong': '0 12px 40px rgba(61, 35, 20, 0.3)',
        'glow': '0 0 40px rgba(212, 165, 74, 0.3)',
        'card': '0 4px 6px -1px rgba(0, 0, 0, 0.2), 0 2px 4px -1px rgba(0, 0, 0, 0.1)',
        'card-hover': '0 10px 15px -3px rgba(0, 0, 0, 0.2), 0 4px 6px -2px rgba(0, 0, 0, 0.1)',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'wood-grain': 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.03) 50%, transparent 100%), linear-gradient(#5d3a1a, #3d2314)',
      },
      transitionDuration: {
        'senior': '300ms',
      },
      animation: {
        'float': 'float 3s ease-in-out infinite',
        'shimmer': 'shimmer 2s ease-in-out infinite',
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        'spin-slow': 'spin-slow 3s linear infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% center' },
          '100%': { backgroundPosition: '200% center' },
        },
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 5px #2d7a46, 0 0 10px #1a5c2e' },
          '50%': { boxShadow: '0 0 15px #2d7a46, 0 0 25px #1a5c2e' },
        },
        'spin-slow': {
          from: { transform: 'rotate(0deg)' },
          to: { transform: 'rotate(360deg)' },
        },
      },
    },
  },
  plugins: [],
};
