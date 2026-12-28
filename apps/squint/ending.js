// The certificate, with the faces if photos were switched on. Drawn on a canvas so it can be saved or shared.
const VERDICT = [[80, 'Suspiciously composed'], [60, 'Slightly ruffled'], [40, 'Visibly undignified'], [20, 'A spectacle'], [5, 'A cautionary tale'], [-1, 'None. None at all.']];
export const verdict = d => VERDICT.find(([n]) => d >= n)[1];

export function certificate(canvas, { dignity, from, to, faces }) {
  const shots = faces.filter(f => f.pic), rows = Math.ceil(shots.length / 4), W = 1080, H = 1130 + (shots.length ? rows * 250 + 40 : 0);
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d'), F = (s, w = 700) => { c.font = `${w} ${s}px Chakra, sans-serif`; };
  const oct = (x, y, r, col, w, turn = Math.PI / 8) => { c.beginPath(); for (let i = 0; i < 8; i++) c.lineTo(x + r * Math.cos(turn + i * Math.PI / 4), y + r * Math.sin(turn + i * Math.PI / 4)); c.closePath(); if (w) { c.strokeStyle = col; c.lineWidth = w; c.stroke(); } else { c.fillStyle = col; c.fill(); } };
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.lineJoin = 'round';
  c.strokeStyle = '#4b2bff'; c.lineWidth = 3;
  for (const i of [30, 52, 82]) { c.globalAlpha = 1.2 - i / 90; c.strokeRect(i, i, W - i * 2, H - i * 2); }
  for (const [x, y] of [[30, 30], [W - 30, 30], [30, H - 30], [W - 30, H - 30]]) { c.globalAlpha = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sign(W / 2 - x) * 52, y + Math.sign(H / 2 - y) * 52); c.stroke(); }
  c.shadowBlur = 24;
  const cols = ['#ff2d55', '#ff7a00', '#ffd400', '#39ff6a', '#00e5ff', '#ff3df2'];
  F(84); [...'SQUINT'].forEach((l, i) => { c.fillStyle = c.shadowColor = cols[i]; c.fillText(l, W / 2 + (i - 2.5) * 86, 210); });
  c.shadowBlur = 0; c.fillStyle = '#fff'; F(44, 600); c.fillText('Certificate of lost dignity', W / 2, 290);
  // The seal: the octagon, cut like a stone.
  c.shadowColor = '#ff7a00'; c.shadowBlur = 20; oct(W / 2, 450, 118, '#ff7a00', 9); oct(W / 2, 450, 84, '#ff7a00', 4, 0); c.shadowBlur = 0;
  c.strokeStyle = '#ff7a00'; c.lineWidth = 3; c.beginPath();
  for (let i = 0; i < 8; i++) for (const k of [0, 1]) { const a = i * Math.PI / 4, b = a + (k ? 1 : -1) * Math.PI / 8; c.moveTo(W / 2 + 84 * Math.cos(a), 450 + 84 * Math.sin(a)); c.lineTo(W / 2 + 118 * Math.cos(b), 450 + 118 * Math.sin(b)); } c.stroke();
  oct(W / 2, 455, 46, '#fff'); oct(W / 2 + 8, 462, 20, '#000'); c.strokeStyle = '#fff'; c.lineWidth = 13; c.lineCap = 'round'; c.beginPath(); c.moveTo(W / 2 - 54, 376); c.lineTo(W / 2 + 54, 404); c.stroke();
  c.fillStyle = '#fff'; F(40, 600); c.fillText('Dignity remaining', W / 2, 670);
  c.fillStyle = c.shadowColor = '#ffd400'; c.shadowBlur = 30; F(210); c.fillText(dignity + '%', W / 2, 860); c.shadowBlur = 0;
  c.fillStyle = '#ff3df2'; F(54); c.fillText(verdict(dignity), W / 2, 950);
  c.fillStyle = '#c9c7d6'; F(34, 600); c.fillText(from === to ? `Level ${to}` : `Levels ${from} to ${to}. Signed, the octagon.`, W / 2, 1020);
  shots.forEach((f, i) => {
    const n = Math.min(4, shots.length - Math.floor(i / 4) * 4), x = W / 2 + (i % 4 - (n - 1) / 2) * 230, y = 1180 + Math.floor(i / 4) * 250;
    c.save(); oct(x, y, 104, '#000'); c.clip(); c.drawImage(f.pic, x - 106, y - 106, 212, 212); c.restore();
    oct(x, y, 104, cols[i % 6], 7);
    F(24); c.fillStyle = '#000'; c.fillRect(x - 24, y + 78, 48, 36); c.fillStyle = cols[i % 6]; c.fillText(f.level, x, y + 105);
  });
}

// The same paper for a group: everybody in order, with their faces beside them.
export function results(canvas, players) {
  const W = 1080, top = 380, row = 220, H = top + players.length * row + 130;
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d'), F = (s, w = 700) => { c.font = `${w} ${s}px Chakra, sans-serif`; };
  const shape = (x, y, r, sides) => { c.beginPath(); for (let i = 0; i < sides; i++) { const a = -Math.PI / 2 + (sides % 2 ? 0 : Math.PI / sides) + i * 2 * Math.PI / sides; c.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } c.closePath(); };
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.lineJoin = 'round'; c.strokeStyle = '#4b2bff'; c.lineWidth = 3;
  for (const i of [30, 52]) c.strokeRect(i, i, W - i * 2, H - i * 2);
  c.textAlign = 'center';
  F(84); [...'SQUINT'].forEach((l, i) => { c.fillStyle = ['#ff2d55', '#ff7a00', '#ffd400', '#39ff6a', '#00e5ff', '#ff3df2'][i]; c.fillText(l, W / 2 + (i - 2.5) * 86, 190); });
  c.fillStyle = '#fff'; F(44, 600); c.fillText('Dignity remaining', W / 2, 280);
  players.forEach((p, i) => {
    const y = top + i * row + row / 2 - 40, pic = p.faces.filter(f => f.pic).pop()?.pic;
    c.strokeStyle = c.shadowColor = p.css; c.lineWidth = 8; shape(170, y, 84, p.sides);
    if (pic) { c.save(); c.clip(); c.drawImage(pic, 80, y - 90, 180, 180); c.restore(); shape(170, y, 84, p.sides); }
    c.shadowBlur = 20; c.stroke(); c.shadowBlur = 0;
    c.textAlign = 'left'; c.fillStyle = '#fff'; F(56); c.fillText(p.name, 300, y - 2); c.fillStyle = '#c9c7d6'; F(34, 600); c.fillText(verdict(p.dignity), 300, y + 48);
    c.textAlign = 'right'; c.fillStyle = p.css; F(96); c.fillText(p.dignity + '%', W - 90, y + 32);
  });
  c.textAlign = 'center'; c.fillStyle = '#c9c7d6'; F(34, 600); c.fillText('Judged by the octagon, who is not a fair judge.', W / 2, H - 84);
}

export async function save(canvas) {
  const blob = await new Promise(k => canvas.toBlob(k, 'image/png')), file = new File([blob], 'squint-certificate.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
