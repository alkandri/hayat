/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        mono: ['"JetBrains Mono"', 'monospace'],
        sans: ['"IBM Plex Sans"', 'sans-serif'],
      },
      colors: {
        base: '#0a0c10',
        panel: '#0f1217',
        card: '#141820',
        hover: '#1a2030',
        border: {
          DEFAULT: '#1e2535',
          bright: '#2a3550',
        },
        accent: {
          blue: '#2d7dd2',
          'blue-bright': '#4a9eff',
          green: '#00d4a0',
          red: '#ff4d6d',
          amber: '#f5a623',
          purple: '#9f7aea',
        },
        text: {
          primary: '#e8edf5',
          secondary: '#8494b0',
          muted: '#4a5568',
        },
      },
    },
  },
  plugins: [],
}
