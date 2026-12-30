// The pictures hidden in the vaults, drawn on a 100 by 150 sheet. Each shape has a tone: 0 is deep, .5 is the layer's own colour and 1 is pale.
// Vaults fill from the bottom, so the part that gives a picture away sits low.
export const SIZE = [240, 360];
const dot = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
export const PICTURES = [
  ['Hills and sun', [[1, dot(66, 48, 17)], [.5, 'M-5 92Q20 62 48 88Q70 66 105 86V155H-5Z'], [0, 'M-5 112Q28 84 62 112Q84 96 105 108V155H-5Z'], [1, 'M-5 134Q40 104 105 136V155H-5Z'], [1, 'M24 111l7-19l7 19Z'], [1, 'M36 113l6-15l6 15Z']]],
  ['Whale', [[.5, 'M-5 132Q10 126 24 132T52 132T80 132T108 132V155H-5Z'], [1, 'M10 96C10 74 34 66 54 72C70 77 74 92 84 90C88 84 84 76 78 70C86 68 90 72 92 78C94 72 98 70 104 71C102 80 97 86 93 90C92 108 74 124 46 123C24 122 10 112 10 96Z'], [0, dot(26, 93, 3)], [0, 'M12 104Q30 112 48 106Q32 118 14 109Z'], [1, 'M36 62C34 50 30 44 22 42C28 38 36 42 38 48C40 42 48 38 54 42C46 44 42 50 40 62Z']]],
  ['Heart', [[1, 'M50 126C18 102 8 84 10 66C12 48 38 42 50 62C62 42 88 48 90 66C92 84 82 102 50 126Z'], [.5, 'M50 112C28 94 21 80 22 69C24 58 41 56 50 74C59 56 76 58 78 69C79 80 72 94 50 112Z'], [1, dot(18, 138, 4)], [1, dot(82, 138, 4)], [1, dot(50, 141, 5)]]],
  ['Great wave', [[1, dot(78, 40, 12)], [1, 'M-5 155V96C4 62 34 46 60 58C78 66 82 82 74 92C72 82 62 76 52 80C38 86 42 108 62 116C78 122 92 118 105 110V155Z'], [.5, 'M-5 155V116C6 86 22 72 38 72C26 86 28 112 50 124C70 134 90 130 105 124V155Z'], [0, 'M-5 155V134C6 108 14 98 22 94C18 116 32 134 54 140C74 146 92 142 105 138V155Z'], [1, dot(66, 100, 3)], [1, dot(78, 104, 2.4)]]],
  ['City at night', [[1, dot(24, 34, 10)], [.5, 'M4 155V84H22V66H36V155ZM62 155V74H80V92H98V155Z'], [1, 'M24 155V98H42V155ZM42 155V72H49L52 50L55 72H62V155ZM74 155V108H90V155Z'], [0, [102, 112, 122, 132].map(y => `M28 ${y}h4v5h-4ZM35 ${y}h4v5h-4ZM47 ${y}h4v5h-4ZM54 ${y}h4v5h-4ZM78 ${y + 9}h3v5h-3ZM84 ${y + 9}h3v5h-3Z`).join('') + 'M47 80h4v5h-4ZM54 80h4v5h-4ZM47 91h4v5h-4ZM54 91h4v5h-4Z']]],
  ['Fir trees', [[1, dot(72, 40, 13)], [0, dot(66, 36, 11)], [.5, 'M-5 126Q50 112 105 126V155H-5Z'], [1, 'M36 58L48 80H42L54 100H46L60 122H40V134H32V122H12L26 100H18L30 80H24Z'], [1, 'M74 84L82 98H78L87 112H81L91 128H78V138H71V128H58L67 112H62L70 98H66Z']]],
  ['Cat', [[.5, 'M-5 136H105V155H-5Z'], [1, 'M30 138C22 118 28 102 36 96C28 90 25 80 26 58L38 68Q50 63 62 68L74 58C75 80 72 90 64 96C72 102 76 116 72 128C84 126 84 112 80 106C78 100 86 96 90 103C98 118 90 138 72 138Z'], [0, 'M34 80q5-6 10 0q-5 5-10 0ZM56 80q5-6 10 0q-5 5-10 0ZM47 88h6l-3 4Z'], [0, 'M48 120h3v18h-3Z']]],
  ['Toadstool', [[.5, 'M-5 134Q50 122 105 134V155H-5Z'], [1, 'M40 92H60C58 112 62 126 66 138H34C38 126 42 112 40 92Z'], [1, 'M8 94C8 62 30 48 50 48C70 48 92 62 92 94C78 100 22 100 8 94Z'], [0, dot(32, 76, 7) + dot(58, 64, 7) + dot(74, 84, 6) + dot(50, 86, 5)], [1, 'M78 138C80 130 79 126 78 122H88C87 126 86 130 88 138Z'], [1, 'M71 124C71 112 95 112 95 124Z']]],
  ['Lighthouse', [[.5, 'M-5 128Q8 122 20 128T46 128T72 128T105 128V155H-5Z'], [.5, 'M58 48L105 32V62ZM42 48L-5 32V62Z'], [1, 'M40 60H60L66 126H34Z'], [0, 'M38.500 76H61.500L62.500 87H37.500ZM36.500 98H63.500L64.500 110H35.500Z'], [1, 'M38 54H62V60H38ZM43 42H57V54H43ZM40 42L50 32L60 42Z'], [1, 'M18 136C26 122 74 122 84 136Z']]],
  ['Sailing boat', [[1, dot(24, 40, 11)], [.5, 'M-5 126Q8 120 20 126T46 126T72 126T105 126V155H-5Z'], [1, 'M14 112H88C84 126 76 132 66 132H34C24 132 18 124 14 112Z'], [1, 'M52 42C78 62 84 84 84 104H52Z'], [1, 'M46 54V104H20C24 84 34 66 46 54Z'], [0, 'M48 40h2.500v72H48Z']]],
  ['Butterfly', [[1, 'M47 92C40 66 14 54 8 66C4 80 20 98 46 100ZM53 92C60 66 86 54 92 66C96 80 80 98 54 100Z'], [1, 'M46 102C24 104 16 120 26 130C36 138 46 122 48 106ZM54 102C76 104 84 120 74 130C64 138 54 122 52 106Z'], [0, dot(24, 78, 6) + dot(76, 78, 6) + dot(34, 118, 5) + dot(66, 118, 5)], [.5, 'M48 84h4v40h-4Z'], [.5, 'M49 84C46 74 42 70 38 68L40 66C46 69 50 76 51 84ZM51 84C54 74 58 70 62 68L60 66C54 69 50 76 49 84Z']]],
  ['Fish', [[1, 'M8 98C24 72 56 70 72 92L92 76C88 90 88 106 92 120L72 104C56 126 24 124 8 98Z'], [0, dot(26, 94, 3.500)], [.5, 'M38 82C46 92 46 104 38 114C44 114 48 110 50 104C52 96 50 86 46 81Z'], [1, dot(18, 70, 4) + dot(12, 56, 3) + dot(20, 44, 2.500)], [.5, 'M20 155C16 144 24 138 20 128C28 136 24 146 27 155ZM74 155C70 142 80 138 75 126C85 136 80 146 82 155Z']]]
].map(([name, shapes]) => ({ name, shapes }));

const cache = {};
// Red is the tone, and green is the same picture blurred, which bends the layers.
export function paint(n) {
  n %= PICTURES.length; if (cache[n]) return cache[n];
  const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), [w, h] = SIZE, a = sheet(w, h), x = a.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.setTransform(w / 100, 0, 0, h / 150, 0, 0);
  for (const [tone, path] of PICTURES[n].shapes) { const v = Math.round(tone * 255); x.fillStyle = `rgb(${v},${v},${v})`; x.fill(new Path2D(path)); }
  const tiny = sheet(15, 23), t = tiny.getContext('2d'), soft = sheet(w, h), s = soft.getContext('2d', { willReadFrequently: true });
  t.imageSmoothingQuality = s.imageSmoothingQuality = 'high'; t.drawImage(a, 0, 0, 15, 23); s.drawImage(tiny, 0, 0, w, h);
  const p = x.getImageData(0, 0, w, h), q = s.getImageData(0, 0, w, h).data;
  for (let i = 0; i < p.data.length; i += 4) p.data[i + 1] = q[i];
  return cache[n] = p;
}
