// Bakes the icon sheet and the place pictures from the 3D models: node bake.mjs. Needs Playwright and `python3 -m http.server 4173` in the repo's root.
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
const {chromium}=createRequire(import.meta.url)('playwright');
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:320,height:200}});
p.on('pageerror',e=>console.log(e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text()));
await p.goto('http://127.0.0.1:4173/README.md');await p.setContent('<body style="margin:0"><div id=a style="position:relative;width:320px;height:200px"></div><div id=b></div>');
const sheet=await p.evaluate(async()=>{
  const T=await import('/apps/lemonade-inc/vendor/three.js'),S=await import('/apps/lemonade-inc/shaders.mjs'),I=await import('/apps/lemonade-inc/icons.mjs'),A=await import('/sources/lemonade-inc/icon-art.mjs');
  const N=48,c=document.createElement('canvas'),gl=new T.WebGLRenderer({canvas:c,alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:true});gl.setSize(N,N,false);gl.setClearColor(0,0);
  const v=value=>({value}),d=new T.DepthTexture(N,N);d.type=T.UnsignedIntType;const rt=new T.WebGLRenderTarget(N,N,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthTexture:d}),none=new T.WebGLRenderTarget(1,1);
  const u={uTime:v(0),uOpen:v(1),uPx:v(20),uShadowPass:v(0),uDusk:v(0),uSunny:v(1),uWet:v(0),uCloud:v(0),uFade:v(1),uSun:v(new T.Vector3()),uLook:v(new T.Vector3()),uLit:v(new T.Vector3(1.05,1.03,.97)),uShade:v(new T.Vector3(.72,.74,.88)),uSunM:v(new T.Matrix4().makeScale(0,0,0).setPosition(9,9,9)),uShadow:v(none.texture),uLamps:v(Array.from({length:8},()=>new T.Vector3())),uLampN:v(0)};
  const mat=new T.ShaderMaterial({uniforms:u,vertexShader:S.WORLD_VERT,fragmentShader:S.WORLD_FRAG,side:T.DoubleSide,blending:T.NoBlending});
  const line=new T.ShaderMaterial({uniforms:{uC:v(rt.texture),uD:v(d),uSize:v(new T.Vector2(N,N)),uRange:v(40),uTime:v(0),uRain:v(0),uHeat:v(0),uWipe:v(1),uUnit:v(20)},vertexShader:S.LINE_VERT,fragmentShader:S.LINE_FRAG.replace('gl_FragColor=vec4(k,1.);','gl_FragColor=vec4(k,d>uRange*.999?0.:1.);'),depthTest:false,depthWrite:false,blending:T.NoBlending});
  const tri=new T.BufferGeometry();tri.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));const post=new T.Scene(),full=new T.Mesh(tri,line);full.frustumCulled=false;post.add(full);
  const out=document.createElement('canvas');out.width=N*I.COLS;out.height=N*I.ROWS;const g=out.getContext('2d');
  for(const [i,name] of I.ICONS.entries()){
    const {arrays:a,front,head}=A.make(name),geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(a.position,3));geo.setAttribute('normal',new T.BufferAttribute(a.normal,3));geo.setAttribute('tint',new T.BufferAttribute(a.tint,3,true));geo.setAttribute('meta',new T.BufferAttribute(a.meta,4));
    const az=front?(head?.35:.0):Math.PI/4,el=front?(head?.12:.0):Math.PI/6,look=new T.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)),R=new T.Vector3().crossVectors(new T.Vector3(0,1,0),look).normalize(),U=new T.Vector3().crossVectors(look,R);
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;const q=new T.Vector3();for(let j=0;j<a.position.length;j+=3){if(head&&a.position[j+1]<.72)continue;q.fromArray(a.position,j);const x=q.dot(R),y=q.dot(U);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
    const h=Math.max(x1-x0,y1-y0)/2*N/(N-3),m=new T.Vector3().addScaledVector(R,(x0+x1)/2).addScaledVector(U,(y0+y1)/2),cam=new T.OrthographicCamera(-h,h,h,-h,.1,40.1);cam.position.copy(m).addScaledVector(look,20);cam.lookAt(m);
    u.uLook.value.copy(look);u.uPx.value=N/2/h;u.uSun.value.copy(R).multiplyScalar(-.5).addScaledVector(U,.75).addScaledVector(look,front?.75:.45).normalize();
    const sc=new T.Scene(),me=new T.Mesh(geo,mat);me.frustumCulled=false;sc.add(me);gl.setRenderTarget(rt);gl.render(sc,cam);gl.setRenderTarget(null);gl.render(post,cam);g.drawImage(c,i%I.COLS*N,Math.floor(i/I.COLS)*N);
  }
  return out.toDataURL('image/png');});
writeFileSync('../../apps/lemonade-inc/assets/icons.png',Buffer.from(sheet.split(',')[1],'base64'));
await p.evaluate(async()=>{const m=await import('/apps/lemonade-inc/stage.mjs');window.S=new m.Stage(document.getElementById('a'),document.getElementById('b'));});
for(const id of ['suburbs','park','beach','station','downtown','mall','fair','shop']){
  await p.evaluate(id=>{S.show({place:id,upgrades:id==='shop'?['shop']:[],staff:[],weather:'Sunny',phase:'planning',stock:{}});S.wipe=1;S.sky={...S.skyTo};S.stand.visible=true;},id);await p.waitForTimeout(250);
  const data=await p.evaluate(()=>{S.frame(performance.now(),true);const c=document.createElement('canvas');c.width=192;c.height=120;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(S.canvas,0,0,192,120);return c.toDataURL('image/webp',.82);});
  writeFileSync('../../apps/lemonade-inc/assets/place-'+id+'.webp',Buffer.from(data.split(',')[1],'base64'));
}
await b.close();
