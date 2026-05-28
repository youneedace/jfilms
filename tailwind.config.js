/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#00b4d8',
        primaryDark: '#0096b4',
        dark: '#111111',
        darkGray: '#1a1a1a',
        card: '#1e1e1e',
      },
    },
  },
  plugins: [],
}
