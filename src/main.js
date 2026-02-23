import * as THREE from "three";
import { CONFIG, BRAND_PRESETS, cycleBrand } from "./config.js";
import { TEMPLATES, fillTemplate, buildColorRamp } from "./templates.js";
import { EFFECTS, triggerEffect, stepEffects, burstActive } from "./effects.js";
import { initHandTracking } from "./hand.js";

function lerp(a,b,t){ return a + (b-a)*t; }

const hud = {
  tpl: document.getElementById("tpl"),
  fx: document.getElementById("fx"),
  brand: document.getElementById("brand"),
  scale: document.getElementById("scale"),
  col: document.getElementById("col"),
  hand: document.getElementById("hand"),
  status: document.getElementById("status")
};

const video = document.getElementById("video");
const overlayCanvas = document.getElementById("overlayCanvas");

function setStatus(msg, cls){
  hud.status.textContent = msg;
  hud.status.className = cls === "ok" ? "ok" : "warn";
}

async function initCamera(){
  setStatus("Activando cámara…", "warn");
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
    audio: false
  });
  video.srcObject = stream;
  await video.play();
  overlayCanvas.width = video.videoWidth || 640;
  overlayCanvas.height = video.videoHeight || 480;
}

function toggleVideo(){
  const on = (video.style.opacity === "0.85");
  video.style.opacity = on ? "0.0" : "0.85";
  overlayCanvas.style.opacity = on ? "0.0" : "0.85";
}

// -------- Escena Three.js --------
const renderer = new THREE.WebGLRenderer({ antialias:true, alpha:false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x05060a, 0.22);

const camera = new THREE.PerspectiveCamera(55, innerWidth/innerHeight, 0.01, 100);
camera.position.set(0,0,CONFIG.CAMERA_Z);

const light = new THREE.PointLight(0xffffff, 0.9, 50);
light.position.set(2.5, 3.0, 5.0);
scene.add(light);

scene.add(new THREE.Mesh(
  new THREE.SphereGeometry(40, 24, 18),
  new THREE.MeshBasicMaterial({ color:0x05060a, side:THREE.BackSide })
));

// -------- Partículas --------
const count = CONFIG.PARTICLE_COUNT;
const positions = new Float32Array(count*3);
const base = new Float32Array(count*3);
const baseTarget = new Float32Array(count*3);
const velocity = new Float32Array(count*3);
const colorRamp = new Float32Array(count*3);
const seed = new Float32Array(count);
for (let i=0;i<count;i++) seed[i] = Math.random();

const geometry = new THREE.BufferGeometry();
geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
geometry.setAttribute("color", new THREE.BufferAttribute(colorRamp, 3));

const material = new THREE.PointsMaterial({
  size: CONFIG.POINT_SIZE,
  vertexColors: true,
  transparent: true,
  opacity: 0.92,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});

scene.add(new THREE.Points(geometry, material));

const state = {
  count, positions, base, baseTarget, velocity, seed,
  tplIndex: CONFIG.TEMPLATE_INDEX,
  effectKey: CONFIG.EFFECT_KEY,
  brandKey: CONFIG.BRAND_KEY,
  expansion: CONFIG.ANIMATION_SCALE,
  hue: 0.55,
  burstT: 0.0
};

function brand(){ return BRAND_PRESETS[state.brandKey] ?? BRAND_PRESETS.neutral; }
function tpl(){ return TEMPLATES[state.tplIndex % TEMPLATES.length]; }
function fxName(){
  const fx = EFFECTS.find(e => e.key === state.effectKey);
  return fx ? fx.name : state.effectKey;
}

function applyTemplate(){
  const b = brand();
  fillTemplate(tpl().key, baseTarget, { brandText: b.text });
  buildColorRamp(baseTarget, colorRamp);
  geometry.attributes.color.needsUpdate = true;
  hud.tpl.textContent = tpl().name;

  for (let i=0;i<count*3;i++){
    if (!isFinite(base[i])) base[i] = baseTarget[i];
    velocity[i] *= 0.2;
  }
}

function nextTemplate(dir){
  state.tplIndex = (state.tplIndex + dir + TEMPLATES.length) % TEMPLATES.length;
  applyTemplate();
}

function cycleBrandPreset(){
  state.brandKey = cycleBrand(state.brandKey);
  applyTemplate();
}

applyTemplate();

let hand = null;
let swipeCooldown = 0;
const attractor = new THREE.Vector3(0,0,0);

addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") nextTemplate(+1);
  if (e.key === "ArrowLeft") nextTemplate(-1);
  if (e.key === " ") triggerEffect(state);
  if (e.key.toLowerCase() === "v") toggleVideo();
  if (e.key.toLowerCase() === "b") cycleBrandPreset();

  if (e.key === "+") state.expansion = Math.min(3.5, state.expansion + 0.08);
  if (e.key === "-") state.expansion = Math.max(0.25, state.expansion - 0.08);

  if (e.key === "[") material.size = Math.max(0.008, material.size - 0.004);
  if (e.key === "]") material.size = Math.min(0.12, material.size + 0.004);
});

addEventListener("resize", () => {
  camera.aspect = innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

let tPrev = performance.now();
function animate(){
  requestAnimationFrame(animate);
  const now = performance.now();
  const dt = Math.min(0.033, (now - tPrev)/1000);
  tPrev = now;

  if (swipeCooldown > 0) swipeCooldown -= dt;

  const ctrlBase = { hasHand:false, pinch:0.55, openness:0.45, handX:0.5, handY:0.5, swipeV:0.0, fist:false };
  const ctrl = hand ? hand.update(now) : ctrlBase;

  hud.hand.textContent = ctrl.hasHand ? "detectada" : "—";

  if (ctrl.hasHand && swipeCooldown <= 0) {
    if (ctrl.swipeV > 1.15) { swipeCooldown = 0.9; nextTemplate(-1); }
    if (ctrl.swipeV < -1.15) { swipeCooldown = 0.9; nextTemplate(+1); }
  }
  if (ctrl.hasHand && ctrl.fist) triggerEffect(state);

  const pinch = ctrl.hasHand ? ctrl.pinch : 0.55;
  const openness = ctrl.hasHand ? ctrl.openness : 0.45;

  const expTarget = 0.75 + 2.15 * pinch;
  state.expansion = lerp(state.expansion, expTarget, 0.06);

  const b = brand();
  const hueTarget =
    (b.hueOffset + 0.22 * (ctrl.handX - 0.5) + 0.28 * openness + 0.02 * (now/1000)) % 1.0;
  state.hue = state.hue * 0.94 + hueTarget * 0.06;
  material.color.setHSL(state.hue, 0.62, 0.60);

  attractor.set((ctrl.handX - 0.5)*3.0, -(ctrl.handY - 0.5)*2.2, 0.8);

  stepEffects(state, dt);
  const hasBurst = burstActive(state);
  const gravity = -2.2;

  for (let i=0;i<count*3;i++) base[i] = lerp(base[i], baseTarget[i], 0.045);

  for (let i=0;i<count;i++){
    const bi = i*3;

    let tx = base[bi+0] * state.expansion;
    let ty = base[bi+1] * state.expansion;
    let tz = base[bi+2] * state.expansion;

    const w = now*0.001 + seed[i]*6.283;
    const breathe = 1.0 + 0.05 * Math.sin(w);
    tx *= breathe; ty *= breathe; tz *= breathe;

    const dx = tx - attractor.x;
    const dy = ty - attractor.y;
    const dz = tz - attractor.z;
    const d = Math.sqrt(dx*dx + dy*dy + dz*dz) + 1e-4;

    const repel = 0.28 + 0.65 * pinch;
    const pull  = 0.16 + 0.45 * (1 - pinch);
    const f = (repel - pull) / d;

    tx += (dx/d) * f;
    ty += (dy/d) * f;
    tz += (dz/d) * f;

    velocity[bi+0] = velocity[bi+0]*0.84 + (tx - positions[bi+0])*0.18;
    velocity[bi+1] = velocity[bi+1]*0.84 + (ty - positions[bi+1])*0.18;
    velocity[bi+2] = velocity[bi+2]*0.84 + (tz - positions[bi+2])*0.18;

    positions[bi+0] += velocity[bi+0]*dt*60;
    positions[bi+1] += velocity[bi+1]*dt*60;
    positions[bi+2] += velocity[bi+2]*dt*60;

    if (hasBurst) {
      velocity[bi+1] += gravity * dt;
      positions[bi+0] += velocity[bi+0]*dt*0.7;
      positions[bi+1] += velocity[bi+1]*dt*0.7;
      positions[bi+2] += velocity[bi+2]*dt*0.7;
    }
  }

  geometry.attributes.position.needsUpdate = true;

  hud.fx.textContent = fxName();
  hud.brand.textContent = b.label;
  hud.scale.textContent = state.expansion.toFixed(2);
  hud.col.textContent = state.hue.toFixed(2);

  camera.position.x = 0.25 * Math.sin(now*0.00035);
  camera.position.y = 0.18 * Math.cos(now*0.00028);
  camera.lookAt(0,0,0);

  renderer.render(scene, camera);
}

(async () => {
  // Render siempre activo
  animate();

  // Etapa 1: cámara
  try {
    setStatus("Cámara: solicitando permiso…", "warn");
    await initCamera();
    setStatus("Cámara: OK. Cargando modelo…", "warn");
  } catch (err) {
    console.error(err);
    const name = err?.name ?? "Error";
    const msg  = err?.message ?? String(err);
    setStatus(`Cámara falló: ${name} | ${msg}`, "warn");
    return; // sin cámara no hay mano
  }

  // Etapa 2: modelo
  try {
    hand = await initHandTracking(video, overlayCanvas, setStatus);
    setStatus("En ejecución.", "ok");
  } catch (err) {
    console.error(err);
    const name = err?.name ?? "Error";
    const msg  = err?.message ?? String(err);
    setStatus(`Modelo falló: ${name} | ${msg}`, "warn");
  }
})();