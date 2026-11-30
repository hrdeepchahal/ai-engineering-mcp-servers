/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#2563eb', 700: '#1d4ed8', 800: '#1e40af' },
        secondary: '#64748b', accent: '#f59e0b',
        background: '#ffffff', surface: '#f8fafc', foreground: '#0f172a', muted: '#64748b', border: '#e2e8f0',
        error: '#dc2626', success: '#16a34a', warning: '#d97706', info: '#0284c7',
      },
    },
  },
  plugins: [],
};
