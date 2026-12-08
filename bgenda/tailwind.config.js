/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: { ink: '#EDEDED', void: '#0A0A0A', panel: '#121212', line: '#1F1F1F', soft: '#171717', slate2: '#A0A0A0', mute: '#5F5F5F' },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] }
    }
  },
  plugins: []
};
