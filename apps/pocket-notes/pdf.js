// Pictures as the pages of a PDF. JPEGs go in as they are.
export async function pdf(blobs) {
  const parts = [], at = []; let size = 0;
  const add = x => { parts.push(x); size += typeof x === 'string' ? x.length : x.size; }, obj = (n, head, blob) => { at[n] = size; add(`${n} 0 obj\n${head}\n`); if (blob) { add('stream\n'); add(blob); add('\nendstream\n'); } add('endobj\n'); };
  add('%PDF-1.4\n%\u007f\u007f\n');
  for (let i = 0; i < blobs.length; i++) {
    const img = await createImageBitmap(blobs[i]), { width: w, height: h } = img, n = 3 + i * 3; let b = blobs[i];
    if (b.type !== 'image/jpeg') { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0); b = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)); }
    img.close();
    // As wide as A4, or as tall for a picture on its side.
    const pw = w > h ? 842 : 595, ph = Math.round(pw * h / w * 100) / 100, draw = `q ${pw} 0 0 ${ph} 0 0 cm /P Do Q`;
    obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Contents ${n + 1} 0 R /Resources << /XObject << /P ${n + 2} 0 R >> >> >>`);
    obj(n + 1, `<< /Length ${draw.length} >>`, new Blob([draw]));
    obj(n + 2, `<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${b.size} >>`, b);
  }
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Count ${blobs.length} /Kids [${blobs.map((_, i) => 3 + i * 3 + ' 0 R').join(' ')}] >>`);
  const start = size, count = 3 + blobs.length * 3;
  add(`xref\n0 ${count}\n0000000000 65535 f \n` + at.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
