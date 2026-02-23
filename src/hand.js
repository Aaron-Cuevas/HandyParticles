import { HandLandmarker, FilesetResolver } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32";

function clamp01(x){ return Math.max(0, Math.min(1, x)); }
function lerp(a,b,t){ return a + (b-a)*t; }

function dist(a,b){
  const dx = a.x - b.x, dy = a.y - b.y, dz = (a.z ?? 0) - (b.z ?? 0);
  return Math.sqrt(dx*dx + dy*dy + dz*dz);
}

function computeMetrics(lm) {
  let cx = 0, cy = 0, cz = 0;
  for (let i = 0; i < lm.length; i++) {
    cx += lm[i].x; cy += lm[i].y; cz += (lm[i].z ?? 0);
  }
  cx /= lm.length; cy /= lm.length; cz /= lm.length;

  const handSize = Math.max(1e-6, dist(lm[0], lm[9]));

  const pinchRaw = dist(lm[4], lm[8]) / handSize;
  const pinch = clamp01((pinchRaw - 0.10) / (0.55 - 0.10));

  const palm = lm[9];
  const tips = [8,12,16,20];
  let openAcc = 0;
  for (const k of tips) openAcc += dist(lm[k], palm) / handSize;
  const opennessRaw = openAcc / tips.length;
  const openness = clamp01((opennessRaw - 0.75) / (1.65 - 0.75));

  const fist = openness < 0.16 && pinch < 0.22;
  return { cx, cy, cz, pinch, openness, fist, lm };
}

export async function initHandTracking(videoEl, overlayCanvas, setStatus) {
  setStatus("Cargando modelo de mano…", "warn");

  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32/wasm"
  );

  const handLandmarker = await HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: "/assets/hand_landmarker.task",
delegate: "CPU"
    },
    runningMode: "VIDEO",
    numHands: 1
  });

  const octx = overlayCanvas.getContext("2d");
  let lastDetectT = 0;

  const control = {
    hasHand: false,
    pinch: 0.55,
    openness: 0.45,
    handX: 0.5,
    handY: 0.5,
    handZ: 0.0,
    swipeV: 0.0
  };

  let lastCenterX = 0.5;
  let lastCenterT = performance.now();

  function drawLandmarks(lm) {
    octx.clearRect(0,0,overlayCanvas.width, overlayCanvas.height);
    octx.fillStyle = "rgba(180,255,220,.95)";
    for (let i = 0; i < lm.length; i++) {
      const x = lm[i].x * overlayCanvas.width;
      const y = lm[i].y * overlayCanvas.height;
      octx.beginPath();
      octx.arc(x,y,3,0,Math.PI*2);
      octx.fill();
    }
  }

  function update(now) {
    if (videoEl.readyState < 2) return { ...control, fist:false };

    if (now - lastDetectT < 33) return { ...control, fist:false };
    lastDetectT = now;

    const res = handLandmarker.detectForVideo(videoEl, now);

    if (res?.landmarks?.length) {
      const m = computeMetrics(res.landmarks[0]);

      const cx = 1.0 - m.cx; // espejo

      control.hasHand = true;
      control.pinch = lerp(control.pinch, m.pinch, 0.22);
      control.openness = lerp(control.openness, m.openness, 0.18);
      control.handX = lerp(control.handX, cx, 0.22);
      control.handY = lerp(control.handY, m.cy, 0.22);
      control.handZ = lerp(control.handZ, m.cz, 0.22);

      const dt = Math.max(1e-3, (now - lastCenterT) / 1000);
      const vx = (cx - lastCenterX) / dt;
      lastCenterX = cx;
      lastCenterT = now;
      control.swipeV = lerp(control.swipeV, vx, 0.30);

      if (overlayCanvas.style.opacity !== "0.0") drawLandmarks(m.lm);

      return { ...control, fist: m.fist };
    } else {
      control.hasHand = false;
      control.swipeV *= 0.92;
      return { ...control, fist:false };
    }
  }

  setStatus("Modelo listo. Cámara requerida.", "warn");
  return { update };
}
