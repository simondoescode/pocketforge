// Just enough of the zip format for backups: files go in as they are (pictures are already small), and come out of any ordinary zip.
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
function crc32(u8) { let c = -1; for (let i = 0; i < u8.length; i++) c = TABLE[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }

/** files: [[name, Blob]]. Gives back a zip as a Blob. */
export async function zip(files) {
  const body = [], index = [], d = new Date();
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  let at = 0, size = 0;
  for (const [name, blob] of files) {
    const n = new TextEncoder().encode(name), crc = crc32(new Uint8Array(await blob.arrayBuffer()));
    const head = (sig, extra) => {
      const v = new DataView(new ArrayBuffer(extra ? 46 : 30)); let o = 0;
      const u16 = x => { v.setUint16(o, x, true); o += 2; }, u32 = x => { v.setUint32(o, x, true); o += 4; };
      u32(sig); if (extra) u16(20); u16(20); u16(0x800); u16(0); u16(time); u16(date); u32(crc); u32(blob.size); u32(blob.size); u16(n.length); u16(0);
      if (extra) { u16(0); u16(0); u16(0); u32(0); u32(at); }
      return v.buffer;
    };
    body.push(head(0x04034b50), n, blob); index.push(head(0x02014b50, true), n);
    at += 30 + n.length + blob.size; size += 46 + n.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, at, true);
  return new Blob([...body, ...index, end.buffer], { type: 'application/zip' });
}

/** Gives back a Map of name to a function that reads that file as a Blob. Throws if this isn't a zip. */
export async function unzip(file) {
  const read = async (a, b) => new DataView(await file.slice(a, b).arrayBuffer());
  const start = Math.max(0, file.size - 65557), tail = await read(start, file.size);
  let e = tail.byteLength - 22; while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('not a zip');
  const count = tail.getUint16(e + 10, true), from = tail.getUint32(e + 16, true), dir = await read(from, from + tail.getUint32(e + 12, true)), out = new Map();
  for (let i = 0, o = 0; i < count; i++) {
    if (dir.getUint32(o, true) !== 0x02014b50) throw new Error('damaged zip');
    const how = dir.getUint16(o + 10, true), size = dir.getUint32(o + 20, true), n = dir.getUint16(o + 28, true), at = dir.getUint32(o + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(dir.buffer, o + 46, n));
    out.set(name, async () => {
      const h = await read(at, at + 30), a = at + 30 + h.getUint16(26, true) + h.getUint16(28, true), part = file.slice(a, a + size);
      return how === 8 ? new Response(part.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob() : part;
    });
    o += 46 + n + dir.getUint16(o + 30, true) + dir.getUint16(o + 32, true);
  }
  return out;
}
