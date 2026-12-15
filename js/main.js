import * as THREE from 'three';
import { SITE } from './config.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const PINK = 0xff3d8b, CYAN = 0x38e8ff, ORANGE = 0xff7a45;

/* ---------- Intro / HUD text ---------- */
$('introSmall').textContent = SITE.introSmall;
$('introTitle').textContent = SITE.title;
$('introSub').textContent = SITE.subtitle;
$('hudName').textContent = SITE.name;
document.title = SITE.name + ' · Multimedia Designer';

/* ---------- Renderer / scene ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 1, .1, 900);

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const grad = (g, stops) => { stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };

scene.background = canvasTex(4, 256, (x, w, h) => { x.fillStyle = grad(x.createLinearGradient(0, 0, 0, h), [[0, '#1d0640'], [.45, '#7a1fa0'], [.75, '#ff3d8b'], [1, '#ffb36b']]); x.fillRect(0, 0, w, h); });
scene.fog = new THREE.Fog(0xff6fa0, 60, 420);

/* Sun */
const sun = new THREE.Mesh(new THREE.CircleGeometry(70, 64), new THREE.MeshBasicMaterial({ fog: false, map: canvasTex(512, 512, (x, w, h) => {
  x.fillStyle = grad(x.createLinearGradient(0, 0, 0, h), [[0, '#fff2a8'], [.5, '#ff8a4c'], [1, '#ff2e88']]); x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9; i++) x.fillRect(0, h * .5 + i * 30, w, 3 + i * 2.2);
}), transparent: true }));
sun.position.set(0, 55, -430); scene.add(sun);

/* ---------- Layout numbers ---------- */
const STEP = 28, START_Z = -50;
const works = SITE.works;
const END_Z = START_Z - works.length * STEP - 70;
const LEN = Math.abs(END_Z) + 300;

/* ---------- Ground, road, neon edges ---------- */
const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, LEN * 2), new THREE.MeshBasicMaterial({ color: 0x2b0f3f }));
ground.rotation.x = -Math.PI / 2; ground.position.set(0, -.02, END_Z / 2); scene.add(ground);

const roadTex = canvasTex(64, 256, (x, w, h) => { x.fillStyle = '#17082b'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffe9a8'; x.fillRect(w / 2 - 2, 20, 4, 90); });
roadTex.wrapT = THREE.RepeatWrapping; roadTex.repeat.set(1, LEN / 14);
const road = new THREE.Mesh(new THREE.PlaneGeometry(16, LEN * 2), new THREE.MeshBasicMaterial({ map: roadTex }));
road.rotation.x = -Math.PI / 2; road.position.set(0, 0, END_Z / 2); scene.add(road);

[-8, 8].forEach((x, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.25, .12, LEN * 2), new THREE.MeshBasicMaterial({ color: i ? CYAN : PINK })); m.position.set(x, .06, END_Z / 2); scene.add(m); });

/* ---------- Buildings (dark boxes + neon outlines) ---------- */
const edgeMats = [new THREE.LineBasicMaterial({ color: PINK }), new THREE.LineBasicMaterial({ color: CYAN }), new THREE.LineBasicMaterial({ color: ORANGE })];
for (let z = 80; z > END_Z - 200; z -= 17) for (const side of [-1, 1]) {
  const w = 9 + Math.random() * 8, h = 14 + Math.random() * 56, d = 12;
  const g = new THREE.BoxGeometry(w, h, d);
  const b = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(.78 + Math.random() * .08, .6, .1 + Math.random() * .07) }));
  b.position.set(side * (34 + Math.random() * 22), h / 2, z); scene.add(b);
  b.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), edgeMats[(Math.random() * 3) | 0]));
}

/* ---------- Palm trees ---------- */
const trunkG = new THREE.CylinderGeometry(.14, .26, 7, 6), trunkM = new THREE.MeshBasicMaterial({ color: 0x4a2040 });
const leafG = new THREE.ConeGeometry(.45, 3.6, 3), leafM = new THREE.MeshBasicMaterial({ color: 0x14d6a8 });
for (let z = 40; z > END_Z - 20; z -= 15) for (const side of [-1, 1]) {
  const p = new THREE.Group(); p.position.set(side * 10.5, 0, z + (side > 0 ? 5 : 0));
  const t = new THREE.Mesh(trunkG, trunkM); t.position.y = 3.5; t.rotation.z = side * .06; p.add(t);
  const top = new THREE.Group(); top.position.set(side * .4, 7, 0);
  for (let k = 0; k < 7; k++) { const piv = new THREE.Group(); piv.rotation.y = k * Math.PI * 2 / 7; const l = new THREE.Mesh(leafG, leafM); l.position.x = 1.6; l.rotation.z = -Math.PI / 2 - .55; piv.add(l); top.add(piv); }
  p.add(top); scene.add(p);
}

/* ---------- Clickable helpers ---------- */
const clickables = [];
const vids = [];
function textTex(text, sub, w = 1024, h = 160, bg = ['#2a0a4a', '#ff3d8b']) {
  return canvasTex(w, h, (x, W, H) => {
    x.fillStyle = grad(x.createLinearGradient(0, 0, W, 0), [[0, bg[0]], [1, bg[1]]]); x.fillRect(0, 0, W, H);
    x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center';
    x.font = `${sub ? H * .4 : H * .55}px "Archivo Black", Impact, sans-serif`; x.fillText(text, W / 2, sub ? H * .36 : H / 2, W - 40);
    if (sub) { x.font = `${H * .22}px Outfit, sans-serif`; x.fillStyle = '#ffd6e8'; x.fillText(sub, W / 2, H * .75, W - 40); }
  });
}
const flat = (tex, w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
const poleM = new THREE.MeshBasicMaterial({ color: 0x120622 });

function mediaTexture(wk) {
  if (wk.video) {
    const v = document.createElement('video'); v.src = wk.video; v.loop = v.muted = v.playsInline = true; v.crossOrigin = 'anonymous'; vids.push(v);
    const t = new THREE.VideoTexture(v); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  if (wk.image) { const t = new THREE.TextureLoader().load(wk.image); t.colorSpace = THREE.SRGBColorSpace; return t; }
  return canvasTex(640, 360, (x, w, h) => {
    x.fillStyle = grad(x.createLinearGradient(0, 0, w, h), [[0, '#ffb36b'], [.5, '#ff3d8b'], [1, '#7a1fa0']]); x.fillRect(0, 0, w, h);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '48px "Archivo Black", Impact'; x.fillText(wk.title, w / 2, h / 2, w - 60);
    x.font = '24px Outfit, sans-serif'; x.fillText('add your work in config.js', w / 2, h / 2 + 44);
  });
}

/* ---------- Gantries (district signs) + billboards ---------- */
const stops = { Start: 22 }; // name -> z to teleport to
let lastCat = null;
works.forEach((wk, i) => {
  const z = START_Z - i * STEP;
  if (wk.category !== lastCat) {
    lastCat = wk.category; stops[wk.category] = z + 20;
    const g = new THREE.Group(); g.position.set(0, 0, z + 14);
    [-9, 9].forEach(x => { const p = new THREE.Mesh(new THREE.BoxGeometry(.6, 11, .6), poleM); p.position.set(x, 5.5, 0); g.add(p); });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(19.4, 2.8, .5), new THREE.MeshBasicMaterial({ color: PINK })); beam.position.y = 11; g.add(beam);
    const s = flat(textTex(wk.category.toUpperCase(), null, 1024, 140), 18.4, 2.5); s.position.set(0, 11, .27); g.add(s);
    scene.add(g);
  }
  const side = i % 2 ? 1 : -1;
  const g = new THREE.Group(); g.position.set(side * 14.5, 6.2, z); g.rotation.y = -side * .8;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(12.8, 7.5, .4), new THREE.MeshBasicMaterial({ color: i % 2 ? CYAN : PINK })); g.add(frame);
  const board = flat(mediaTexture(wk), 12, 6.75); board.position.z = .22; g.add(board);
  const label = flat(textTex(wk.title, wk.category, 1024, 200), 12, 2.3); label.position.set(0, -5, .1); g.add(label);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.25, .3, 6.2, 8), poleM); pole.position.set(0, -3.1, -.3); g.add(pole);
  board.userData = label.userData = { title: wk.title, action: () => openWork(wk) };
  clickables.push(board, label); scene.add(g);
});

/* Showreel screen, About sign, Contact sign */
function bigSign(text, sub, pos, w, h, action, rotY = 0, colors) {
  const g = new THREE.Group(); g.position.set(...pos); g.rotation.y = rotY;
  const f = new THREE.Mesh(new THREE.BoxGeometry(w + .8, h + .8, .5), new THREE.MeshBasicMaterial({ color: PINK })); g.add(f);
  const s = flat(textTex(text, sub, 1024, Math.round(1024 * h / w), colors), w, h); s.position.z = .27; s.userData = { title: text, action }; g.add(s); clickables.push(s);
  scene.add(g); return g;
}
bigSign('▶ SHOWREEL', 'click to watch', [0, 13, -10], 24, 13.5, openReel, 0, ['#ff7a45', '#7a1fa0']);
bigSign('ABOUT ME', 'services · tools · story', [-13, 5, 4], 9, 4.5, openAbout, .7);
bigSign('CONTACT', SITE.contactText, [0, 10, END_Z], 30, 9, openContact, 0, ['#7a1fa0', '#ff3d8b']);
stops['Showreel'] = -4; stops['About'] = 20; stops['Contact'] = END_Z + 24;

/* ---------- Modals ---------- */
const modal = $('modal'), mbody = $('mbody');
function embed(u) {
  const y = u.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/), v = u.match(/vimeo\.com\/(\d+)/);
  if (y) return `<iframe src="https://www.youtube.com/embed/${y[1]}" allowfullscreen></iframe>`;
  if (v) return `<iframe src="https://player.vimeo.com/video/${v[1]}" allowfullscreen></iframe>`;
  return null;
}
function show(html) { mbody.innerHTML = html; modal.hidden = false; document.exitPointerLock?.(); }
const hide = () => { modal.hidden = true; mbody.innerHTML = ''; };
$('close').onclick = hide; modal.onclick = e => { if (e.target === modal) hide(); };
addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });

function openWork(w) {
  const m = (w.link && embed(w.link)) || (w.video && `<video src="${esc(w.video)}" controls autoplay playsinline></video>`) || (w.image && `<img src="${esc(w.image)}" alt="${esc(w.title)}">`) || '';
  show(`<small>${esc(w.category)}</small><h2>${esc(w.title)}</h2>${m ? `<div class="media">${m}</div>` : ''}<p>${esc(w.desc)}</p>${w.link ? `<a class="btn" href="${esc(w.link)}" target="_blank" rel="noopener">Open project</a>` : ''}`);
}
function openReel() {
  const u = (SITE.showreel || '').trim();
  const m = !u ? '<div style="display:grid;place-items:center;font:1.4rem Archivo Black;color:#ff3d8b">Add your showreel in js/config.js</div>' : embed(u) || `<video src="${esc(u)}" controls autoplay playsinline></video>`;
  show(`<h2>Showreel</h2><div class="media">${m}</div>`);
}
function openAbout() {
  show(`<h2>About ${esc(SITE.name)}</h2><p>${esc(SITE.about)}</p><div class="chips">${SITE.tools.map(t => `<span>${esc(t)}</span>`).join('')}</div><div class="svc">${SITE.services.map(s => `<div><b>${s[0]} ${esc(s[1])}</b><p>${esc(s[2])}</p></div>`).join('')}</div>`);
}
function openContact() {
  show(`<h2>Let's work together</h2><p>${esc(SITE.contactText)}</p>${SITE.social.map((s, i) => `<a class="btn ${i ? 'alt' : ''}" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join('')}`);
}

/* ---------- Fast travel menu ---------- */
let goal = null;
$('places').innerHTML = Object.keys(stops).map(k => `<button data-k="${esc(k)}">${esc(k)}</button>`).join('');
$('places').onclick = e => { const k = e.target.dataset.k; if (k) goal = { z: stops[k] }; };

/* ---------- Controls ---------- */
const keys = {}; let yaw = 0, pitch = 0, started = false;
camera.position.set(0, 2.4, 24);
addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; goal = null; });
addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
document.querySelectorAll('#pad button').forEach(b => { b.onpointerdown = () => { keys[b.dataset.k] = true; goal = null; }; b.onpointerup = b.onpointerleave = () => keys[b.dataset.k] = false; });

const cv = $('c'); let down = null;
cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, m: 0 }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => {
  if (down) { const dx = e.clientX - down.x, dy = e.clientY - down.y; down.m += Math.abs(dx) + Math.abs(dy); down.x = e.clientX; down.y = e.clientY; yaw -= dx * .004; pitch = Math.max(-.6, Math.min(.6, pitch - dy * .004)); }
  else hover(e);
});
cv.addEventListener('pointerup', e => { if (down && down.m < 6) { const h = pick(e); if (h) h.object.userData.action(); } down = null; });
const ray = new THREE.Raycaster(), pt = new THREE.Vector2();
function pick(e) { pt.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(pt, camera); return ray.intersectObjects(clickables)[0]; }
function hover(e) { const h = started && !modal.hidden === false && pick(e); cv.style.cursor = h ? 'pointer' : 'grab'; $('hint').textContent = h ? 'Click to open: ' + h.object.userData.title : ''; $('hint').classList.toggle('on', !!h); }

$('start').onclick = () => { started = true; $('intro').style.display = 'none'; $('hud').hidden = false; vids.forEach(v => v.play().catch(() => { })); };
addEventListener('keydown', e => { if (e.key === 'Enter' && !started) $('start').click(); });

/* ---------- Loop ---------- */
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

const clock = new THREE.Clock(); let bob = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
  if (started && modal.hidden) {
    const sp = (keys.shift ? 26 : 13) * dt;
    const f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0), r = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
    camera.position.x += (-Math.sin(yaw) * f + Math.cos(yaw) * r) * sp;
    camera.position.z += (-Math.cos(yaw) * f - Math.sin(yaw) * r) * sp;
    if (goal) { camera.position.z += (goal.z - camera.position.z) * Math.min(1, dt * 2.5); camera.position.x *= 1 - Math.min(1, dt * 2.5); yaw *= 1 - Math.min(1, dt * 2.5); if (Math.abs(goal.z - camera.position.z) < .3) goal = null; }
    camera.position.x = Math.max(-26, Math.min(26, camera.position.x));
    camera.position.z = Math.max(END_Z + 14, Math.min(40, camera.position.z));
    bob += (f || r || goal) ? dt * 10 : 0;
  }
  camera.position.y = 2.4 + Math.sin(bob) * .08;
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  sun.position.x = camera.position.x * .9; sun.position.y = 55 + Math.sin(t * .3) * 1.5;
  renderer.render(scene, camera);
});
