/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        './{App,app,index}.{js,jsx,ts,tsx}',
        './app/**/*.{js,jsx,ts,tsx}',
        './src/**/*.{js,jsx,ts,tsx}',
    ],
    presets: [require("nativewind/preset")],
    theme: {
        extend: {
            // Odcienie amber 50–300, 700–900 są przemapowane na zieloną paletę (mięta/zieleń);
            // 400–600 zostają żółtymi akcentami. Docelowo klasy warto przemianować na semantyczne.
            colors: {
                amber: {
                    50: '#ecfdf5',
                    100: '#d1fae5',
                    200: '#a7f3d0',
                    300: '#6ee7b7',
                    700: '#047857',
                    800: '#065f46',
                    900: '#064e3b',
                },
            },
        },
    },
    plugins: [],
};
