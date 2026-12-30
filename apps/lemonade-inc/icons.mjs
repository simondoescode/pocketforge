/* Pixel-art icons and place pictures, baked from the 3D models by sources/lemonade-inc/bake.mjs. Add new names at the end, then bake again. */
export const ICONS=['stand','recipe','stock','business','stats','settings','lemons','sugar','ice','cups','day','cash','price','people','news','sunny','partly','cloudy','rainy','heat','happy','okay','sad','bulb','trophy','megaphone','warning','report','suburbs','park','beach','station','downtown','mall','sign','blender','cooler','awning','kiosk','fridge','cashier','helper','mascot','vendor','sound','music','save','clock'];
export const COLS=8,ROWS=Math.ceil(ICONS.length/COLS);
const WX={'Sunny':'sunny','Partly cloudy':'partly','Cloudy':'cloudy','Rainy':'rainy','Heatwave':'heat'};
export const weatherIcon=kind=>WX[kind]||'partly';
export function icon(name,size=24){const i=Math.max(0,ICONS.indexOf(name));return `<i class="ic" aria-hidden="true" style="width:${size}px;height:${size}px;background-size:${COLS*100}% ${ROWS*100}%;background-position:${i%COLS/(COLS-1)*100}% ${Math.floor(i/COLS)/(ROWS-1)*100}%"></i>`;}
