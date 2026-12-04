/** @type {import('tailwindcss').Config} */
const token = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

const scale = (prefix) =>
  [50, 100, 200, 300, 400, 500, 600, 700, 800, 900].reduce((steps, step) => {
    steps[step] = `rgb(var(--c-${prefix}-${step}) / <alpha-value>)`;
    return steps;
  }, {});

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        /* Semantic surface, text and line tokens follow the selected theme. */
        surface: token('surface'),
        canvas: token('canvas'),
        'canvas-soft': token('canvas-soft'),
        ink: {
          DEFAULT: token('ink'),
          soft: token('ink-soft'),
          muted: token('ink-muted'),
          subtle: token('ink-subtle'),
        },
        line: {
          DEFAULT: token('line'),
          strong: token('line-strong'),
        },
        strong: {
          DEFAULT: token('strong'),
          hover: token('strong-hover'),
        },
        panel: {
          DEFAULT: token('panel'),
          soft: token('panel-soft'),
        },
        brand: scale('brand'),
        teal: scale('teal'),
        /* Static deep-navy scale for the marketing hero and dark feature panels. */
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
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Sora"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.125rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        card: '0 1px 1px rgb(var(--shadow-rgb) / 0.05), 0 14px 30px -20px rgb(var(--shadow-rgb) / 0.28), 0 2px 6px -4px rgb(var(--shadow-rgb) / 0.12)',
        lift: '0 24px 48px -24px rgb(var(--shadow-rgb) / 0.42), 0 4px 12px -6px rgb(var(--shadow-rgb) / 0.18)',
        soft: 'inset 0 1px 0 rgb(255 255 255 / 0.55), 0 10px 24px -18px rgb(var(--shadow-rgb) / 0.45)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in-fast': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.3s cubic-bezier(0.22, 1, 0.36, 1)',
        'fade-in-fast': 'fade-in-fast 0.2s ease-out',
      },
    },
  },
  plugins: [],
};
