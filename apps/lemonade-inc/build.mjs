/* Turns simple shapes into one block of triangles. No three.js here, so the art can be tested in Node.
   Every corner carries a colour, a surface (see K) and a part number; stage.mjs draws dark lines where part numbers change. */
export const K={PLAIN:0,GRASS:1,PAVE:2,ROAD:3,SIDING:4,ROOF:5,BRICK:6,LEAF:7,GLASS:8,WATER:9,SHORE:10,WOOD:11,STRIPE:12,REDPAVE:13,PINK:14,WHITE:15,LAMP:16,FALL:17,STONE:18,NEON:19,JUICE:20,METAL:21};
export const mul=(a,b)=>{const o=new Array(12);for(let r=0;r<3;r++)for(let c=0;c<4;c++)o[r*4+c]=a[r*4]*b[c]+a[r*4+1]*b[4+c]+a[r*4+2]*b[8+c]+(c===3?a[r*4+3]:0);return o;};
const I=[1,0,0,0,0,1,0,0,0,0,1,0];
export const move=(x,y,z)=>[1,0,0,x,0,1,0,y,0,0,1,z];
export const turnY=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,0,s,0,0,1,0,0,-s,0,c,0];};
export const turnX=a=>{const c=Math.cos(a),s=Math.sin(a);return[1,0,0,0,0,c,-s,0,0,s,c,0];};
export const turnZ=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,-s,0,0,s,c,0,0,0,0,1,0];};
const grow=s=>[s,0,0,0,0,s,0,0,0,0,s,0];
const rgb=c=>c.length<5?[1,2,3].map(i=>parseInt(c[i],16)*17):[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];
/** The same random numbers every time, so a town never changes between visits. */
export function dice(seed){let n=seed>>>0||1;return()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return(n>>>0)/4294967296;};}
const FONT={A:'0111010001111111000110001',B:'1111010001111101000111110',C:'0111110000100001000001111',D:'1111010001100011000111110',E:'1111110000111101000011111',F:'1111110000111101000010000',I:'1111100100001000010011111',K:'1000110010111001001010001',L:'1000010000100001000011111',M:'1000111011101011000110001',N:'1000111001101011001110001',O:'0111010001100011000101110',P:'1111010001111101000010000',R:'1111010001111101001010001',S:'0111110000011100000111110',T:'1111100100001000010000100',U:'1000110001100011000101110',Z:'1111100010001000100011111',' ':'0000000000000000000000000'};

export class Build{
  constructor(){this.pos=[];this.nor=[];this.col=[];this.meta=[];this.m=I;this.n=0;this.held=-1;this.bone=0;this.lamps=[];}
  get triangles(){return this.pos.length/9;}
  /** Draw what `fn` draws, moved to a place and turned. */
  at(x,y,z,ry,fn,scale=1){const was=this.m;this.m=mul(was,mul(move(x,y,z),mul(turnY(ry||0),grow(scale))));fn(this);this.m=was;return this;}
  with(m,fn){const was=this.m;this.m=mul(was,m);fn(this);this.m=was;return this;}
  /** Everything `fn` draws counts as one part, so no lines are drawn inside it. Part 0 never gets lines. */
  part(fn,id){const was=this.held;this.held=id??this.next();fn(this);this.held=was;return this;}
  next(){this.n=this.n%41+1;return this.n;}
  id(o){return o?.id??(this.held>=0?this.held:this.next());}
  spot(x,y,z){const m=this.m;return[m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7],m[8]*x+m[9]*y+m[10]*z+m[11]];}
  tri(a,b,c,na,nb,nc,col,k,id,smooth){
    const m=this.m;
    for(const [p,n] of [[a,na],[b,nb],[c,nc]]){
      this.pos.push(...this.spot(p[0],p[1],p[2]));
      const x=m[0]*n[0]+m[1]*n[1]+m[2]*n[2],y=m[4]*n[0]+m[5]*n[1]+m[6]*n[2],z=m[8]*n[0]+m[9]*n[1]+m[10]*n[2],l=Math.hypot(x,y,z)||1;
      this.nor.push(x/l,y/l,z/l);this.col.push(col[0],col[1],col[2]);this.meta.push(k,id,this.bone,smooth?1:0);
    }
  }
  face(pts,col,k=0,o){
    const [a,b,c]=pts,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],id=this.id(o),q=rgb(col);
    for(let i=2;i<pts.length;i++)this.tri(pts[0],pts[i-1],pts[i],n,n,n,q,k,id,0);
  }
  /** A flat patch on the ground, from corner to corner. */
  flat(x0,z0,x1,z1,y,col,k=0,o){this.face([[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0]],col,k,o);}
  mark(x0,z0,x1,z1,col='#f4f1ea',y=.03){this.flat(x0,z0,x1,z1,y,col,0,{id:0});}
  /** A box standing on y. `o.top` narrows its top, as [width, depth] shares. */
  box(x,y,z,w,h,d,col,k=0,o){
    const [tw,td]=o?.top||[1,1],a=w/2,b=d/2,c=a*tw,e=b*td,Y=y+h,id=this.id(o),t={id};
    const p=[[x-a,y,z+b],[x+a,y,z+b],[x+a,y,z-b],[x-a,y,z-b],[x-c,Y,z+e],[x+c,Y,z+e],[x+c,Y,z-e],[x-c,Y,z-e]];
    this.face([p[4],p[5],p[6],p[7]],o?.lid||col,o?.lidK??k,t);
    for(const [i,j] of [[0,1],[1,2],[2,3],[3,0]])this.face([p[i],p[j],p[j+4],p[i+4]],col,k,t);
    if(o?.under)this.face([p[3],p[2],p[1],p[0]],col,k,t);
  }
  /** A round post, cone or drum standing on y. `o.cols` alternates colours around it. */
  tube(x,y,z,r0,r1,h,col,k=0,o={}){
    const n=o.n||10,id=this.id(o),cols=(o.cols||[col]).map(rgb),top=rgb(o.lid||col),sl=(r0-r1)/(h||1),lift=o.scallop||0;
    for(let i=0;i<n;i++){
      const a=i/n*Math.PI*2,b=(i+1)/n*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
      const p=[x+ca*r0,y,z+sa*r0],q=[x+cb*r0,y,z+sb*r0],r=[x+cb*r1,y+h,z+sb*r1],s=[x+ca*r1,y+h,z+sa*r1],na=[ca,sl,sa],nb=[cb,sl,sb],c=cols[i%cols.length];
      this.tri(p,s,q,na,na,nb,c,k,id,1);if(r1>0)this.tri(q,s,r,nb,na,nb,c,k,id,1);
      if(r1>0&&!o.open)this.tri([x,y+h,z],r,s,[0,1,0],[0,1,0],[0,1,0],top,o.lidK??k,id,1);
      if(lift){const m=(a+b)/2;this.tri(p,q,[x+Math.cos(m)*r0,y-lift,z+Math.sin(m)*r0],na,nb,na,c,k,id,1);}
    }
  }
  ball(x,y,z,rx,ry,rz,col,k=0,o={}){
    const n=o.n||10,m=o.m||7,id=this.id(o),c=rgb(col),from=o.from??0,to=o.to??1;
    const at=(i,j)=>{const t=Math.PI*(from+(to-from)*j/m),a=i/n*Math.PI*2,s=Math.sin(t);return[s*Math.cos(a),Math.cos(t),s*Math.sin(a)];};
    const P=v=>[x+v[0]*rx,y+v[1]*ry,z+v[2]*rz],N=v=>[v[0]/rx,v[1]/ry,v[2]/rz];
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){
      const a=at(i,j),b=at(i+1,j),d=at(i+1,j+1),e=at(i,j+1);
      this.tri(P(a),P(b),P(d),N(a),N(b),N(d),c,k,id,1);if(j<m-1||to<1)this.tri(P(a),P(d),P(e),N(a),N(d),N(e),c,k,id,1);
    }
  }
  /** Sloping roof over a w by d floor, ridge along x, with pale trim along the edges. */
  gable(w,d,h,rise,col,wall,o={}){
    const a=w/2+(o.over??.35),b=d/2,e=o.over??.35,s=rise/b,Y=h+rise,lo=h-e*s,B=b+e,t=.2,trim=o.trim||'#f3efe6',id=this.next();
    for(const q of [1,-1]){
      this.face([[-a,lo+t,q*B],[a,lo+t,q*B],[a,Y+t,0],[-a,Y+t,0]],col,K.ROOF,{id});
      this.face([[-a,lo,q*B],[a,lo,q*B],[a,lo+t,q*B],[-a,lo+t,q*B]],trim);
      for(const g of [1,-1]){
        this.face([[g*a,lo,q*B],[g*a,lo+t,q*B],[g*a,Y+t,0],[g*a,Y-.05,0]],trim);
      }
    }
    const i2=this.next();
    for(const g of [1,-1])this.face([[g*w/2,h,b],[g*w/2,h,-b],[g*w/2,Y,0]],wall,o.wallK??K.SIDING,{id:i2});
  }
  /** Chunky letters facing +z, centred on x. */
  word(text,x,y,z,size,col,k=0){
    const u=size/5,W=(text.length*6-1)*u;
    [...text].forEach((ch,i)=>{const f=FONT[ch]||FONT[' '];
      for(let r=0;r<5;r++)for(let c=0;c<5;){if(f[r*5+c]!=='1'){c++;continue;}let e=c;while(e<5&&f[r*5+e]==='1')e++;
        const X=x-W/2+(i*6+c)*u,Y=y+(4-r)*u;this.face([[X,Y,z],[X+(e-c)*u,Y,z],[X+(e-c)*u,Y+u,z],[X,Y+u,z]],col,k,{id:0});c=e;}});
  }
  arrays(){return{position:new Float32Array(this.pos),normal:new Float32Array(this.nor),tint:new Uint8Array(this.col),meta:new Uint8Array(this.meta)};}
}
