// Where the player's head is. The scene is drawn from here, whether it comes from the camera or a finger.
//
// Units are the scene's own: the player starts at (0, 0, 35), straight in front of the glass. Distances are measured
// against that starting pose, so the size of the screen, the camera's place and the size of the player's face cancel out.
export const FAR = 35;
const GAIN = 1.3;          // a little more than real, so nobody has to lean out of the camera's sight
const LENS = 0.95;         // the camera's focal length over the long side of its picture, about right for selfie cameras
const AHEAD = 0.05;        // seconds of guessing ahead, to hide the camera's delay
const NOSE = 0.72;         // how far the nose stands out from between the eyes, in eye-gaps
const LOST = 1200;         // ms without a face before the view eases back to the middle

// One Euro filter: steady when still, quick when moving.
class Smooth {
  constructor(slow, quick) { this.slow = slow; this.quick = quick; this.x = null; this.v = 0; }
  add(x, dt) {
    if (this.x === null) { this.x = x; return; }
    const a = f => 1 / (1 + 1 / (2 * Math.PI * f * dt));
    this.v += (((x - this.x) / dt) - this.v) * a(1);
    this.x += (x - this.x) * a(this.slow + this.quick * Math.abs(this.v));
  }
  clear() { this.x = null; this.v = 0; }
}

const sx = new Smooth(1.2, 0.35), sy = new Smooth(1.2, 0.35), sz = new Smooth(0.7, 0.06);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const eye = { x: 0, y: 0, z: FAR };                 // smoothed for drawing
export const head = { mode: 'none', seen: false, lost: 0, zero: null, raw: null, turn: 0, press: false, reads: 0, ms: 0, reach: null, problem: '' };
const want = { x: 0, y: 0, z: FAR };

let worker, ready, video, stream, busy = 0, prev = 0, run = 0;

function tracker() {
  return ready ||= new Promise((ok, no) => {
    worker = new Worker('./tracker.js', { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (data.ready) return ok();
      if (data.failed) { busy = 0; head.problem = data.failed; return no(new Error(data.failed)); }
      busy = 0; read(data);
    };
    worker.onerror = e => no(new Error(e.message || 'The tracker could not start'));
    worker.postMessage({ start: true });
  }).catch(e => { worker?.terminate(); worker = ready = null; throw e; });
}

// From the eyes' place in the picture to a direction and a distance.
function read({ eyes, t, ms }) {
  if (head.mode !== 'camera') return;
  head.reads++; head.ms += (ms - head.ms) * 0.1;
  const dt = clamp((t - prev) / 1000, 0.01, 0.2); prev = t;
  if (!eyes || eyes.gap < 6) { if (head.seen) { head.seen = false; head.lost = performance.now(); } return; }
  // A turned head brings the eyes closer together in the picture, which isn't the same as being further away.
  const side = Math.min(1.2, Math.abs(eyes.turn)) / NOSE;
  const f = LENS * Math.max(eyes.w, eyes.h), z = f / (eyes.gap * Math.hypot(1, side));          // distance in eye-gaps
  const x = -(eyes.x - eyes.w / 2) / f * z, y = -(eyes.y - eyes.h / 2) / f * z;
  head.raw = { x, y, z };
  if (!head.seen && head.lost && performance.now() - head.lost > 600) [sx, sy, sz].forEach(s => s.clear());
  head.seen = true;
  head.turn += (eyes.turn - head.turn) * 0.5;
  sx.add(x, dt); sy.add(y, dt); sz.add(z, dt);
}

export function centre() {
  if (sx.x === null) return;
  head.zero = { x: sx.x, y: sy.x, z: sz.x, turn: head.turn };
}
// Where the head is before any smoothing. A quick little nod gets ironed flat by the smoothing on a slow device.
export function quick() {
  const o = head.zero, r = head.raw;
  return head.mode === 'camera' && o && r ? { x: (r.x - o.x) / o.z * FAR * GAIN, y: (r.y - o.y) / o.z * FAR * GAIN } : eye;
}
// Somebody else is about to play, so forget the last face.
export function fresh() { [sx, sy, sz].forEach(s => s.clear()); head.zero = null; }
// Not looking: out of the camera's sight, or turned well to the side. Playing by finger, a button does it.
export const away = () => head.mode === 'camera' ? !head.seen && performance.now() - head.lost > 200 || head.seen && !!head.zero && Math.abs(head.turn - head.zero.turn) > 0.32 : head.press;
export const newReach = () => { head.reach = { l: 0, r: 0, u: 0, d: 0, near: FAR, far: FAR }; };

function grab() {
  if (!stream || !video) return;
  const now = performance.now();
  if (busy && now - busy < 3000 || video.readyState < 2) return;
  busy = now;
  const k = Math.min(1, 320 / Math.max(video.videoWidth, video.videoHeight));
  createImageBitmap(video, { resizeWidth: Math.round(video.videoWidth * k), resizeHeight: Math.round(video.videoHeight * k) })
    .then(pic => worker ? worker.postMessage({ pic, t: now }, [pic]) : pic.close()).catch(() => { busy = 0; });
}

export async function useCamera() {
  const mine = ++run;
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('No camera here');
  const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } });
  const drop = () => s.getTracks().forEach(t => t.stop());
  if (mine !== run) { drop(); return false; }
  stream?.getTracks().forEach(t => t.stop());
  stream = s;
  try { await tracker(); } catch (e) { drop(); if (stream === s) stream = null; throw e; }
  if (mine !== run) { drop(); return false; }
  video ||= Object.assign(document.createElement('video'), { muted: true, playsInline: true });
  video.setAttribute('playsinline', '');
  video.srcObject = s;
  await video.play().catch(() => {});
  [sx, sy, sz].forEach(q => q.clear());
  Object.assign(head, { mode: 'camera', seen: false, lost: performance.now(), raw: null });
  busy = 0;
  const step = () => {
    if (stream !== s) return;
    grab();
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(step); else setTimeout(step, 33);
  };
  step();
  s.getVideoTracks()[0].addEventListener('ended', () => { if (stream === s) { stream = null; head.seen = false; head.lost = performance.now(); } });
  return true;
}

export function stopCamera() {
  run++;
  stream?.getTracks().forEach(t => t.stop());
  stream = null;
  if (video) video.srcObject = null;
  head.seen = false;
}
// A square of the picture around the face, the way a mirror shows it. Only ever taken if the player switched photos on.
export function snapshot() {
  if (!stream || !video?.videoWidth) return null;
  const w = video.videoWidth, h = video.videoHeight, k = Math.max(w, h), r = head.raw, f = LENS * k;
  const gap = r ? f / r.z : k * 0.15, cx = r ? w / 2 - r.x * gap : w / 2, cy = (r ? h / 2 - r.y * gap : h / 2) + gap * 0.4;
  const s = Math.min(w, h, gap * 4), c = Object.assign(document.createElement('canvas'), { width: 300, height: 300 }), g = c.getContext('2d');
  g.translate(300, 0); g.scale(-1, 1);
  g.drawImage(video, clamp(cx - s / 2, 0, w - s), clamp(cy - s / 2, 0, h - s), s, s, 0, 0, 300, 300);
  return c;
}
export const cameraOn = () => !!stream;

export function useFinger() { stopCamera(); head.mode = 'finger'; middle(); }
export function middle() { Object.assign(want, { x: 0, y: 0, z: FAR }); }
export function push(dx, dy) { want.x = clamp(want.x + dx, -9, 9); want.y = clamp(want.y + dy, -9, 9); }
export function pull(z) { want.z = clamp(z, 20, 60); }

// Called every frame. On the opening screen nobody steers, so the view sways by itself.
export function look(dt, t) {
  if (head.mode === 'none') { want.x = Math.sin(t * 0.6) * 2.4; want.y = Math.sin(t * 0.43 + 1) * 1.1; want.z = FAR; }
  else if (head.mode === 'camera') {
    const o = head.zero;
    if (head.seen && o && sx.x !== null) {
      want.x = clamp((sx.x + sx.v * AHEAD - o.x) / o.z * FAR * GAIN, -13, 13);
      want.y = clamp((sy.x + sy.v * AHEAD - o.y) / o.z * FAR * GAIN, -13, 13);
      want.z = clamp(sz.x / o.z * FAR, 15, 75);
    } else if (!head.seen && performance.now() - head.lost > LOST) {
      const k = 1 - Math.exp(-dt * 1.5);
      want.x -= want.x * k; want.y -= want.y * k; want.z += (FAR - want.z) * k;
    }
  }
  const k = 1 - Math.exp(-dt * (head.mode === 'none' ? 3 : 24));
  eye.x += (want.x - eye.x) * k; eye.y += (want.y - eye.y) * k; eye.z += (want.z - eye.z) * k;
  const r = head.reach;
  if (r && head.seen) {
    r.l = Math.max(r.l, -want.x); r.r = Math.max(r.r, want.x); r.d = Math.max(r.d, -want.y); r.u = Math.max(r.u, want.y);
    r.near = Math.min(r.near, want.z); r.far = Math.max(r.far, want.z);
  }
}
// Real degrees, for the readout: the picture's gain taken back off.
export const degrees = v => Math.round(Math.atan(v / GAIN / FAR) * 180 / Math.PI);
