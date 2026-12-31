/* Pixel-art icons and place pictures, baked from the 3D models by sources/lemonade-inc/bake.mjs. Add new names at the end, then bake again. */
export const ICONS=['stand','recipe','stock','business','stats','settings','lemons','sugar','ice','cups','day','cash','price','people','news','sunny','partly','cloudy','rainy','heat','happy','okay','sad','bulb','trophy','megaphone','warning','report','suburbs','park','beach','station','downtown','mall','sign','blender','cooler','awning','kiosk','fridge','cashier','helper','mascot','vendor','sound','music','save','clock','coin','flame','flag','van','catering','shop','radio','card','glass','lights','crier','taster','fair','tables','gelato','bike','social','app','rider','star'];
export const COLS=8,ROWS=Math.ceil(ICONS.length/COLS);
const WX={'Sunny':'sunny','Partly cloudy':'partly','Cloudy':'cloudy','Rainy':'rainy','Heatwave':'heat'};
export const weatherIcon=kind=>WX[kind]||'partly';
export function icon(name,size=24){const i=Math.max(0,ICONS.indexOf(name));return `<i class="ic" aria-hidden="true" style="width:${size}px;height:${size}px;background-size:${COLS*100}% ${ROWS*100}%;background-position:${i%COLS/(COLS-1)*100}% ${Math.floor(i/COLS)/(ROWS-1)*100}%"></i>`;}
/* Plain line icons for menus and buttons. Goods, people and weather use the pixel ones above. */
const LINES={
  stand:'<path d="M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM10 20v-5h4v5"/>',
  recipe:'<path d="M6 7h12l-1.5 14h-9zM12 7l1.5-5H17M6.7 12.500h10.600"/>',
  stock:'<path d="M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8"/>',
  business:'<path d="M4 8h16v12H4zM9 8V4h6v4M4 13h16"/>',
  stats:'<path d="M5 20v-7M12 20V4M19 20v-11"/>',
  price:'<path d="M3 4v8l9 9 9-9-9-9H4a1 1 0 0 0-1 1zM8 8h.01"/>',
  place:'<path d="M12 21s7-6.500 7-12a7 7 0 0 0-14 0c0 5.500 7 12 7 12z"/><circle cx="12" cy="9" r="2.500"/>',
  upgrade:'<path d="M13 2L5 13h6l-1 9 8-11h-6z"/>',
  crew:'<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20a6.500 6.500 0 0 1 13 0M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.200a6.500 6.500 0 0 1 3.500 5.800"/>',
  settings:'<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.500"/><circle cx="8" cy="17" r="2.500"/>',
  sound:'<path d="M4 9.500v5h4l5 4v-13l-5 4zM16.500 9a4.500 4.500 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>',
  music:'<circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/><path d="M9 18V6l11-2v12"/>',
  export:'<path d="M12 15V3M7.500 7.500L12 3l4.500 4.500M4 14v6h16v-6"/>',
  import:'<path d="M12 3v12M7.500 10.500L12 15l4.500-4.500M4 14v6h16v-6"/>',
  restart:'<path d="M4 4v5h5M4.600 9A8.500 8.500 0 1 1 3.500 13.500"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.300-1 .8-1 1.700M12 17h.01"/>',
  phone:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
  minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14M12 5v14"/>',pause:'<path d="M8 5v14M16 5v14"/>'
};
export const lineIcon=(name,size=24)=>`<svg class="li" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${LINES[name]}</svg>`;
