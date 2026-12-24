// Puts the Christmas scene round the homepage: sky and hills behind the window, lights in it, snow over everything.
// The snowmen and the snow that piles up are in snow.js (built from the snowman game).
document.body.insertAdjacentHTML('afterbegin', `
<div class="xmas-scene" aria-hidden="true">
  <div class="xmas-moon"></div><div class="xmas-hills"></div>
  <div class="sprite pine p1"></div><div class="sprite pine p2"></div><div class="sprite pine p3"></div>
  <div class="sprite cabin two"></div><div class="sprite tree two"></div>
  <div class="sprite snowman"></div><div class="sprite gifts"></div><div class="sprite owl" style="--n:2"></div>
  <canvas id="xmas-snow"></canvas>
</div>
<canvas id="xmas-yard" role="img" aria-label="Snow to build a snowman in: drag to roll a ball, drop it on another, then add a hat, a scarf and a nose"></canvas>
<div id="xmas-bubble" role="status"></div>
<canvas id="xmas-drift" aria-hidden="true"></canvas>
<div class="xmas-tools"><button type="button" id="xmas-shovel" hidden>Shovel the snow</button><button type="button" id="xmas-melt" hidden>Melt my snowmen</button></div>
`);
document.getElementById('terminal-body').insertAdjacentHTML('beforebegin', '<div class="xmas-lights" aria-hidden="true"></div>');

// Falling flakes: small squares, a few steps a second; none for those who ask for less motion, asleep in a hidden tab.
(() => {
  const c = document.getElementById('xmas-snow'), g = c.getContext('2d'), P = 4;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let W = 0, H = 0, flakes = [], timer = 0;
  const size = () => { W = c.width = Math.ceil(innerWidth / P); H = c.height = Math.ceil(innerHeight / P);
    flakes = Array.from({ length: Math.min(130, Math.round(W * H / 420)) }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H, v: .35 + (i % 3) * .25, s: i % 9 ? 1 : 2, k: Math.random() * 6 })); draw(); };
  const draw = () => { g.clearRect(0, 0, W, H); for (const f of flakes) { g.fillStyle = f.v > .7 ? '#ffffff' : '#b9cfe6'; g.fillRect(f.x | 0, f.y | 0, f.s, f.s); } };
  const step = () => { for (const f of flakes) { f.y += f.v; f.k += .05; f.x += Math.sin(f.k) * .3; if (f.y > H) { f.y = -2; f.x = Math.random() * W; } } draw(); };
  const run = () => { clearInterval(timer); timer = 0; if (!document.hidden && !still.matches) timer = setInterval(step, 1000 / 14); };
  addEventListener('resize', size); document.addEventListener('visibilitychange', run); still.addEventListener('change', run);
  size(); run();
})();

const deep = document.createElement('script');
deep.src = '/assets/christmas/snow.js';
document.body.append(deep);
