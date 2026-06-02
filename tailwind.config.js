/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#ffffff',
        primaryDark: '#e5e5e5',
        dark: '#0a0a0a',
        darkGray: '#121212',
        card: '#181818',
      },
    },
  },
  plugins: [],
}
