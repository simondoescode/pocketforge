// Course-building worker: keeps the page smooth while a new postcode is laid out.
import { buildCourse, BuildIn } from './build';

const ctx = self as unknown as { onmessage: ((e: MessageEvent<BuildIn>) => void) | null; postMessage(m: unknown, t?: Transferable[]): void };

ctx.onmessage = e => {
  try {
    const out = buildCourse(e.data, msg => ctx.postMessage({ progress: msg }));
    const art = (out.art as OffscreenCanvas).transferToImageBitmap();
    ctx.postMessage({ out: { ...out, art } }, [out.cls.buffer, out.hb.buffer, out.bid.buffer, out.bh.buffer, out.bk.buffer, out.ground.g.buffer, out.ground.t.buffer, art] as Transferable[]);
  } catch (err) {
    ctx.postMessage({ error: (err as Error).message || String(err) });
  }
};
