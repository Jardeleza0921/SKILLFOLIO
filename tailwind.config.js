/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f2f6fb',
          100: '#e2ecf7',
          200: '#c5d8ee',
          300: '#9bbce0',
          400: '#6a97cd',
          500: '#4878b5',
          600: '#365e97',
          700: '#2c4b7a',
          800: '#1d3457',
          900: '#0f2140',
          950: '#081527',
        },
        brand: {
          50: '#eff8ff',
          100: '#dcefff',
          200: '#b9dfff',
          300: '#7cc8ff',
          400: '#36acff',
          500: '#0c91f0',
          600: '#0072ce',
          700: '#0059a6',
          800: '#064b88',
          900: '#0b3f71',
        },
        teal: {
          50: '#eefcf9',
          100: '#d4f7ef',
          200: '#abeee0',
          300: '#74dfcd',
          400: '#3cc8b4',
          500: '#1fae9b',
          600: '#158b7e',
          700: '#146f66',
          800: '#155953',
          900: '#154a46',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Sora"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 33, 64, 0.06), 0 8px 24px -12px rgba(15, 33, 64, 0.18)',
        lift: '0 18px 40px -20px rgba(15, 33, 64, 0.35)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.25s ease-out',
      },
    },
  },
  plugins: [],
};
