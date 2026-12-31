// Plays the real page in a browser: node play.mjs [folder for pictures]. ONLY=phone, sideways or tablet plays one layout. Needs Playwright and `python3 -m http.server 4173` in the repo's root.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const out=process.argv[2],URL=process.env.URL||'http://127.0.0.1:4173/apps/lemonade-inc/';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const [name,width,height] of [['phone',412,880],['sideways',860,390],['tablet',1280,768]].filter(x=>!process.env.ONLY||x[0]===process.env.ONLY)){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:name==='tablet'?1:2,hasTouch:true,serviceWorkers:'block'}),bad=[];
  page.on('pageerror',e=>bad.push(e.message));page.on('console',m=>m.type()==='error'&&bad.push(m.text()));
  const shot=n=>out&&page.screenshot({path:`${out}/${name}-${n}.png`}),save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('squeeze-street-save-v1')));
  await page.goto(URL);await page.click('[data-id=career]');await page.waitForTimeout(600);
  assert.ok(await page.$('.stage-canvas'),'3D street is showing');await shot('start');
  // Real fingers on the street: one turns it, two zoom in.
  const cdp=await page.context().newCDPSession(page),box=await page.locator('.scene-stage').boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
  const drag=async at=>{for(let i=0;i<=6;i++){await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:at(i)});await page.waitForTimeout(30);}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
  assert.equal(await page.evaluate(([x,y])=>document.elementFromPoint(x,y).className,[x,y]),'stage-canvas','nothing covers the street');
  const umbrella=()=>page.evaluate(()=>['--coin-x','--coin-y'].map(k=>parseFloat(document.querySelector('.scene-stage').style.getPropertyValue(k))));
  const was=await umbrella();await drag(i=>[{x:x-i*12,y:y+i*8,id:1}]);await page.waitForTimeout(700);const turned=await umbrella();await shot('turned');assert.notDeepEqual(turned,was,'a finger turns the street');
  await drag(i=>[{x:x-20-i*10,y,id:1},{x:x+20+i*10,y,id:2}]);await page.waitForTimeout(700);assert.notDeepEqual(await umbrella(),turned,'two fingers zoom');await shot('zoomed');
  // A richer save, to see every upgrade, the crew and a busy place.
  for(const [n,place,day,up,staff] of [['beach','beach',3,['sign','blender'],['cashier']],['downtown','downtown',5,['sign','blender','cooler','awning','kiosk','fridge'],['cashier','helper','mascot']]].filter(x=>!process.env.ONLY||x[0]===process.env.ONLY)){
    const g=await save();Object.assign(g,{location:place,day,cash:900,upgrades:up,staff,price:1,seed:77,inventory:{lemons:300,sugar:200,ice:300,cups:300}});
    await page.evaluate(s=>localStorage.setItem('squeeze-street-save-v1',s),JSON.stringify(g));await page.reload();await page.waitForTimeout(500);
    await page.click('[data-action=open-day]');await page.waitForTimeout(6500);await shot(n+'-open');
    assert.ok(Number(await page.textContent('#live-visitors'))>0,'customers arrive');
    assert.ok(await page.$('#live-price'),'the price can change while open');await page.click('[data-action=skip-day]');await page.waitForSelector('.dialog-stat');await page.waitForTimeout(900);await shot(n+'-report');
    const after=await save();assert.equal(after.day,day+1);assert.ok(after.lastReport.sold>0);
    await page.click('.dialog [data-action=continue-day]');if(name!=='tablet')await page.click('[data-mobile-nav=business]');await page.click('[data-tab=upgrades]');if(n==='beach')await page.click('[data-action=preview-upgrade][data-id=kiosk]');await page.waitForTimeout(500);await shot(n+'-upgrades');
    assert.ok(await page.evaluate(()=>{const c=document.getElementById('stand-portrait'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;return new Set(d).size>40;}),'the stand has its portrait');
  }
  // Short of cash at a dear place: you must always be able to move somewhere cheaper.
  const poor=await save();Object.assign(poor,{location:'mall',cash:25,staff:['cashier','helper']});await page.evaluate(s=>localStorage.setItem('squeeze-street-save-v1',s),JSON.stringify(poor));await page.reload();
  if(name!=='tablet')await page.click('[data-mobile-nav=business]');await page.click('[data-tab=locations]');await page.click('[data-action=location][data-id=suburbs]');assert.equal((await save()).location,'suburbs','moved somewhere cheaper');
  assert.deepEqual(bad,[],name+' has no errors');console.log(name,'ok');await page.close();
}
await browser.close();
