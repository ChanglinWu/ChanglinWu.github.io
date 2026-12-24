// Day from 7:00 to 18:00 by the visitor's own clock, night otherwise; looked at again every minute. ?theme=day or ?theme=night shows one of them.
(() => {
  const asked = new URLSearchParams(location.search).get('theme');
  const pick = () => { const h = new Date().getHours(), day = asked ? asked === 'day' : h >= 7 && h < 18;
    document.documentElement.classList.toggle('day', day); document.querySelector('meta[name="theme-color"]').content = day ? '#8ec8ee' : '#0b1730'; };
  pick(); setInterval(pick, 60000); document.addEventListener('visibilitychange', pick);
})();
