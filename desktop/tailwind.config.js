/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        charcoal: '#15171c',
        surface: '#1b1e25',
        surface2: '#22252e',
        border: '#2a2e38',
        accent: '#4f7bff',
        violet: '#8b5cf6'
      },
      boxShadow: {
        glass: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 8px 24px -8px rgba(0,0,0,0.5)'
      }
    }
  },
  plugins: []
};
