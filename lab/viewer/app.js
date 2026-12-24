// A model viewer. Xiaojie is modelled in lab/kit.js; the others are Khronos sample assets, fetched when chosen, or a file of the visitor's.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { stage, owl } from '/lab/kit.js';

const SAMPLES = 'https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Assets@6927e3f720516e33929f0361d564a2c075f4b3d2/Models/';
const PAGE = 'https://github.com/KhronosGroup/glTF-Sample-Assets/tree/6927e3f720516e33929f0361d564a2c075f4b3d2/Models/';
const MODELS = [
  { id: 'xiaojie', name: { en: 'Xiaojie the owl', zh: '小界' }, credit: { en: 'An original figure by WU Changlin', zh: '原创玩偶，WU Changlin' } },
  { id: 'AntiqueCamera', name: { en: 'Antique camera', zh: '老式相机' }, by: 'Maximillan Kamps', licence: 'CC0' },
  { id: 'ToyCar', name: { en: 'Toy car', zh: '玩具车' }, by: 'Guido Odendahl, Eric Chadwick', licence: 'CC0' },
  { id: 'GlassVaseFlowers', name: { en: 'Flowers in a vase', zh: '花瓶' }, by: 'Eric Chadwick, Rico Cilliers', licence: 'CC0' },
  { id: 'Lantern', name: { en: 'Lantern', zh: '提灯' }, by: 'sbtron, Frank Galligan', licence: 'CC0' },
  { id: 'BoomBox', name: { en: 'Boom box', zh: '收录机' }, by: 'Microsoft', licence: 'CC0', turn: Math.PI },
  { id: 'Fox', name: { en: 'Fox', zh: '狐狸' }, by: 'PixelMannen (CC0); rigging tomkranis, conversion @AsoboStudio and @scurest', licence: 'CC BY 4.0', turn: 0.7 },
];
const WORDS = {
  en: { look: 'Look', full: 'Full', clay: 'Clay', wire: 'Wire', turn: 'Turntable', reset: 'Reset view', light: 'Light', backdrop: 'Backdrop', motion: 'Animation', play: 'Play', pause: 'Pause', facts: 'Model', triangles: 'Triangles', points: 'Vertices', parts: 'Meshes', clips: 'Animations',
    open: 'Open a file', photo: 'Save picture', lang: '中文', loading: 'Loading', failed: 'This model could not be loaded. Check the connection and choose it again.', bad: 'This file could not be read. A single .glb file works best.', own: 'Your file stays on this device', night: 'Night', paper: 'Paper', forest: 'Forest' },
  zh: { look: '外观', full: '完整', clay: '素模', wire: '线框', turn: '转台', reset: '复位', light: '光线', backdrop: '背景', motion: '动画', play: '播放', pause: '暂停', facts: '模型', triangles: '三角面', points: '顶点', parts: '网格', clips: '动画',
    open: '打开文件', photo: '存图', lang: 'English', loading: '正在加载', failed: '模型加载失败，请检查网络后再选一次。', bad: '读不了这个文件，最好用单个 .glb 文件。', own: '文件只留在你的设备上', night: '夜晚', paper: '纸面', forest: '森林' },
};
const BACKDROPS = { night: ['#1a2233', '#262f45'], paper: ['#e9e4d8', '#ded7c6'], forest: ['#23352e', '#2e443b'] };

const $ = id => document.getElementById(id);
const asked = new URLSearchParams(location.search);
const kept = (() => { try { return localStorage.getItem('viewer-lang'); } catch { return null; } })();
let lang = asked.get('lang') || kept || (navigator.language.startsWith('zh') ? 'zh' : 'en');
if (!WORDS[lang]) lang = 'en';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const { renderer, scene, camera, onFit, run } = stage($('view'), { exposure: 1.05, environment: 0.75, still: true });
const controls = new OrbitControls(camera, renderer.domElement);
Object.assign(controls, { enableDamping: true, dampingFactor: 0.07, maxPolarAngle: Math.PI / 2 - 0.02, minDistance: 2.2, maxDistance: 16, autoRotate: !calm, autoRotateSpeed: 0.9 });

const key = new THREE.SpotLight('#fff0dc', 90, 20, 0.5, 0.8, 1.9);
key.position.set(3.4, 5.6, 4);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.bias = -0.0003;
key.shadow.normalBias = 0.02;
const rim = new THREE.DirectionalLight('#9fc4ff', 1.6);
rim.position.set(-4, 3, -4);
const floorMaterial = new THREE.MeshStandardMaterial({ roughness: 0.95 });
const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 64), floorMaterial);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.56, 0.16, 96), new THREE.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 0.5 }));
plinth.position.y = 0.08;
plinth.castShadow = plinth.receiveShadow = true;
scene.add(key, rim, floor, plinth);

// ---- the model on the plinth
const HEIGHT = 2.1;
let model = null, bird = null, mixer = null, action = null, isPlaying = true, mode = 'full', chosen = 0;
const originals = new Map();
const clay = new THREE.MeshStandardMaterial({ color: '#c9c2b6', roughness: 0.85 });
const wire = new THREE.MeshBasicMaterial({ color: '#ffd27a', wireframe: true });

function frame() { // far enough for a narrow window too
  const far = 7.4 * Math.max(1, 0.95 / camera.aspect);
  controls.target.set(0, 1.12, 0);
  camera.position.set(0.42 * far, 0.36 * far + 0.5, 0.86 * far);
  controls.update();
}
function clear() {
  if (!model) return;
  scene.remove(model);
  mixer?.stopAllAction();
  setMode('full', false);
  model.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); } });
  model = bird = mixer = action = null;
  originals.clear();
}
function show(object, clips = [], turn = 0) {
  clear();
  model = new THREE.Group();
  model.add(object);
  object.rotation.y += turn;
  model.updateMatrixWorld(true);
  const size = new THREE.Box3().setFromObject(object, true), span = size.getSize(new THREE.Vector3()), middle = size.getCenter(new THREE.Vector3());
  const scale = Math.min(HEIGHT / span.y, 2.7 / Math.max(span.x, span.z));
  object.position.sub(new THREE.Vector3(middle.x, size.min.y, middle.z));
  model.scale.setScalar(scale);
  model.position.y = 0.16;
  let triangles = 0, points = 0, parts = 0;
  model.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    originals.set(o, o.material);
    parts += 1;
    points += o.geometry.attributes.position.count;
    triangles += (o.geometry.index ?? o.geometry.attributes.position).count / 3;
  });
  scene.add(model);
  setMode(mode);
  $('motion').hidden = !clips.length;
  if (clips.length) {
    mixer = new THREE.AnimationMixer(object);
    $('clip').replaceChildren(...clips.map((c, i) => new Option(c.name || `${i + 1}`, i)));
    $('clip').onchange = () => { const next = mixer.clipAction(clips[$('clip').value]); action?.fadeOut(0.3); next.reset().fadeIn(action ? 0.3 : 0).play(); action = next; };
    $('clip').onchange();
    isPlaying = !calm;
  }
  facts = { triangles: Math.round(triangles), points, parts, clips: clips.length };
  words();
}
let facts = {};
function setMode(next, isKept = true) {
  if (isKept) mode = next;
  originals.forEach((m, o) => { o.material = next === 'full' ? m : next === 'clay' ? clay : wire; });
  document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
}
let messageKey = null;
function message(k) { messageKey = k; $('message').hidden = !k; if (k) $('message').textContent = WORDS[lang][k]; }

const loader = new GLTFLoader();
let request = 0; // only the last one asked for is shown
async function choose(index) {
  chosen = index;
  const m = MODELS[index], mine = ++request;
  words();
  message(null);
  if (m.id === 'xiaojie') { const o = owl(); show(o.root); bird = o; return; }
  message('loading');
  try {
    const gltf = await loader.loadAsync(`${SAMPLES}${m.id}/glTF-Binary/${m.id}.glb`);
    if (mine !== request) return;
    show(gltf.scene, gltf.animations, m.turn);
    message(null);
  } catch { if (mine === request) message('failed'); }
}
async function openFile(file) {
  if (!file) return;
  const mine = ++request;
  message('loading');
  try {
    const gltf = await loader.parseAsync(await file.arrayBuffer(), '');
    if (mine !== request) return;
    own = file.name;
    chosen = -1;
    show(gltf.scene, gltf.animations);
    message(null);
  } catch { if (mine === request) message('bad'); }
}
let own = '';

// ---- words and buttons
function words() {
  const w = WORDS[lang], m = MODELS[chosen];
  document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : 'en';
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = w[e.dataset.t]; });
  document.querySelectorAll('[data-mode]').forEach(b => { b.textContent = w[b.dataset.mode]; });
  for (const id of ['turn', 'reset', 'open', 'photo', 'lang']) $(id).textContent = w[id];
  $('play').textContent = isPlaying ? w.pause : w.play;
  $('turn').setAttribute('aria-pressed', String(controls.autoRotate));
  $('name').textContent = m ? m.name[lang] : own;
  if (!m) $('credit').textContent = w.own;
  else if (m.credit) $('credit').textContent = m.credit[lang];
  else { const a = document.createElement('a'); [a.href, a.target, a.rel, a.textContent] = [PAGE + m.id, '_blank', 'noopener', m.licence]; $('credit').replaceChildren(`${m.by}, `, a); }
  $('facts').replaceChildren(...['triangles', 'points', 'parts', 'clips'].flatMap(k => { const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = w[k]; d.textContent = (facts[k] ?? 0).toLocaleString('en'); return [t, d]; }));
  $('models').replaceChildren(...MODELS.map((x, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x.name[lang]; b.setAttribute('aria-pressed', String(i === chosen)); b.onclick = () => choose(i); return b; }));
  const at = $('backdrop').value || 'night';
  $('backdrop').replaceChildren(...Object.keys(BACKDROPS).map(k => new Option(w[k], k, false, k === at)));
  if (messageKey) message(messageKey);
}
function backdrop() {
  const [far, near] = BACKDROPS[$('backdrop').value];
  scene.background = new THREE.Color(far);
  scene.fog = new THREE.Fog(far, 9, 24);
  floorMaterial.color.set(near);
  plinth.material.color.set(near).offsetHSL(0, 0, 0.1);
}
function light() { const v = Number($('light').value); key.intensity = 90 * v; rim.intensity = 1.6 * v; scene.environmentIntensity = 0.55 * v; }
document.querySelectorAll('[data-mode]').forEach(b => { b.onclick = () => setMode(b.dataset.mode); });
$('turn').onclick = () => { controls.autoRotate = !controls.autoRotate; words(); };
$('reset').onclick = frame;
$('light').oninput = light;
$('backdrop').onchange = backdrop;
$('play').onclick = () => { isPlaying = !isPlaying; words(); };
$('open').onclick = () => $('file').click();
$('file').onchange = e => { openFile(e.target.files[0]); e.target.value = ''; };
$('lang').onclick = () => { lang = lang === 'zh' ? 'en' : 'zh'; try { localStorage.setItem('viewer-lang', lang); } catch { /* not kept */ } words(); };
$('photo').onclick = () => { renderer.render(scene, camera); renderer.domElement.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'model.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); }); };
addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('dropping'); });
addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('dropping'); });
addEventListener('drop', e => { e.preventDefault(); document.body.classList.remove('dropping'); openFile(e.dataTransfer.files[0]); });
let press = null;
renderer.domElement.addEventListener('pointerdown', e => { press = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e => { if (press && Math.hypot(e.clientX - press[0], e.clientY - press[1]) < 6) bird?.hop(); press = null; });
renderer.domElement.addEventListener('pointermove', e => { if (bird) { bird.gaze.x = (e.clientX / innerWidth) * 2 - 1; bird.gaze.y = (e.clientY / innerHeight) * 2 - 1; } });

choose(Math.max(0, MODELS.findIndex(m => m.id.toLowerCase() === (asked.get('model') ?? '').toLowerCase())));
backdrop();
light();
onFit(frame);
run((dt, time) => { controls.update(dt); if (isPlaying) mixer?.update(dt); bird?.update(dt, time, calm); });
