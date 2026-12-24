// A winter room, modelled here from simple shapes. Units are about half a metre. The back wall is at z = -5, the left wall at x = -5.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { stage, picture, shadows, felt, owl } from '/lab/kit.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const { renderer, scene, camera, onFit, run } = stage($('view'), { exposure: 1.05, environment: 0.32 });
scene.background = new THREE.Color('#11182a');

// ---------------------------------------------------------------- helpers
let seed = 7;
const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
const std = (color, roughness = 0.7, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
const group = (x = 0, y = 0, z = 0, turn = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = turn; return g; };
const mesh = (to, geometry, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; to.add(m); return m; };
const box = (to, material, w, h, d, x, y, z, r = 0.03) => mesh(to, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), material, x, y, z);
const tube = (to, material, r1, r2, h, x, y, z, n = 32) => mesh(to, new THREE.CylinderGeometry(r1, r2, h, n), material, x, y, z);

const grain = (base, dark) => picture(512, 512, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const y = rnd(h); g.strokeStyle = dark; g.globalAlpha = rnd(0.04, 0.2); g.lineWidth = rnd(0.5, 2.5); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w / 3, y + rnd(-9, 9), w / 1.5, y + rnd(-9, 9), w, y); g.stroke(); }
}, [1, 1]);
const planks = picture(1024, 1024, (g, w, h) => {
  const rows = 8, tall = h / rows;
  for (let r = 0; r < rows; r++) for (let x = -rnd(300); x < w;) {
    const long = rnd(300, 520), l = rnd(42, 52);
    g.fillStyle = `hsl(${rnd(25, 31)} ${rnd(34, 44)}% ${l}%)`; g.fillRect(x, r * tall, long, tall);
    for (let i = 0; i < 26; i++) { const y = r * tall + rnd(tall); g.strokeStyle = `hsl(24 40% ${l - 16}%)`; g.globalAlpha = rnd(0.05, 0.28); g.lineWidth = rnd(0.5, 2); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + long / 3, y + rnd(-6, 6), x + long / 1.5, y + rnd(-6, 6), x + long, y); g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = 'rgb(40 20 8 / .75)'; g.fillRect(x + long - 2, r * tall, 3, tall); g.fillRect(x, r * tall, long, 2.5);
    x += long;
  }
}, [1.6, 1.6]);
const oak = std('#ffffff', 0.55, { map: grain('#b98a58', '#6b431f') }), walnut = std('#ffffff', 0.5, { map: grain('#6d472c', '#2e1a0c') });
const paint = std('#efe9dc', 0.6), metal = std('#30343c', 0.35, { metalness: 0.8 }), brass = std('#d6a650', 0.3, { metalness: 0.9 });

const room = group();
scene.add(room);
const things = []; // what can be clicked: { target, name, act }
const thing = (target, name, act) => { things.push({ target, name, act }); target.traverse(o => { if (o.isMesh) o.userData.thing = things.at(-1); }); return target; };
const swaying = [];

// ---------------------------------------------------------------- floor and walls
box(room, std('#ffffff', 0.5, { map: planks }), 10.4, 0.4, 10.4, 0, -0.2, 0, 0.05);
const plaster = std('#4f6a66', 0.95), panel = std('#dcd5c4', 0.7);
const WALL = 6.2, HOLE = { z: 0.7, y: 3.35, w: 3, h: 2.7 }; // the window is in the left wall
box(room, plaster, 10.4, WALL, 0.2, 0, WALL / 2, -5.1, 0.02);
const [z0, z1, y0, y1] = [HOLE.z - HOLE.w / 2, HOLE.z + HOLE.w / 2, HOLE.y - HOLE.h / 2, HOLE.y + HOLE.h / 2];
{ // one piece with the hole cut out
  const wall = new THREE.Shape([[-5.2, 0], [5.2, 0], [5.2, WALL], [-5.2, WALL]].map(p => new THREE.Vector2(...p)));
  wall.holes.push(new THREE.Path([[z0, y0], [z0, y1], [z1, y1], [z1, y0]].map(([z, y]) => new THREE.Vector2(-z, y))));
  mesh(room, new THREE.ExtrudeGeometry(wall, { depth: 0.2, bevelEnabled: false }), plaster, -5.2, 0, 0).rotation.y = Math.PI / 2;
}
// wainscot: boards, a rail, a skirting
for (const turn of [0, 1]) {
  const side = group(turn ? -5 : 0, 0, turn ? 0 : -5, turn ? Math.PI / 2 : 0);
  for (let i = 0; i < 20; i++) box(side, panel, 0.49, 1.5, 0.05, -4.75 + i * 0.5, 0.82, 0.02, 0.015);
  box(side, panel, 10, 0.12, 0.13, 0, 1.6, 0.05); box(side, panel, 10, 0.26, 0.1, 0, 0.13, 0.05);
  room.add(side);
}

// ---------------------------------------------------------------- window, with the hills of the homepage and snow outside
const outside = document.createElement('canvas');
[outside.width, outside.height] = [240, 200];
const view = new THREE.CanvasTexture(outside);
view.colorSpace = THREE.SRGBColorSpace;
view.magFilter = THREE.NearestFilter;
const load = src => new Promise(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });
const art = Promise.all(['hills', 'hills-day', 'moon', 'sun', 'owl', 'tree', 'cabin'].map(n => load(`/assets/christmas/${n}.svg`)));
async function paintOutside(isDay) {
  const [hills, hillsDay, moon, sun] = await art, g = outside.getContext('2d');
  (isDay ? ['#8ec8ee', '#a9d6f2', '#c5e4f6', '#ddf0f9'] : ['#0b1730', '#0f1e3c', '#142749', '#1a3056']).forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 50, 240, 50); });
  g.imageSmoothingEnabled = false;
  const [land, disc] = isDay ? [hillsDay, sun] : [hills, moon];
  if (disc) g.drawImage(disc, 150, 30, 38, 38);
  if (land) g.drawImage(land, 0, 128, 384, 74);
  view.needsUpdate = true;
}
const glassy = group(-5, 0, HOLE.z);
room.add(glassy);
const pane = mesh(glassy, new THREE.PlaneGeometry(5.4, 4.6), new THREE.MeshBasicMaterial({ map: view }), -1.1, HOLE.y, 0);
pane.rotation.y = Math.PI / 2;
pane.castShadow = pane.receiveShadow = false;
for (const s of [-1, 1]) { box(glassy, paint, 0.34, HOLE.h + 0.3, 0.16, 0, HOLE.y, s * (HOLE.w / 2 + 0.03)); box(glassy, paint, 0.34, 0.16, HOLE.w + 0.3, 0, HOLE.y + s * (HOLE.h / 2 + 0.03), 0); }
box(glassy, paint, 0.08, HOLE.h, 0.09, -0.04, HOLE.y, 0); box(glassy, paint, 0.08, 0.09, HOLE.w, -0.04, HOLE.y + 0.25, 0);
box(glassy, paint, 0.7, 0.1, HOLE.w + 0.6, 0.18, HOLE.y - HOLE.h / 2 - 0.08, 0);
// curtains, in folds
for (const s of [-1, 1]) {
  const g = new THREE.PlaneGeometry(0.95, 3.7, 40, 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 34) * 0.07 * (1.15 - p.getY(i) / 6));
  g.computeVertexNormals();
  mesh(glassy, g, new THREE.MeshPhysicalMaterial({ color: '#a33a33', roughness: 0.95, sheen: 0.6, sheenColor: new THREE.Color('#ff9d8a'), side: THREE.DoubleSide }), 0.3, HOLE.y + 0.02, s * (HOLE.w / 2 + 0.28)).rotation.y = Math.PI / 2;
}
const rod = tube(glassy, brass, 0.035, 0.035, 4.7, 0.3, HOLE.y + 1.88, 0); rod.rotation.x = Math.PI / 2;
for (const s of [-1, 1]) mesh(glassy, new THREE.SphereGeometry(0.08, 24, 16), brass, 0.3, HOLE.y + 1.88, s * 2.38);
const flakes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 160 }, () => [rnd(-0.95, -0.25), rnd(-1.5, 1.5), rnd(-1.6, 1.6)]).flat(), 3)), new THREE.PointsMaterial({ color: '#ffffff', size: 0.045 }));
flakes.position.set(0, HOLE.y, 0);
glassy.add(flakes);
thing(glassy, 'Window: day or night', () => setDay(!isDay));

// ---------------------------------------------------------------- desk, chair, computer
const desk = group(-0.9, 0, -4);
room.add(desk);
box(desk, oak, 4.4, 0.14, 1.7, 0, 1.72, 0, 0.05);
for (const x of [-2, 2]) for (const z of [-0.65, 0.65]) tube(desk, walnut, 0.075, 0.05, 1.66, x, 0.83, z, 20);
box(desk, oak, 1.25, 0.95, 1.45, 1.35, 1.17, 0, 0.03);
for (const y of [1.42, 0.96]) { box(desk, oak, 1.13, 0.4, 0.06, 1.35, y, 0.74, 0.02); const pull = tube(desk, brass, 0.022, 0.022, 0.32, 1.35, y, 0.81, 12); pull.rotation.z = Math.PI / 2; }

const SCREEN = { w: 2.0, h: 1.25 };
const computer = group(-0.45, 1.79, -0.3);
desk.add(computer);
box(computer, std('#e9e6df', 0.4), 2.2, 1.45, 0.1, 0, 1.12, 0, 0.05);
const face = document.createElement('canvas');
[face.width, face.height] = [640, 400];
const faceTexture = new THREE.CanvasTexture(face);
faceTexture.colorSpace = THREE.SRGBColorSpace;
const screen = mesh(computer, new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), new THREE.MeshBasicMaterial({ map: faceTexture, toneMapped: false }), 0, 1.13, 0.056);
screen.castShadow = false;
box(computer, std('#cfcbc2', 0.35, { metalness: 0.4 }), 0.22, 0.5, 0.08, 0, 0.25, -0.06, 0.03); box(computer, std('#cfcbc2', 0.35, { metalness: 0.4 }), 0.85, 0.045, 0.5, 0, 0.025, 0, 0.02);
box(desk, std('#e9e6df', 0.5), 1.25, 0.05, 0.42, -0.45, 1.82, 0.42, 0.02);
const keys = new THREE.InstancedMesh(new RoundedBoxGeometry(0.075, 0.03, 0.075, 2, 0.012), std('#fbfaf6', 0.6), 56);
for (let i = 0; i < 56; i++) keys.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-1.0 + (i % 14) * 0.085, 1.855, 0.29 + Math.floor(i / 14) * 0.088));
desk.add(keys);
mesh(desk, new THREE.SphereGeometry(0.1, 32, 16).scale(0.75, 0.42, 1.15), std('#fbfaf6', 0.35), 0.42, 1.82, 0.44);
thing(computer, 'Computer: build a snowman', () => enterComputer());
async function paintScreen() {
  const [, , , , bird, tree, cabin] = await art, g = face.getContext('2d');
  ['#0b1730', '#0f1e3c', '#142749', '#1a3056'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 100, 640, 100); });
  g.fillStyle = '#ffffff'; for (let i = 0; i < 90; i++) g.fillRect(Math.floor(rnd(160)) * 4, Math.floor(rnd(80)) * 4, 4, 4);
  g.fillStyle = '#f3f8fd'; g.fillRect(0, 326, 640, 74);
  g.imageSmoothingEnabled = false;
  if (cabin) g.drawImage(cabin, 0, 0, cabin.width / 2, cabin.height, 24, 182, 212, 160);
  if (tree) g.drawImage(tree, 0, 0, tree.width / 2, tree.height, 468, 162, 156, 180);
  if (bird) g.drawImage(bird, 0, 0, bird.width / 2, bird.height, 270, 210, 104, 143);
  g.fillStyle = '#fff3dc'; g.font = '700 40px Menlo, monospace'; g.textAlign = 'center'; g.fillText('BUILD A SNOWMAN', 320, 78);
  g.fillStyle = '#ffd76a'; g.font = '700 21px Menlo, monospace'; g.fillText('click to play', 320, 116);
  faceTexture.needsUpdate = true;
}

const lamp = group(-1.75, 1.79, -0.25);
desk.add(lamp);
tube(lamp, brass, 0.22, 0.25, 0.05, 0, 0.03, 0); tube(lamp, brass, 0.024, 0.024, 0.95, 0, 0.5, 0, 12);
const shade = mesh(lamp, new THREE.CylinderGeometry(0.2, 0.36, 0.42, 40, 1, true), std('#f2d9a6', 0.9, { side: THREE.DoubleSide, emissive: '#ffb347', emissiveIntensity: 0.9 }), 0, 1.05, 0);
const lampLight = new THREE.PointLight('#ffb765', 9, 7, 1.7);
lampLight.position.set(0, 1.0, 0.1);
lamp.add(lampLight);
thing(lamp, 'Lamp', () => { lampLight.visible = !lampLight.visible; shade.material.emissiveIntensity = lampLight.visible ? 0.9 : 0; });
const mug = group(0.82, 1.79, 0.3);
desk.add(mug);
tube(mug, std('#c2362f', 0.3), 0.12, 0.105, 0.24, 0, 0.12, 0); tube(mug, std('#4a2a18', 0.2), 0.105, 0.105, 0.01, 0, 0.236, 0);
mesh(mug, new THREE.TorusGeometry(0.075, 0.02, 12, 32), std('#c2362f', 0.3), 0.14, 0.12, 0);

const seat = group(-1.0, 0, -2.35, 0.35);
room.add(seat);
mesh(seat, new THREE.CylinderGeometry(0.62, 0.58, 0.18, 48), felt('#d8b36a'), 0, 1.05, 0);
for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2, leg = tube(seat, walnut, 0.05, 0.035, 1.02, Math.cos(a) * 0.45, 0.5, Math.sin(a) * 0.45, 16); leg.rotation.set(Math.sin(a) * 0.16, 0, -Math.cos(a) * 0.16); }

// ---------------------------------------------------------------- pinboard
const board = group(2.15, 3.95, -4.95);
room.add(board);
box(board, oak, 2.5, 1.7, 0.09, 0, 0, 0, 0.03);
box(board, std('#ffffff', 0.98, { map: picture(256, 256, (g, w, h) => { g.fillStyle = '#c99a62'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgb(${rnd(110, 235)} ${rnd(80, 160)} ${rnd(40, 95)} / .5)`; g.fillRect(rnd(w), rnd(h), 2, 2); } }) }), 2.28, 1.48, 0.05, 0, 0, 0.03, 0.01);
const note = (x, y, turn, color, title, line) => {
  const n = mesh(board, new THREE.PlaneGeometry(0.66, 0.56), std('#ffffff', 0.95, { map: picture(330, 280, (g, w, h) => { g.fillStyle = color; g.fillRect(0, 0, w, h); g.fillStyle = '#22304d'; g.font = '700 42px Georgia, serif'; g.fillText(title, 24, 74); g.font = '26px Georgia, serif'; g.fillText(line, 24, 120); g.fillStyle = 'rgb(34 48 77 / .3)'; for (const y of [156, 186, 216]) g.fillRect(24, y, w - 60 - (y % 50), 7); }) }), x, y, 0.065);
  n.rotation.z = turn; mesh(board, new THREE.SphereGeometry(0.038, 20, 14), std('#c2362f', 0.3), x, y + 0.23, 0.09);
};
note(-0.72, 0.32, 0.05, '#fdf6e3', 'YaMa', 'wolves'); note(0.03, 0.36, -0.04, '#d8ecf7', 'Weather', 'Singapore'); note(0.74, 0.28, 0.06, '#e3f1d8', 'Python', 'lessons'); note(-0.35, -0.38, -0.06, '#fbdcd6', 'Snowman', 'a game'); note(0.42, -0.4, 0.03, '#fdf0c0', 'Viewer', '3D models');
thing(board, 'Pinboard: projects', () => openPanel('projects'));

// ---------------------------------------------------------------- bookshelf: open, with real rows of books
const shelf = group(3.75, 0, -4.45);
room.add(shelf);
{
  const [w, h, d] = [2.1, 3, 0.85];
  for (const x of [-w / 2, w / 2]) box(shelf, walnut, 0.09, h, d, x, h / 2, 0, 0.02);
  box(shelf, walnut, w, h, 0.05, 0, h / 2, -d / 2 + 0.03, 0.01);
  const colors = ['#8c2f2b', '#2f5d7c', '#d8a03f', '#3f6b4b', '#ece2cc', '#5a4a78', '#b9623a', '#27364f'];
  for (let i = 0; i < 4; i++) {
    const y = 0.1 + i * 0.95;
    box(shelf, walnut, w, 0.08, d, 0, y, 0, 0.02);
    if (i === 3) break;
    for (let x = -w / 2 + 0.09; x < w / 2 - 0.25;) {
      if (rnd() < 0.08) { x += rnd(0.12, 0.3); continue; }
      const [t, tall] = [rnd(0.07, 0.16), rnd(0.52, 0.76)], cover = std(colors[Math.floor(rnd(colors.length))], 0.75);
      const b = group(x + t / 2, y + 0.04, 0.06);
      box(b, cover, t, tall, 0.55, 0, tall / 2, 0, 0.012);
      box(b, brass, t + 0.004, 0.018, 0.553, 0, tall * 0.8, 0, 0.004); box(b, brass, t + 0.004, 0.018, 0.553, 0, tall * 0.2, 0, 0.004);
      if (rnd() < 0.12) { b.rotation.z = -0.16; x += 0.07; }
      shelf.add(b);
      x += t + 0.006;
    }
  }
  const pot = tube(shelf, std('#f2ede2', 0.5), 0.2, 0.15, 0.3, 0.6, 3.14, 0.05); pot.receiveShadow = true;
  for (let i = 0; i < 22; i++) { const a = i * 2.4, leaf = mesh(shelf, new THREE.SphereGeometry(0.12, 16, 10).scale(0.45, 0.1, 1), std(i % 3 ? '#3e7a4c' : '#5a9a5f', 0.7), 0.6 + Math.sin(a) * 0.17, 3.36 + (i % 5) * 0.05, 0.05 + Math.cos(a) * 0.17); leaf.rotation.set(-0.5 + (i % 4) * 0.2, a, 0); }
  const globe = group(-0.5, 3.01, 0); shelf.add(globe);
  tube(globe, walnut, 0.16, 0.19, 0.06, 0, 0.05, 0); tube(globe, brass, 0.02, 0.02, 0.12, 0, 0.14, 0, 12);
  mesh(globe, new THREE.SphereGeometry(0.24, 40, 28), new THREE.MeshPhysicalMaterial({ color: '#dff0ff', roughness: 0.05, transmission: 0.9, thickness: 0.2 }), 0, 0.42, 0).castShadow = false;
  tube(globe, std('#ffffff', 1), 0.2, 0.1, 0.08, 0, 0.27, 0); mesh(globe, new THREE.ConeGeometry(0.08, 0.22, 16), std('#2f7d4f'), 0, 0.42, 0);
}
thing(shelf, 'Books: about', () => openPanel('about'));

// ---------------------------------------------------------------- postbox
const post = group(3.9, 0, 0.4, 0.55);
room.add(post);
{
  const coat = new THREE.MeshPhysicalMaterial({ color: '#b8261f', roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  tube(post, std('#1d1d20', 0.5), 0.5, 0.54, 0.22, 0, 0.11, 0, 48); tube(post, coat, 0.45, 0.45, 1.5, 0, 0.97, 0, 64); tube(post, coat, 0.53, 0.5, 0.14, 0, 1.78, 0, 64);
  mesh(post, new THREE.SphereGeometry(0.5, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.38, 1), coat, 0, 1.85, 0);
  box(post, std('#0d0d0f', 0.9), 0.5, 0.07, 0.1, 0, 1.45, 0.42, 0.02); box(post, std('#f7f2e6', 0.8), 0.32, 0.4, 0.04, 0, 1.08, 0.44, 0.01);
  const letter = box(post, std('#fdfaf2', 0.9), 0.42, 0.26, 0.02, 0.02, 1.53, 0.5, 0.005); letter.rotation.set(-0.5, 0, 0.06);
}
thing(post, 'Postbox: say hello', () => openPanel('contact'));

// ---------------------------------------------------------------- armchair, floor lamp, rug
const chair = group(-3.35, 0, 2.95, 1.15);
room.add(chair);
{
  const cloth = felt('#4b6f86', 0.8), pillow = felt('#e6c27a', 0.8);
  box(chair, cloth, 1.9, 0.5, 1.7, 0, 0.58, 0, 0.16); box(chair, cloth, 1.42, 0.32, 1.35, 0, 0.95, 0.12, 0.14);
  const back = box(chair, cloth, 1.9, 1.55, 0.42, 0, 1.4, -0.72, 0.2); back.rotation.x = -0.12;
  for (const s of [-1, 1]) box(chair, cloth, 0.36, 0.95, 1.6, s * 0.86, 0.95, 0, 0.17);
  const p = box(chair, pillow, 0.8, 0.62, 0.26, 0.2, 1.38, -0.36, 0.12); p.rotation.set(-0.3, 0, 0.18);
  for (const x of [-0.75, 0.75]) for (const z of [-0.65, 0.65]) tube(chair, walnut, 0.06, 0.04, 0.34, x, 0.17, z, 16);
}
mesh(room, new THREE.CylinderGeometry(2.35, 2.35, 0.05, 96), [std('#d9c8a4', 1), std('#ffffff', 1, { map: picture(1024, 1024, (g, w) => {
  const c = w / 2;
  [['#8f2f2a', 512], ['#f1e6cf', 462], ['#8f2f2a', 440], ['#2f5146', 330], ['#f1e6cf', 316], ['#b8453c', 300], ['#f1e6cf', 120], ['#8f2f2a', 104]].forEach(([k, r]) => { g.fillStyle = k; g.beginPath(); g.arc(c, c, r, 0, 7); g.fill(); });
  g.strokeStyle = '#f1e6cf'; g.lineWidth = 9; g.lineCap = 'round';
  for (const [n, r, s] of [[16, 385, 34], [10, 215, 42]]) for (let i = 0; i < n; i++) { g.save(); g.translate(c, c); g.rotate((i / n) * Math.PI * 2); g.translate(0, -r); for (let k = 0; k < 3; k++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, -s); g.lineTo(0, s); g.moveTo(-s / 3, -s * 0.8); g.lineTo(0, -s * 0.5); g.lineTo(s / 3, -s * 0.8); g.moveTo(-s / 3, s * 0.8); g.lineTo(0, s * 0.5); g.lineTo(s / 3, s * 0.8); g.stroke(); } g.restore(); }
  g.globalAlpha = 0.1; g.strokeStyle = '#000'; g.lineWidth = 1.5; for (let r = 4; r < 512; r += 6) { g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); }
}) }), std('#d9c8a4', 1)], 0.5, 0.025, 1.2);

// ---------------------------------------------------------------- the tree in the corner
const tree = group(-4.0, 0, -4.0);
room.add(tree);
const bulbs = [];
{
  tube(tree, std('#8a5a34', 0.9), 0.38, 0.3, 0.45, 0, 0.225, 0); tube(tree, walnut, 0.1, 0.13, 0.7, 0, 0.7, 0);
  const needles = new THREE.InstancedMesh(new THREE.ConeGeometry(0.075, 0.5, 5).translate(0, 0.2, 0), std('#ffffff', 0.85), 1500);
  const at = new THREE.Object3D(), hue = new THREE.Color();
  for (let i = 0; i < 1500; i++) {
    const t = Math.pow(i / 1500, 0.72), layer = (t * 7) % 1, a = i * 2.39996, r = (1 - t) * 0.94 * (0.62 + 0.38 * (1 - layer)) * Math.sqrt(rnd(0.35, 1));
    at.position.set(Math.cos(a) * r, 0.85 + t * 3.35, Math.sin(a) * r);
    at.rotation.set(0, -a, -Math.PI / 2 - 0.42 + t * 0.9, 'YXZ');
    at.scale.setScalar(1 - t * 0.45);
    at.updateMatrix(); needles.setMatrixAt(i, at.matrix); needles.setColorAt(i, hue.setHSL(0.39 + rnd(-0.02, 0.02), 0.6, rnd(0.05, 0.13)));
  }
  needles.castShadow = needles.receiveShadow = true;
  tree.add(needles);
  const glow = ['#ff5a4d', '#ffd35a', '#5ab6ff', '#ff9ad0', '#8dff9a'];
  for (let i = 0; i < 64; i++) { const t = i / 64, a = t * 34, r = (1 - t) * 1.05 + 0.06, m = mesh(tree, new THREE.SphereGeometry(0.042, 12, 10), new THREE.MeshStandardMaterial({ color: glow[i % 5], emissive: glow[i % 5], emissiveIntensity: 2.4 }), Math.cos(a) * r, 0.95 + t * 3.1, Math.sin(a) * r); m.castShadow = false; bulbs.push(m); }
  for (let i = 0; i < 26; i++) { const t = (i + 0.5) / 28, a = i * 2.4, r = (1 - t) * 1.05 + 0.05; mesh(tree, new THREE.SphereGeometry(0.095, 28, 20), new THREE.MeshPhysicalMaterial({ color: ['#b8261f', '#d6a650', '#e9eef5'][i % 3], roughness: 0.18, metalness: 0.75, clearcoat: 1 }), Math.cos(a) * r, 0.86 + t * 3.0, Math.sin(a) * r); }
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.1 : 0.25, a = (i * Math.PI) / 5; star[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
  mesh(tree, new THREE.ExtrudeGeometry(star, { depth: 0.05, bevelSize: 0.02, bevelThickness: 0.03 }), new THREE.MeshStandardMaterial({ color: '#ffcf5a', emissive: '#ffae2a', emissiveIntensity: 0.9, metalness: 0.5, roughness: 0.3 }), 0, 4.42, 0).rotation.y = Math.PI / 4;
}
const treeLight = new THREE.PointLight('#ff9d5c', 5, 5, 1.8);
treeLight.position.set(0.9, 1.8, 0.9);
tree.add(treeLight);
let isTreeOn = true;
thing(tree, 'Tree lights', () => { isTreeOn = !isTreeOn; treeLight.visible = isTreeOn; });
for (const [x, z, w, h, a, b, turn] of [[-3.0, -3.0, 0.75, 0.55, '#b8261f', '#f1d27a', 0.4], [-3.95, -2.55, 0.6, 0.8, '#2f6b4f', '#f7f2e6', -0.2], [-2.55, -3.75, 0.5, 0.4, '#3f6f9a', '#f7f2e6', 0.1]]) {
  const g = group(x, 0, z, turn), ribbon = new THREE.MeshPhysicalMaterial({ color: b, roughness: 0.35, sheen: 1 });
  box(g, std(a, 0.6), w, h, w, 0, h / 2, 0, 0.02); box(g, ribbon, w + 0.015, h + 0.015, 0.1, 0, h / 2, 0, 0.01); box(g, ribbon, 0.1, h + 0.015, w + 0.015, 0, h / 2, 0, 0.01);
  for (const s of [-1, 1]) { const loop = mesh(g, new THREE.TorusGeometry(0.1, 0.028, 10, 32).scale(1.25, 0.8, 1.6), ribbon, s * 0.12, h + 0.08, 0); loop.rotation.z = s * 0.45; }
  room.add(g);
}

// ---------------------------------------------------------------- Xiaojie, on the rug
const bird = owl();
bird.root.position.set(0.6, 0, 1.35);
bird.root.userData.ground = 0.05;
bird.root.rotation.y = 0.75;
room.add(bird.root);
thing(bird.root, 'Xiaojie', () => bird.hop());

// ---------------------------------------------------------------- light, by day and by night
const sun = new THREE.DirectionalLight('#fff1d8', 1);
sun.position.set(7, 11, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
const sky = new THREE.HemisphereLight('#dcecff', '#6b5140', 1);
const beam = new THREE.SpotLight('#ffffff', 1, 16, 0.55, 0.7, 1.2); // through the window
beam.position.set(-9.5, 6.6, 0.4);
beam.target.position.set(0.5, 0, 1.6);
beam.castShadow = true;
beam.shadow.mapSize.set(1024, 1024);
beam.shadow.bias = -0.0006;
const readingLight = new THREE.PointLight('#ffb064', 6, 8, 1.6);
readingLight.position.set(-4.2, 2.9, 3.9);
scene.add(sun, sky, beam, beam.target, readingLight);
{ // the floor lamp behind the chair that gives it
  const g = group(-4.3, 0, 4.0); room.add(g);
  tube(g, metal, 0.34, 0.36, 0.05, 0, 0.03, 0); tube(g, metal, 0.03, 0.03, 2.9, 0, 1.48, 0, 14);
  const cone = mesh(g, new THREE.CylinderGeometry(0.26, 0.46, 0.55, 44, 1, true), std('#f2dcb0', 0.9, { side: THREE.DoubleSide, emissive: '#ffb050', emissiveIntensity: 0.85 }), 0, 3.0, 0);
  thing(g, 'Floor lamp', () => { readingLight.visible = !readingLight.visible; cone.material.emissiveIntensity = readingLight.visible ? 0.85 : 0; });
}
const hour = new Date().getHours();
let isDay;
function setDay(day) {
  isDay = day;
  sun.intensity = day ? 1.55 : 0.42;
  sun.color.set(day ? '#fff0d6' : '#8fa8e0');
  sky.intensity = day ? 0.8 : 0.5;
  sky.color.set(day ? '#e6f2ff' : '#7f95c8');
  beam.intensity = day ? 130 : 60;
  beam.color.set(day ? '#ffe7bd' : '#9db8ff');
  scene.environmentIntensity = day ? 0.3 : 0.2;
  scene.background.set(day ? '#b9d3e3' : '#11182a');
  paintOutside(day);
}
setDay(hour >= 7 && hour < 18);

// ---------------------------------------------------------------- camera
const controls = new OrbitControls(camera, renderer.domElement);
Object.assign(controls, { enableDamping: true, dampingFactor: 0.07, enablePan: false, minPolarAngle: 0.5, maxPolarAngle: 1.5, minAzimuthAngle: 0.06, maxAzimuthAngle: 1.5, minDistance: 6, maxDistance: 60 });
const HOME = { eye: new THREE.Vector3(13.5, 9.8, 13.5), look: new THREE.Vector3(0, 1.55, 0) };
const VIEWS = { about: { eye: [6.6, 3.6, 3.4], look: [3.7, 1.9, -4.4] }, projects: { eye: [2.9, 4.3, 2.6], look: [2.3, 3.8, -5] }, contact: { eye: [7.4, 3.3, 7.2], look: [4.2, 1.2, 0.4] } };
let flight = null, isAtComputer = false;
const home = () => { const far = Math.max(1.09, 1.4 / camera.aspect); return { eye: HOME.look.clone().add(HOME.eye.clone().sub(HOME.look).multiplyScalar(far)), look: HOME.look.clone() }; };
function fly(eye, look, done) {
  controls.enabled = false;
  flight = { t: 0, a: camera.position.clone(), b: eye, c: controls.target.clone(), d: look, done };
  if (calm.matches) flight.t = 0.999;
}
const goHome = () => { const h = home(); fly(h.eye, h.look, () => { controls.enabled = true; }); };
{ const h = home(); camera.position.copy(h.eye); controls.target.copy(h.look); }
onFit(() => { if (!flight && !isAtComputer && $('panel').hidden) { const h = home(); camera.position.copy(h.eye); controls.target.copy(h.look); } });

// ---------------------------------------------------------------- the panels
const PANELS = {
  about: ['About', '<p>I am WU Changlin, a builder of small web things. This room is one of them, made with Three.js.</p><p>More about me and my work is on <a href="/#section-works">the homepage</a>.</p><p>“Wish the best for the world!”</p>'],
  projects: ['Projects', '<ul><li><a href="/yama/">YaMa</a><span>Local language models play Werewolf on your Mac. Public test open.</span></li><li><a href="/weather/">Singapore time and weather</a><span>A terminal with live data from the weather service.</span></li><li><a href="/python/">Python practice</a><span>NumPy and Matplotlib lessons that run in the browser.</span></li><li><a href="/snowman/">Build a snowman</a><span>The game on the computer, on a page of its own.</span></li><li><a href="/lab/viewer/">3D model viewer</a><span>Xiaojie and other models up close.</span></li></ul>'],
  contact: ['Say hello', '<ul><li><a href="/guestbook/">Guestbook</a><span>Leave a message with your GitHub account.</span></li><li><a href="https://github.com/ChanglinWu" target="_blank" rel="noopener">github.com/ChanglinWu</a><span>My projects on GitHub.</span></li></ul>'],
};
let before = null;
function openPanel(name) {
  before = document.activeElement;
  [$('panel-title').textContent, $('panel-body').innerHTML] = PANELS[name];
  $('panel').hidden = false;
  $('close').focus({ preventScroll: true });
  const v = VIEWS[name];
  fly(new THREE.Vector3(...v.eye), new THREE.Vector3(...v.look));
}
function closePanel() {
  if ($('panel').hidden) return;
  $('panel').hidden = true;
  before?.focus?.({ preventScroll: true });
  goHome();
}
$('close').addEventListener('click', closePanel);

// ---------------------------------------------------------------- the computer: the game's own page, laid exactly on the screen
const frame = $('monitor').firstElementChild;
function enterComputer() {
  if (isAtComputer) return;
  if (!$('panel').hidden) $('panel').hidden = true;
  isAtComputer = true;
  hover(null);
  document.body.classList.add('at-computer');
  screen.updateWorldMatrix(true, false);
  const middle = screen.getWorldPosition(new THREE.Vector3());
  const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const away = Math.max(SCREEN.h / 2 / half, SCREEN.w / 2 / half / camera.aspect) * 1.1;
  fly(middle.clone().add(new THREE.Vector3(0, 0, away)), middle, () => {
    if (!isAtComputer) return;
    $('monitor').hidden = $('leave').hidden = false;
    if (!frame.src) {
      frame.addEventListener('load', () => { frame.contentWindow.addEventListener('keydown', e => { if (e.key === 'Escape') leaveComputer(); }); frame.focus(); });
      frame.src = '/snowman/';
    } else frame.focus();
    place();
  });
}
function place() {
  const isSmall = innerWidth < 700;
  $('monitor').classList.toggle('whole', isSmall);
  if (isSmall) { frame.style.cssText = `width:100%;height:100%`; return; }
  camera.updateMatrixWorld(true);
  const corner = (x, y) => { const p = screen.localToWorld(new THREE.Vector3(x * SCREEN.w / 2, y * SCREEN.h / 2, 0)).project(camera); return [((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight]; };
  const [l, t] = corner(-1, 1), [r, b] = corner(1, -1), scale = Math.min(1, (r - l) / 1080);
  $('monitor').style.cssText = `width:${r - l}px;height:${b - t}px;transform:translate(${l}px,${t}px)`;
  frame.style.cssText = `width:${(r - l) / scale}px;height:${(b - t) / scale}px;transform:scale(${scale})`;
}
function leaveComputer() {
  if (!isAtComputer) return;
  isAtComputer = false;
  $('monitor').hidden = $('leave').hidden = true;
  document.body.classList.remove('at-computer');
  goHome();
}
$('leave').addEventListener('click', leaveComputer);
addEventListener('keydown', e => { if (e.key === 'Escape') { leaveComputer(); closePanel(); } });
addEventListener('resize', () => { if (isAtComputer) { isAtComputer = false; $('monitor').hidden = true; enterComputer(); } });
document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => (b.dataset.open === 'computer' ? enterComputer() : openPanel(b.dataset.open))));

// ---------------------------------------------------------------- the pointer
const ray = new THREE.Raycaster(), spot = new THREE.Vector2();
let over = null, press = null;
const under = e => {
  spot.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
  ray.setFromCamera(spot, camera);
  return ray.intersectObject(room, true).find(h => h.object.isMesh)?.object.userData.thing ?? null; // whatever stands in front hides what is behind it
};
function hover(next, e) {
  if (e) $('tag').style.transform = `translate(${Math.min(innerWidth - 210, e.clientX + 14)}px, ${Math.max(8, e.clientY - 40)}px)`;
  if (next === over) return;
  over = next;
  renderer.domElement.style.cursor = over ? 'pointer' : 'grab';
  if (over) $('tag').textContent = over.name;
  $('tag').classList.toggle('on', !!over);
}
renderer.domElement.addEventListener('pointermove', e => {
  bird.gaze.x = (e.clientX / innerWidth) * 2 - 1;
  bird.gaze.y = (e.clientY / innerHeight) * 2 - 1;
  if (!isAtComputer && !press && e.pointerType !== 'touch') hover(under(e), e);
});
renderer.domElement.addEventListener('pointerdown', e => { press = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerleave', () => hover(null));
addEventListener('pointerup', e => {
  const from = press;
  press = null;
  if (!from || e.target !== renderer.domElement || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 6 || isAtComputer) return; // a drag looks round
  const hit = under(e);
  if (hit) hit.act();
  else closePanel();
});

// ---------------------------------------------------------------- go
paintScreen();
run((dt, time) => {
  if (flight) {
    flight.t = Math.min(1, flight.t + dt / 1.1);
    const s = flight.t * flight.t * (3 - 2 * flight.t);
    camera.position.lerpVectors(flight.a, flight.b, s);
    controls.target.lerpVectors(flight.c, flight.d, s);
    camera.lookAt(controls.target);
    if (flight.t === 1) { const { done } = flight; flight = null; done?.(); }
  } else if (controls.enabled) controls.update();
  bird.update(dt, time, calm.matches);
  bulbs.forEach((b, i) => { b.material.emissiveIntensity = !isTreeOn ? 0 : calm.matches ? 1.8 : 1.5 + Math.sin(time * 2.2 + i * 1.7) * 1.2; });
  if (!calm.matches) {
    const p = flakes.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { let y = p.getY(i) - dt * (0.25 + (i % 5) * 0.07); if (y < -1.5) y = 1.5; p.setY(i, y); p.setZ(i, p.getZ(i) + Math.sin(time + i) * 0.0012); }
    p.needsUpdate = true;
  }
});
requestAnimationFrame(() => requestAnimationFrame(() => $('wait').classList.add('gone')));
