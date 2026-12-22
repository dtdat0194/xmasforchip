const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm";
const MODEL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];

/** Map a normalized video landmark through the same object-fit:cover crop the preview uses. */
export function coverProject(nx, ny, videoW, videoH, boxW, boxH, mirror = true) {
  const vw = Math.max(1, videoW || 1);
  const vh = Math.max(1, videoH || 1);
  const bw = Math.max(1, boxW || 1);
  const bh = Math.max(1, boxH || 1);
  const scale = Math.max(bw / vw, bh / vh);
  const dw = vw * scale;
  const dh = vh * scale;
  const ox = (bw - dw) / 2;
  const oy = (bh - dh) / 2;
  let x = ox + nx * dw;
  const y = oy + ny * dh;
  if (mirror) x = bw - x;
  return { x, y, scale, ox, oy, dw, dh };
}

/** Convert a MediaPipe landmark into selfie-mirrored preview-normalized space. */
export function toPreviewNorm(nx, ny, videoW, videoH, boxW, boxH) {
  const p = coverProject(nx, ny, videoW, videoH, boxW, boxH, true);
  return { x: p.x / Math.max(1, boxW), y: p.y / Math.max(1, boxH) };
}

export function createHands({ video, overlay, statusEl, wrap }) {
  let landmarker = null;
  let stream = null;
  let running = false;
  let lastSend = 0;
  let busy = false;
  let hands = [];
  let aspect = 16 / 9;
  const small = document.createElement("canvas");
  const sctx = small.getContext("2d", { willReadFrequently: true });

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text || "";
  }

  async function loadModel() {
    if (landmarker) return landmarker;
    const vision = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/+esm");
    const files = await vision.FilesetResolver.forVisionTasks(WASM);
    const opts = {
      baseOptions: { modelAssetPath: MODEL, delegate: "GPU" },
      runningMode: "VIDEO",
      numHands: 2,
      minHandDetectionConfidence: 0.6,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    };
    try {
      landmarker = await vision.HandLandmarker.createFromOptions(files, opts);
    } catch (e) {
      opts.baseOptions.delegate = "CPU";
      landmarker = await vision.HandLandmarker.createFromOptions(files, opts);
    }
    return landmarker;
  }

  async function start() {
    wrap.hidden = false;
    setStatus("requesting camera");
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      video.srcObject = stream;
      await video.play();
      aspect = (video.videoWidth || 1280) / (video.videoHeight || 720);
      running = true;
      setStatus("loading");
      await loadModel();
      setStatus("");
      return true;
    } catch (err) {
      running = false;
      setStatus(err && err.name === "NotAllowedError" ? "camera denied" : "no camera");
      wrap.hidden = false;
      return false;
    }
  }

  function stop() {
    running = false;
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
    video.srcObject = null;
    hands = [];
    wrap.hidden = true;
    setStatus("");
  }

  function previewBox() {
    const boxW = overlay.clientWidth || wrap.clientWidth || 1;
    const boxH = overlay.clientHeight || wrap.clientHeight || 1;
    const videoW = video.videoWidth || 1280;
    const videoH = video.videoHeight || 720;
    return { boxW, boxH, videoW, videoH };
  }

  function pump(now) {
    if (!running || !landmarker || busy || video.readyState < 2 || now - lastSend < 55) return;
    lastSend = now;
    busy = true;
    const w = 480;
    const h = Math.round(w * (video.videoHeight || 720) / (video.videoWidth || 1280));
    if (small.width !== w || small.height !== h) {
      small.width = w;
      small.height = h;
    }
    sctx.drawImage(video, 0, 0, w, h);
    try {
      const result = landmarker.detectForVideo(small, now);
      const lms = result.landmarks || [];
      const { boxW, boxH, videoW, videoH } = previewBox();
      const previewAsp = boxW / Math.max(1, boxH);
      hands = lms
        .map((lm) => {
          const mirrored = lm.map((p) => {
            const n = toPreviewNorm(p.x, p.y, videoW, videoH, boxW, boxH);
            return { x: n.x, y: n.y, z: p.z };
          });
          return { lm: mirrored, raw: lm, g: readHand(mirrored, previewAsp) };
        })
        .filter((hd) => hd.lm[9] && hd.lm[9].x > -0.05 && hd.lm[9].x < 1.05 && hd.lm[9].y > -0.08 && hd.lm[9].y < 1.08);
    } catch (e) {
      hands = [];
    }
    busy = false;
    drawOverlay();
  }

  function drawOverlay() {
    const ctx = overlay.getContext("2d");
    const w = overlay.clientWidth;
    const h = overlay.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (overlay.width !== Math.floor(w * dpr) || overlay.height !== Math.floor(h * dpr)) {
      overlay.width = Math.floor(w * dpr);
      overlay.height = Math.floor(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const U = Math.min(w, h);
    for (const hd of hands) {
      ctx.strokeStyle = "rgba(235,233,221,0.7)";
      ctx.lineWidth = Math.max(1, U * 0.008);
      ctx.lineCap = "round";
      ctx.beginPath();
      for (const [a, b] of BONES) {
        ctx.moveTo(hd.lm[a].x * w, hd.lm[a].y * h);
        ctx.lineTo(hd.lm[b].x * w, hd.lm[b].y * h);
      }
      ctx.stroke();
      ctx.fillStyle = "rgba(235,233,221,0.95)";
      hd.lm.forEach((q, i) => {
        ctx.beginPath();
        ctx.arc(q.x * w, q.y * h, U * (i && i % 4 === 0 ? 0.017 : 0.011), 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  return {
    start,
    stop,
    pump,
    get hands() { return hands; },
    get running() { return running; },
    get aspect() { return aspect; },
  };
}

function dist(a, b, asp) {
  return Math.hypot((a.x - b.x) * asp, a.y - b.y);
}

export function readHand(lm, asp) {
  const wrist = lm[0];
  const mid = lm[9];
  const size = dist(wrist, mid, asp) || 0.08;
  const tips = [8, 12, 16, 20];
  const pips = [6, 10, 14, 18];
  let extended = 0;
  const ext = tips.map((tip, i) => {
    const on = dist(lm[tip], wrist, asp) > dist(lm[pips[i]], wrist, asp) * 1.12;
    if (on) extended++;
    return on;
  });
  const thumbOut = dist(lm[4], lm[17], asp) > dist(lm[3], lm[17], asp) * 1.05;
  const open = extended >= 3 && (thumbOut || extended >= 4);
  const fist = extended === 0;
  const upright = (wrist.y - ((lm[5].y + lm[17].y) / 2)) > size * 0.22;
  const idxUp = (lm[5].y - lm[8].y) > size * 0.35;
  const pointing = ext[0] && !ext[1] && !ext[2] && !ext[3];
  const down = (lm[8].y > wrist.y && lm[12].y > wrist.y && lm[8].y > lm[5].y) || (mid.y < 0.34 && lm[8].y > lm[5].y && lm[12].y > lm[9].y);
  const pinch = dist(lm[4], lm[12], asp) / size;
  const pinchR = dist(lm[4], lm[16], asp) / size;
  const pinchI = dist(lm[4], lm[8], asp) / size;
  const mw = dist(lm[12], wrist, asp) / size;
  const phi = Math.atan2(lm[5].z - lm[17].z, (lm[5].x - lm[17].x) * asp);
  const rub = dist(lm[4], lm[8], asp) / size;
  return {
    size,
    sizeA: size,
    asp,
    x: mid.x,
    y: mid.y,
    open,
    fist,
    upright,
    idxUp,
    pointing,
    down,
    thumbOut,
    pinch,
    pinchR,
    pinchI,
    mw,
    phi,
    rub,
    n: extended,
    fo: extended,
    ext,
  };
}
