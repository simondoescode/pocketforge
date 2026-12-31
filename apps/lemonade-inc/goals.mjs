/* Goals to chase. They give a badge and a cheer, never money, so scores stay fair. `at` gives how far along you are, `of` how far there is to go. */
import {UPGRADES,LOCATIONS,likes,branchPlaces,branchLevel,branchPrice,canBranch} from './engine.mjs';
/** The longest run of happy customers in a day, ended by anyone who gave up or found nothing left. */
export function bestRun(timeline=[]){let run=0,best=0;for(const e of timeline){if(e.type==='sold'&&e.reaction==='happy')best=Math.max(best,++run);else if(e.type!=='pass')run=0;}return best;}
const top=(g,f)=>g.history.reduce((m,r)=>Math.max(m,Number(f(r))||0),0),owns=id=>g=>g.upgrades.includes(id)?1:0;
export const GOALS=[
  {id:'profit',name:'Make a profit',icon:'cash',of:1,at:g=>top(g,r=>r.profit>0?1:0)},
  {id:'cups30',name:'Sell 30 cups in a day',icon:'cups',of:30,at:g=>top(g,r=>r.sold)},
  {id:'perfect',name:'Mix a 98% jug',icon:'recipe',of:98,at:g=>top(g,r=>r.quality)},
  {id:'run25',name:'Please 25 people in a row',icon:'flame',of:25,at:g=>g.bestRun||0},
  {id:'happy',name:'Reach 95% happy with 40 cups sold',icon:'happy',of:95,at:g=>top(g,r=>r.sold>=40?r.satisfaction:0)},
  {id:'rain',name:'Sell 50 cups in the rain',icon:'rainy',of:50,at:g=>top(g,r=>r.weather==='Rainy'?r.sold:0)},
  {id:'100',name:'Make $100 in a day',icon:'cash',of:100,at:g=>top(g,r=>r.profit)},
  {id:'places',name:'Open in five places',icon:'park',of:5,at:g=>new Set(g.history.map(r=>r.location)).size},
  {id:'van',name:'Buy the Mini Van',icon:'van',of:1,at:owns('van'),career:true},
  {id:'heat',name:'Sell 150 cups in a heatwave',icon:'heat',of:150,at:g=>top(g,r=>r.weather==='Heatwave'?r.sold:0)},
  {id:'party',name:'Cater a party',icon:'catering',of:1,at:g=>top(g,r=>r.party?.pay?1:0),career:true},
  {id:'loved',name:'Get a place to like you 80%',icon:'happy',of:80,at:g=>Math.floor(Math.max(...LOCATIONS.map(l=>likes(g,l.id))))},
  {id:'cups250',name:'Sell 250 cups in a day',icon:'cups',of:250,at:g=>top(g,r=>r.sold)},
  {id:'shop',name:'Open your own shop',icon:'shop',of:1,at:owns('shop'),career:true},
  {id:'500',name:'Make $500 in a day',icon:'cash',of:500,at:g=>top(g,r=>r.profit),career:true},
  {id:'finish',name:'Add all three extras to your shop',icon:'gelato',of:3,at:g=>['tables','gelato','bike'].filter(x=>g.upgrades.includes(x)).length,career:true},
  {id:'fans',name:'Win 1,000 followers',icon:'social',of:1000,at:g=>g.followers||0,career:true},
  {id:'viral',name:'Go viral',icon:'social',of:1,at:g=>top(g,r=>r.social?.viral?1:0),career:true},
  {id:'stars',name:'Reach 4.7 stars on the app',icon:'star',of:4.7,at:g=>g.stars||0,career:true},
  {id:'branch',name:'Open your first branch',icon:'flag',of:1,at:g=>branchPlaces.some(l=>branchLevel(g,l.id))?1:0,career:true},
  {id:'cups500',name:'Sell 500 cups in a day',icon:'cups',of:500,at:g=>top(g,r=>r.sold),career:true},
  {id:'1000',name:'Make $1,000 in a day',icon:'cash',of:1000,at:g=>top(g,r=>r.profit),career:true},
  {id:'chain',name:'Open a branch in every place',icon:'flag',of:branchPlaces.length,at:g=>branchPlaces.filter(l=>branchLevel(g,l.id)).length,career:true},
  {id:'branch500',name:'Earn $500 in a day from branches',icon:'cash',of:500,at:g=>top(g,r=>r.branches?.pay),career:true},
  {id:'all',name:'Be liked 90% in every place',icon:'happy',of:LOCATIONS.length,at:g=>LOCATIONS.filter(l=>likes(g,l.id)>=90).length,career:true},
  {id:'bank',name:'Save up $25,000',icon:'cash',of:25000,at:g=>g.cash,career:true},
  {id:'cups5000',name:'Sell 5,000 cups in all',icon:'trophy',of:5000,at:g=>g.totalSold,career:true}
];
export const goalsFor=g=>GOALS.filter(x=>!x.career||g.mode==='career');
export const goalDone=(g,x)=>!!g.goals?.includes(x.id);
/** Adds the goals reached since last time. Once reached, a goal stays reached. */
export function checkGoals(g){const fresh=goalsFor(g).filter(x=>!goalDone(g,x)&&x.at(g)>=x.of);return{next:fresh.length?{...g,goals:[...(g.goals||[]),...fresh.map(x=>x.id)]}:g,fresh};}
const open=g=>UPGRADES.filter(u=>!g.upgrades.includes(u.id)&&(!u.needs||g.upgrades.includes(u.needs))&&(g.mode==='career'||!(u.grow||u.career))).sort((a,b)=>a.price-b.price);
/** The cheapest upgrade left that serves people faster. */
export const fasterBuy=g=>open(g).find(u=>['blender','kiosk','van'].includes(u.id))||null;
/** The next thing to save up for: something faster when the queue lost you many people, otherwise the cheapest. */
export function nextBuy(g){const r=g.lastReport;return r&&r.queueWalks>r.visitors*.1&&fasterBuy(g)||open(g)[0]||nextBranch(g);}
/** The cheapest branch to open or grow. */
function nextBranch(g){if(!canBranch(g))return null;const l=branchPlaces.filter(l=>branchPrice(g,l.id)).sort((a,b)=>branchPrice(g,a.id)-branchPrice(g,b.id))[0];return l?{id:l.id,branch:true,name:branchLevel(g,l.id)?`Grow: ${l.name}`:`Branch: ${l.name}`,price:branchPrice(g,l.id)}:null;}
