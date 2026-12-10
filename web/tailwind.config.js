/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#0B1020',
        sidebar: '#111827',
        card: '#172033',
        primary: '#8B5CF6',
        secondary: '#22D3EE'
      }
    }
  },
  plugins: []
};
