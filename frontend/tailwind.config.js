module.exports = {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        graphite: '#2c302e',
        iron: '#474a48',
        olive: '#909590',
        celadon: '#9ae19d',
        fern: '#537a5a',
        surface: '#ffffff',
        surfaceMuted: '#e4e8e4',
        canvas: '#f8faf8',
        accent: '#537a5a',
        accentDark: '#2c302e',
      },
      boxShadow: {
        soft: '0 10px 30px rgba(44, 48, 46, 0.08)',
        panel: '0 20px 55px rgba(44, 48, 46, 0.12)',
        strong: '0 24px 80px rgba(44, 48, 46, 0.14)',
      },
      borderRadius: {
        xl: '1.25rem',
        '2xl': '1.75rem',
      },
      fontFamily: {
        sans: ['Inter', 'Poppins', 'sans-serif'],
      },
      screens: {
        xs: '420px',
        '2xl': '1536px',
      },
      keyframes: {
        float: {
          '0%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
          '100%': { transform: 'translateY(0px)' },
        },
        'fade-in-up': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pop: {
          '0%': { transform: 'scale(0.96)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      animation: {
        float: 'float 3s ease-in-out infinite',
        'fade-in-up': 'fade-in-up 400ms ease-out both',
        pop: 'pop 220ms cubic-bezier(.2,.8,.2,1) both',
      },
    },
  },
  plugins: [],
};
