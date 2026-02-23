export const TEMPLATES = [
  { key: "flor", name: "Flor (rosa polar)" },
  { key: "corazon", name: "Corazón (curva)" },
  { key: "saturno", name: "Saturno (esfera + anillo)" },
  { key: "galaxia", name: "Galaxia (espiral)" },
  { key: "copo", name: "Copo (simetría)" },
  { key: "texto_marca", name: "Texto (marca)" }
];

function randn() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function fillTemplate(key, out, ctx) {
  if (key === "flor") return fillFlower(out);
  if (key === "corazon") return fillHeart(out);
  if (key === "saturno") return fillSaturn(out);
  if (key === "galaxia") return fillGalaxy(out);
  if (key === "copo") return fillSnowflake(out);
  if (key === "texto_marca") return fillBrandText(out, ctx);
  return fillGalaxy(out);
}

export function buildColorRamp(fromPositions, colorRamp) {
  let minY = 1e9, maxY = -1e9;
  const n = fromPositions.length / 3;
  for (let i = 0; i < n; i++) {
    const y = fromPositions[i*3 + 1];
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const span = Math.max(1e-6, maxY - minY);
  for (let i = 0; i < n; i++) {
    const y = fromPositions[i*3 + 1];
    const t = (y - minY) / span;
    colorRamp[i*3 + 0] = 0.55 + 0.35 * t;
    colorRamp[i*3 + 1] = 0.60 + 0.25 * (1 - Math.abs(t - 0.5) * 2);
    colorRamp[i*3 + 2] = 0.70 + 0.25 * (1 - t);
  }
}

function fillFlower(out) {
  const N = out.length / 3;
  const k = 5, scale = 1.15;
  for (let i = 0; i < N; i++) {
    const t = Math.random() * Math.PI * 2;
    const r = Math.sin(k * t);
    const rr = (0.25 + 0.85 * Math.abs(r)) * (0.85 + 0.25 * Math.random());
    out[i*3+0] = scale * rr * Math.cos(t);
    out[i*3+1] = scale * rr * Math.sin(t);
    out[i*3+2] = 0.10 * randn();
  }
}

function fillHeart(out) {
  const N = out.length / 3;
  const s = 0.08;
  for (let i = 0; i < N; i++) {
    const t = Math.random() * Math.PI * 2;
    const x2 = 16 * Math.pow(Math.sin(t), 3);
    const y2 = 13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t);
    const jitter = 0.35 * (Math.random() ** 0.6);
    const ang = Math.random() * Math.PI * 2;
    out[i*3+0] = s * x2 + jitter * Math.cos(ang) * 0.25;
    out[i*3+1] = s * y2 + jitter * Math.sin(ang) * 0.25;
    out[i*3+2] = 0.22 * randn() * (0.6 + 0.4 * Math.random());
  }
}

function fillSaturn(out) {
  const N = out.length / 3;
  const sphereN = Math.floor(N * 0.42);
  const ringN = N - sphereN;

  for (let i = 0; i < sphereN; i++) {
    const u = Math.random(), v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    const r = 0.70 * Math.cbrt(Math.random());
    out[i*3+0] = r * Math.sin(phi) * Math.cos(theta);
    out[i*3+1] = r * Math.cos(phi);
    out[i*3+2] = r * Math.sin(phi) * Math.sin(theta);
  }

  const tilt = 0.35;
  for (let j = 0; j < ringN; j++) {
    const i = sphereN + j;
    const ang = Math.random() * Math.PI * 2;
    const r = 1.05 + 0.95 * Math.sqrt(Math.random());
    const th = (Math.random() - 0.5) * 0.10;

    let x = r * Math.cos(ang);
    let z = r * Math.sin(ang);
    let y = th;

    const y2 = y * Math.cos(tilt) - z * Math.sin(tilt);
    const z2 = y * Math.sin(tilt) + z * Math.cos(tilt);

    out[i*3+0] = x; out[i*3+1] = y2; out[i*3+2] = z2;
  }
}

function fillGalaxy(out) {
  const N = out.length / 3;
  const arms = 4, twist = 4.8;
  for (let i = 0; i < N; i++) {
    const u = Math.random();
    const r = 0.15 + 2.15 * Math.sqrt(u);
    const arm = Math.floor(Math.random() * arms);
    const baseAng = (arm / arms) * Math.PI * 2;
    const ang = baseAng + twist * r + (Math.random() - 0.5) * 0.35;
    out[i*3+0] = r * Math.cos(ang) + 0.08 * randn();
    out[i*3+1] = 0.22 * randn() * (1.2 - 0.35 * r);
    out[i*3+2] = r * Math.sin(ang) + 0.08 * randn();
  }
}

function fillSnowflake(out) {
  const N = out.length / 3;
  const branches = 6;
  for (let i = 0; i < N; i++) {
    const b = Math.floor(Math.random() * branches);
    const baseAng = (b / branches) * Math.PI * 2;
    const t = Math.random() ** 0.7;
    const r = 0.15 + 2.0 * t;
    const side = (Math.random() < 0.5 ? -1 : 1);
    const twig = (Math.random() ** 1.2) * 0.45 * (1.0 - 0.35 * t);

    const ang = baseAng + (Math.random() - 0.5) * 0.05;
    const xMain = r * Math.cos(ang);
    const zMain = r * Math.sin(ang);

    const perpAng = ang + side * (Math.PI / 2);
    out[i*3+0] = xMain + twig * Math.cos(perpAng);
    out[i*3+1] = 0.16 * randn() * (0.9 - 0.25 * t);
    out[i*3+2] = zMain + twig * Math.sin(perpAng);
  }
}

function fillBrandText(out, ctx) {
  const text = (ctx?.brandText ?? "REDSPOT").trim();
  return fillText(out, text, { width: 760, height: 260, font: "bold 140px Arial", sampleStep: 2, spreadZ: 0.28 });
}

function fillText(out, text, opts) {
  const N = out.length / 3;
  const w = opts.width ?? 640;
  const h = opts.height ?? 256;
  const font = opts.font ?? "bold 120px Arial";
  const step = Math.max(1, opts.sampleStep ?? 2);
  const spreadZ = opts.spreadZ ?? 0.25;

  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const c = canvas.getContext("2d", { willReadFrequently: true });

  c.fillStyle = "black"; c.fillRect(0,0,w,h);
  c.font = font; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillStyle = "white"; c.fillText(text, w/2, h/2);

  const img = c.getImageData(0,0,w,h).data;
  const pts = [];
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const idx = (y*w + x) * 4;
      if (img[idx + 3] > 10) pts.push([x, y]);
    }
  }
  if (pts.length < 50) return fillGalaxy(out);

  const sx = 2.3 / w;
  const sy = 0.9 / h;

  for (let i = 0; i < N; i++) {
    const p = pts[(Math.random() * pts.length) | 0];
    out[i*3+0] = (p[0] - w/2) * sx;
    out[i*3+1] = -(p[1] - h/2) * sy;
    out[i*3+2] = spreadZ * randn() * (0.65 + 0.35 * Math.random());
  }
}
