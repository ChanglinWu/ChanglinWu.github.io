// Classes used in any page end up in assets/css/tw.css. After adding a class that no page used before: npm run css
const alpha = name => `rgb(var(--${name}) / <alpha-value>)`;
const home = ['xbg', 'xpanel', 'xhead', 'xout', 'xline', 'xedge', 'xgrip', 'xink', 'xbright', 'xbody', 'xsoft', 'xmute', 'xdim',
  'xgreen', 'xblue', 'xteal', 'xgold', 'xsun', 'xred', 'xorange'];

module.exports = {
  content: ['./*.html', './works.js', './weather/*', './python/*', './guestbook/*', './lab/**/*', './assets/js/**/*.js'],
  darkMode: ['selector', '.dark-theme'],            // the Python page has its own switch
  theme: {
    extend: {
      fontFamily: { mono: 'var(--font-mono)', sans: 'var(--font-sans)', cinzel: ['Cinzel', 'serif'] },      // each page names its fonts in its own style.css
      colors: {
        ...Object.fromEntries(home.map(n => [n, alpha(n)])),                   // homepage: day and night values in assets/css/home.css
        theme: alpha('theme-rgb'), accent: alpha('accent-rgb'),                // weather terminal: four colour themes in weather/style.css
        cat: { base: '#1e1e2e', mantle: '#181825', crust: '#11111b', surface: '#313244', overlay: '#45475a', text: '#cdd6f4', subtext: '#a6adc8',
          green: '#a6e3a1', teal: '#94e2d5', blue: '#89b4fa', mauve: '#cba6f7', red: '#f38ba8', yellow: '#f9e2af' },
        saberGold: '#d4af37', saberGoldGlow: '#f39c12', saberBlue: '#1e3a8a', saberDarkBlue: '#0f172a',
      },
    },
  },
};
