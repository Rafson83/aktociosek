/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fdfaf3',
          100: '#faf1dd',
          200: '#f4dfb6',
          300: '#ecc584',
          400: '#e2a650',
          500: '#d48828',
          600: '#b86c1c',
          700: '#945118',
        },
        vip: {
          cream: '#faf8f5',
          pearl: '#f3efe9',
          sand: '#e8e2d8',
          gold: '#c8963e',
          goldLight: '#e6be74',
          charcoal: '#181c24',
          slate: '#4b5563',
        },
        dark: {
          950: '#090b10',
          900: '#0f131c',
          800: '#161c28',
          700: '#1f2737',
          600: '#2d3748',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      }
    },
  },
  plugins: [],
};
