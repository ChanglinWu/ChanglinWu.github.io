// Shared by the pages below the homepage. Adds the way back to it and, where a page has elements marked data-panel="Name",
// a button that goes through them on small screens, where they would cover the picture.
(() => {
  const icon = path => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;

  const home = document.createElement('a');
  home.className = 'site-home';
  home.href = '/';
  home.innerHTML = `${icon('M15 18l-6-6 6-6')}<span>Home</span>`;
  document.body.append(home);

  const panels = [...document.querySelectorAll('[data-panel]')];
  if (!panels.length) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'site-panels';
  let shown = -1;
  const draw = () => {
    panels.forEach((p, i) => p.classList.toggle('is-shown', i === shown));
    const next = panels[shown + 1];
    button.innerHTML = `${icon(next ? 'M4 6h16M4 12h16M4 18h10' : 'M6 6l12 12M18 6L6 18')}<span>${next ? next.dataset.panel : 'Hide'}</span>`;
    button.setAttribute('aria-expanded', String(shown >= 0));
  };
  button.addEventListener('click', () => { shown = shown + 1 < panels.length ? shown + 1 : -1; draw(); });
  draw();
  document.body.append(button);
})();
