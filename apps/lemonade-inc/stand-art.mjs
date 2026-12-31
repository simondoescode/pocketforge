/* Which upgrades and crew can be seen at the stand. stand.mjs and people.mjs build them in 3D. */
export const STAND_FEATURES=Object.freeze(['sign','blender','cooler','awning','kiosk','fridge','radio','card','glass','lights']);
export const STAFF_ROLES=Object.freeze(['cashier','helper','mascot','crier','taster']);
export function standTier(upgrades=[]){
 return upgrades.includes('van')?'Mini Van':upgrades.includes('kiosk')?'Deluxe Kiosk':upgrades.some(x=>STAND_FEATURES.includes(x))?'Upgraded Stand':'Classic Stand';
}
export function standFeatures(upgrades=[]){
 const owned=new Set(upgrades);
 return STAND_FEATURES.filter(id=>owned.has(id));
}
