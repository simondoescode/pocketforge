/* Which upgrades and crew can be seen at the stand. stand.mjs and people.mjs build them in 3D. */
export const STAND_FEATURES=Object.freeze(['sign','blender','cooler','awning','kiosk','fridge','radio','card','glass','lights']);
/** Things that only your own shop has. */
export const SHOP_FEATURES=Object.freeze(['tables','gelato','bike']);
export const STAFF_ROLES=Object.freeze(['cashier','helper','mascot','crier','taster','rider']);
export function standTier(upgrades=[]){
 return upgrades.includes('shop')?'Your Own Shop':upgrades.includes('van')?'Mini Van':upgrades.includes('kiosk')?'Deluxe Kiosk':upgrades.some(x=>STAND_FEATURES.includes(x))?'Upgraded Stand':'Classic Stand';
}
export function standFeatures(upgrades=[]){
 const owned=new Set(upgrades);
 return STAND_FEATURES.filter(id=>owned.has(id));
}
