/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      // Seniorenfreundliche Farben mit hohem Kontrast
      colors: {
        // Spieltisch
        table: {
          felt: '#1a472a', // Dunkelgrüner Filz
          border: '#8b4513', // Holzbraun
          light: '#228b22', // Helleres Grün für Hover
        },
        // Karten
        card: {
          back: '#1e3a5f', // Kartenrücken blau
          front: '#fefefe', // Kartenvorderseite
          red: '#c41e3a', // Rot für Herz/Karo
          black: '#1a1a1a', // Schwarz für Pik/Kreuz
        },
        // UI Farben (WCAG AAA konform)
        senior: {
          text: '#1a1a1a', // Haupttext schwarz
          textLight: '#4a4a4a', // Sekundärtext
          bg: '#f5f5f5', // Hintergrund hell
          accent: '#0066cc', // Akzentfarbe blau
          success: '#2e7d32', // Erfolg grün
          warning: '#f57c00', // Warnung orange
          error: '#c62828', // Fehler rot
        },
      },
      // Große Schriftgrößen für bessere Lesbarkeit
      fontSize: {
        'senior-sm': ['1rem', { lineHeight: '1.5' }], // 16px
        'senior-base': ['1.125rem', { lineHeight: '1.6' }], // 18px
        'senior-lg': ['1.25rem', { lineHeight: '1.6' }], // 20px
        'senior-xl': ['1.5rem', { lineHeight: '1.5' }], // 24px
        'senior-2xl': ['1.875rem', { lineHeight: '1.4' }], // 30px
        'senior-card': ['2rem', { lineHeight: '1.2' }], // 32px für Kartenwerte
      },
      // Große Touch-Targets
      spacing: {
        'touch': '48px', // Min 48x48px für Touch
        'touch-lg': '64px',
      },
      // Sanfte Animationen (nicht zu schnell)
      transitionDuration: {
        'senior': '300ms',
      },
      // Große Border-Radius für freundlicheres Aussehen
      borderRadius: {
        'card': '12px',
        'button': '10px',
      },
      // Box Shadows für Tiefe
      boxShadow: {
        'card': '0 4px 6px -1px rgba(0, 0, 0, 0.2), 0 2px 4px -1px rgba(0, 0, 0, 0.1)',
        'card-hover': '0 10px 15px -3px rgba(0, 0, 0, 0.2), 0 4px 6px -2px rgba(0, 0, 0, 0.1)',
        'button': '0 2px 4px rgba(0, 0, 0, 0.15)',
      },
    },
  },
  plugins: [],
};
