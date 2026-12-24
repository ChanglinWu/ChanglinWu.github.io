// Shared by the 3D pages: a stage (renderer, soft room light, loop) and Xiaojie the owl as a felt figure, all modelled here.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function stage(canvas, { exposure = 1, environment = 0.5, still = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: still });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  const scene = new THREE.Scene();
  const light = new THREE.PMREMGenerator(renderer);
  scene.environment = light.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = environment;
  light.dispose();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 160);
  const fitted = [];
  const fit = () => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    fitted.forEach(f => f());
  };
  addEventListener('resize', fit);
  return {
    renderer, scene, camera,
    onFit(f) { fitted.push(f); f(); },
    run(step) {
      fit();
      const clock = new THREE.Clock();
      renderer.setAnimationLoop(() => { const dt = Math.min(clock.getDelta(), 0.05); step(dt, clock.elapsedTime); renderer.render(scene, camera); });
    },
  };
}

/** A picture drawn on a canvas, as a texture. */
export function picture(w, h, paint, repeat) {
  const c = document.createElement('canvas');
  [c.width, c.height] = [w, h];
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

export const shadows = object => { object.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return object; };
export const felt = (color, sheen = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.92, sheen, sheenRoughness: 0.55, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.5) });

const smooth = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Moves every point of a shape and lights it anew. */
function shape(geometry, move) {
  const p = geometry.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); move(v); p.setXYZ(i, v.x, v.y, v.z); }
  geometry.computeVertexNormals();
  return geometry;
}
const fluff = (v, amount) => { const n = Math.sin(v.x * 41) * Math.sin(v.y * 37 + 1) * Math.sin(v.z * 43 + 2); v.multiplyScalar(1 + n * amount); };

/** Xiaojie, about 1.9 high with the hat, feet at 0, looking along +z. */
export function owl({ hat = true } = {}) {
  const brown = felt('#a4744c'), dark = felt('#6b4930'), cream = felt('#f0dfc0'), mark = felt('#c9a478'), red = felt('#b3241e', 0.3), white = felt('#fbf8f1', 1);
  const beak = new THREE.MeshPhysicalMaterial({ color: '#e59a2f', roughness: 0.35, clearcoat: 0.6 });
  const black = new THREE.MeshPhysicalMaterial({ color: '#15110f', roughness: 0.12, clearcoat: 1 });
  const eyeWhite = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.25, clearcoat: 0.8 });
  const blush = new THREE.MeshStandardMaterial({ color: '#ee8f92', roughness: 1 });
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  root.add(body);
  body.add(head);
  const put = (to, geometry, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); to.add(m); return m; };

  // The body is one egg from foot to crown, the face and belly lie on it.
  const radius = y => 0.6 * Math.sqrt(Math.max(0, 1 - ((y - 0.72) / 0.66) ** 2)) * (1 - 0.1 * smooth(y, 0.7, 1.3)) + 0.02;
  const outline = Array.from({ length: 41 }, (_, i) => { const y = 0.05 + (1.33 * i) / 40; return new THREE.Vector2(i === 0 || i === 40 ? 0 : radius(y), y); });
  put(body, shape(new THREE.LatheGeometry(outline, 72), v => { v.z *= 0.92; }), brown);
  put(body, shape(new THREE.SphereGeometry(1, 48, 32), v => { v.set(v.x * 0.41, v.y * 0.4, v.z * 0.36); }), cream, 0, 0.5, 0.235);
  for (const [x, y] of [[-0.14, 0.62], [0, 0.6], [0.14, 0.62], [-0.2, 0.48], [-0.07, 0.46], [0.07, 0.46], [0.2, 0.48], [-0.12, 0.33], [0, 0.31], [0.12, 0.33]]) {
    const depth = 0.235 + 0.36 * Math.sqrt(Math.max(0, 1 - (x / 0.41) ** 2 - ((y - 0.5) / 0.4) ** 2));
    for (const side of [-1, 1]) { const f = put(body, new THREE.CapsuleGeometry(0.011, 0.045, 4, 8), mark, x + side * 0.018, y, depth); f.rotation.z = side * 0.75; }
  }

  // Head: ears, two discs round the eyes, eyes, beak, cheeks.
  for (const side of [-1, 1]) {
    const ear = !hat && put(head, shape(new THREE.ConeGeometry(0.13, 0.36, 24, 6), v => { v.x += side * 0.09 * (v.y + 0.18) ** 2 * 6; v.z *= 0.6; }), dark, side * 0.36, 1.27, 0.02);
    if (ear) ear.rotation.z = -side * 0.42;
    const disc = put(head, shape(new THREE.SphereGeometry(1, 40, 28), v => { v.set(v.x * 0.275, v.y * 0.275, v.z * 0.12); }), cream, side * 0.2, 0.99, 0.405);
    disc.rotation.y = side * 0.33;
    const eye = new THREE.Group();
    eye.position.set(side * 0.2, 1.0, 0.5);
    eye.rotation.y = side * 0.22;
    head.add(eye);
    put(eye, shape(new THREE.SphereGeometry(0.135, 32, 24), v => { v.z *= 0.45; }), eyeWhite);
    put(eye, shape(new THREE.SphereGeometry(0.096, 32, 24), v => { v.z *= 0.5; }), black, -side * 0.018, 0, 0.034);
    put(eye, new THREE.SphereGeometry(0.026, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffffff' }), -side * 0.018 + 0.036, 0.04, 0.074);
    eye.name = 'eye';
    const cheek = put(head, shape(new THREE.SphereGeometry(0.062, 24, 16), v => { v.z *= 0.3; }), blush, side * 0.32, 0.835, 0.45);
    cheek.rotation.y = side * 0.6;
  }
  const nose = put(head, shape(new THREE.ConeGeometry(0.068, 0.17, 24, 4), v => { v.z += (0.085 - v.y) ** 2 * 1.4; }), beak, 0, 0.88, 0.545);
  nose.rotation.x = Math.PI * 0.94;

  // Wings turn at the shoulder.
  const wings = [-1, 1].map(side => {
    const wing = new THREE.Group();
    wing.position.set(side * 0.53, 0.8, 0.02);
    const feather = put(wing, shape(new THREE.SphereGeometry(1, 36, 28), v => { const y = v.y; v.set(v.x * 0.085, y * 0.34, v.z * (0.23 - 0.1 * smooth(-y, 0.1, 1))); }), dark, side * 0.03, -0.24, 0);
    feather.rotation.z = side * 0.16;
    for (let i = 0; i < 3; i++) put(wing, new THREE.CapsuleGeometry(0.012, 0.17, 4, 8), brown, side * 0.13, -0.33, -0.075 + i * 0.075).rotation.z = side * 0.24;
    body.add(wing);
    return { wing, side };
  });

  // Feet
  for (const side of [-1, 1]) for (const turn of [-0.45, 0, 0.45]) {
    const toe = put(root, new THREE.CapsuleGeometry(0.036, 0.12, 6, 12), beak, side * 0.2 + Math.sin(turn) * 0.1, 0.036, 0.17 + Math.cos(turn) * 0.07);
    toe.rotation.set(Math.PI / 2, 0, -turn);
  }

  // Scarf: a knitted ring and two ends
  const knit = picture(64, 64, (g, w, h) => { g.fillStyle = '#b3241e'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgb(90 10 10 / .45)'; g.lineWidth = 3; for (let x = 0; x < w; x += 16) for (let y = -8; y < h + 8; y += 16) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8, y + 10); g.lineTo(x + 16, y); g.stroke(); } }, [26, 3]);
  const wool = new THREE.MeshPhysicalMaterial({ map: knit, roughness: 1, sheen: 0.3, sheenColor: new THREE.Color('#ff9a90'), sheenRoughness: 0.5 });
  const ring = put(body, shape(new THREE.TorusGeometry(0.53, 0.082, 18, 72), v => { v.z *= 1.25; }), wool, 0, 0.755, 0.01);
  ring.rotation.x = Math.PI / 2;
  ring.scale.y = 0.94;
  for (const [x, length, lean] of [[-0.3, 0.34, 0.1], [-0.19, 0.27, -0.08]]) {
    const end = put(body, shape(new THREE.BoxGeometry(0.13, length, 0.05, 6, 10, 2), v => { v.z += 0.05 * Math.sin((v.y / length + 0.5) * 3); }), wool, x, 0.68 - length / 2, 0.53);
    end.rotation.set(0.1, -0.35, lean);
  }

  if (hat) {
    // A cone that tips over to one side
    const cap = new THREE.Group();
    cap.position.set(0, 1.24, -0.01);
    cap.rotation.set(-0.1, 0, -0.08);
    const bend = v => { const t = (v.y + 0.35) / 0.7, s = smooth(t, 0.3, 1); v.x += 0.4 * s * s; v.y -= 0.24 * s * s; };
    put(cap, shape(new THREE.ConeGeometry(0.46, 0.7, 56, 28, true), v => { const t = (v.y + 0.35) / 0.7; const r = 1 + 0.22 * Math.sin(t * Math.PI); v.x *= r; v.z *= r; bend(v); }), red, 0, 0.35, 0).material.side = THREE.DoubleSide;
    const brim = put(cap, shape(new THREE.TorusGeometry(0.445, 0.085, 24, 120), v => fluff(v, 0.05)), white, 0, 0.03, 0);
    brim.rotation.x = Math.PI / 2;
    const tip = new THREE.Vector3(0, 0.35, 0);
    bend(tip);
    put(cap, shape(new THREE.IcosahedronGeometry(0.12, 6), v => fluff(v, 0.1)), white, tip.x, tip.y + 0.33, 0);
    head.add(cap);
  }
  shadows(root);

  // ---- life
  const eyes = head.children.filter(c => c.name === 'eye');
  let hop = 0, blink = 2, wave = 0;
  const gaze = { x: 0, y: 0 };
  return {
    root, gaze,
    hop() { if (hop <= 0) { hop = 1; wave = 1.4; } },
    update(dt, time, isCalm = false) {
      const breath = isCalm ? 0 : Math.sin(time * 2) * 0.012;
      body.scale.set(1 - breath * 0.5, 1 + breath, 1 - breath * 0.5);
      head.rotation.y += (gaze.x * 0.3 - head.rotation.y) * Math.min(1, dt * 5);
      head.rotation.x += (gaze.y * 0.1 - head.rotation.x) * Math.min(1, dt * 5);
      if ((blink -= dt) < 0) blink = 2.5 + Math.random() * 3.5;
      const shut = blink < 0.14 ? 0.1 : 1;
      eyes.forEach(e => { e.scale.y += (shut - e.scale.y) * Math.min(1, dt * 40); });
      if (hop > 0) hop = Math.max(0, hop - dt * 1.9);
      const up = Math.sin(hop * Math.PI);
      root.position.y = (root.userData.ground ?? 0) + up * 0.42;
      root.scale.set(1 - up * 0.04, 1 + up * 0.06, 1 - up * 0.04);
      wave = Math.max(0, wave - dt);
      wings.forEach(({ wing, side }) => { const flap = wave > 0 ? 0.75 + Math.sin(time * 22) * 0.4 : 0; wing.rotation.z += (side * flap - wing.rotation.z) * Math.min(1, dt * 14); });
    },
  };
}
