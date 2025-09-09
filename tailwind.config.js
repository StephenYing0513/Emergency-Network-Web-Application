/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
      "./views/**/*.ejs",
      "./public/**/*.js",
    ],
    theme: {
      extend: {
        fontFamily: {
            inter: ['Inter', 'sans-serif'],
            roboto: ['Roboto', 'sans-serif'],
            poppins: ['Poppins', 'sans-serif'],
            monsterrat: ['Montserrat, sans-serif'],
            lato: ['Lato', 'sans-serif']
        },
      },
    },
    plugins: [],
  };