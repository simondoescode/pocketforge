/* The online side of the business: posts and followers, and orders from a delivery app. Career only. Everything is worked out from the
   seed and the day, so a day comes out the same however often you look. engine.mjs puts the results into the day. */
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function rng(seed){let n=seed>>>0||1;return()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return (n>>>0)/4294967296;};}
const dice=(s,salt)=>{const r=rng((s.seed*69621+s.day*40503+salt*7919+11)>>>0);r();r();return r;};

// ---- Social media ----
/** What you can post. `fits` says whether today suits it: a good fit reaches far more people. */
export const POSTS=[
  {id:'closeup',name:'Lemonade close-up',icon:'cups',hint:'Works when the taste is 85% or more',fits:c=>c.taste>=85},
  {id:'dance',name:'Mascot dance',icon:'mascot',hint:'Works with the Sunny Mascot on your crew',fits:c=>c.staff.includes('mascot')},
  {id:'deal',name:'Today’s deal',icon:'price',hint:'Works when a cup costs $1.20 or less',fits:c=>c.price<=1.2},
  {id:'heat',name:'Beat the heat',icon:'heat',hint:'Works at 25° or more',fits:c=>c.temp>=25},
  {id:'cosy',name:'Rainy day smiles',icon:'rainy',hint:'Works when it rains or is cloudy',fits:c=>c.kind==='Rainy'||c.kind==='Cloudy'},
  {id:'crew',name:'Meet the crew',icon:'cashier',hint:'Works with two or more on your crew',fits:c=>c.staff.length>1},
];
export const postById=id=>POSTS.find(p=>p.id===id);
/** The three ideas for today. */
export function postIdeas(s){const r=dice(s,1),left=[...POSTS],out=[];while(out.length<3)out.push(left.splice(Math.floor(r()*left.length),1)[0]);return out;}
export const followersOf=s=>Number.isFinite(s.followers)?Math.max(0,Math.floor(s.followers)):0;
/** Followers bring people wherever you are, up to 20% more. */
export const fanBoost=n=>.2*n/(n+2000);
export const hasPage=s=>s.mode==='career'&&s.upgrades.includes('social');
export const postToday=s=>hasPage(s)&&s.post?.day===s.day?postById(s.post.id)||null:null;
/** Some days someone with a big following drops by. They only post about a taste of 85% or more. */
export const influencerToday=s=>hasPage(s)&&s.day>2&&dice(s,2)()<.17;
/** What today's post does. `c` is {taste, temp, kind, price, staff}. Going viral stays a surprise until the day is played. */
export function social(s,c){
  if(!hasPage(s))return null;const post=postToday(s),n=followersOf(s),fits=!!post&&post.fits(c),viral=fits&&dice(s,3)()<.14,star=influencerToday(s),loved=star&&c.taste>=85;
  const reach=!post?0:fits?.12:.03,gain=Math.round((!post?0:fits?25+4*Math.sqrt(n):5+.6*Math.sqrt(n))*(viral?5:1)+(loved?80+6*Math.sqrt(n):0));
  return {post:post?.id||'',fits,viral,star,loved,gain,followers:n+gain,expected:1+fanBoost(n)+reach,boost:1+fanBoost(n)+reach+(viral?.3:0)};
}

// ---- Delivery app ----
export const hasApp=s=>s.mode==='career'&&s.upgrades.includes('app');
/** Stars from 1 to 5. A new page starts at 3.5. */
export const starsOf=s=>Number.isFinite(s.stars)?clamp(s.stars,1,5):3.5;
const NAMES=['Amira','Ben','Chloe','Dev','Ella','Finn','Grace','Hugo','Isla','Jay','Kemi','Leo','Maya','Noah','Priya','Sam'];
/** How long an order waits for an answer, in minutes of the day. */
export const ORDER_WAIT=100;
/** Today's orders. More stars bring more of them, and followers bring bigger ones. `pay` is what you keep after the app's 15%. */
export function ordersToday(s){
  if(!hasApp(s))return [];const r=dice(s,4),n=2+Math.round(starsOf(s)*.9),fans=followersOf(s),out=[];
  for(let i=0;i<n;i++){const big=r()<.1+Math.min(.35,fans/8000),cups=big?8+Math.floor(r()*9):2+Math.floor(r()*4),each=1.7+r()*.9;
    out.push({id:i,at:Math.round(30+(i+r()*.5)*(340/n)),name:big?'The office':NAMES[Math.floor(r()*NAMES.length)],cups,pay:Math.round(cups*each*85)/100});}
  return out;
}
/** Good drinks lift the stars and poor ones lower them. Orders you leave don't count against you. */
export const starsAfter=(s,served,taste)=>served?Math.round((starsOf(s)+(clamp(1+taste/98*4,1,5)-starsOf(s))*Math.min(.12,served*.02))*100)/100:starsOf(s);
