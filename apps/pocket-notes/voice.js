// Records a voice note. A recording is kept like a picture, under an id that says how long it is: au42-… is 42 seconds.
export const SOUNDS = { 'audio/webm': 'webm', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg' };
export const soundLength = id => { const m = /^au(\d+)-/.exec(id); return m ? +m[1] : null; };
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const PART = 5000;

/** `part(blob, seconds)` gets each few seconds as they come, so little is lost if the app is closed. `cut()` is called if the microphone is taken away. */
export async function record({ part, cut }) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported(t)), chunks = [];
  let rec, ctx, ear;
  try { rec = new MediaRecorder(stream, { ...(type && { mimeType: type }), audioBitsPerSecond: 32000 }); } catch (e) { stream.getTracks().forEach(t => t.stop()); throw e; }
  let ran = 0, since = 0;
  const secs = () => (ran + (since ? performance.now() - since : 0)) / 1000, kind = () => (rec.mimeType || type || 'audio/webm').split(';')[0];
  rec.ondataavailable = e => { if (e.data.size) { chunks.push(e.data); part?.(e.data, secs(), kind()); } };
  try { ctx = new AudioContext(); ear = ctx.createAnalyser(); ear.fftSize = 512; ctx.createMediaStreamSource(stream).connect(ear); } catch {}
  const buf = new Uint8Array(512);
  const me = {
    secs, get paused() { return rec.state === 'paused'; },
    /** How loud it is now, 0 to 1. */
    level() { if (!ear || rec.state !== 'recording') return 0; ear.getByteTimeDomainData(buf); let s = 0; for (const v of buf) s += (v - 128) ** 2; return Math.min(1, Math.sqrt(s / buf.length) / 40); },
    pause() { if (rec.state === 'recording') { rec.pause(); ran += performance.now() - since; since = 0; } },
    resume() { if (rec.state === 'paused') { rec.resume(); since = performance.now(); } },
    async stop() {
      if (since) { ran += performance.now() - since; since = 0; }
      if (rec.state !== 'inactive') await new Promise(r => { rec.onstop = r; rec.stop(); });
      stream.getTracks().forEach(t => t.stop()); ctx?.close().catch(() => {});
      return { blob: new Blob(chunks, { type: kind() }), secs: ran / 1000 };
    }
  };
  const track = stream.getAudioTracks()[0]; track.onended = () => cut('ended'); track.onmute = () => cut('muted');
  rec.start(PART); since = performance.now(); return me;
}
