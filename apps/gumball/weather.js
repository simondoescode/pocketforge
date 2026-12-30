// What falls from the sky: rain, snow, blown sand and embers. One draw: every speck lives in a box that travels with the camera, and the graphics
// chip works out where it is, so however much of it there is costs almost nothing.
import * as T from './vendor/three.js';
const N = 620, BOX = [34, 15, 34];
// way: how it moves, metres a second · long and wide: its size · much: the share of specks used
const KINDS = {
  rain: { way: [3, -27, 2], long: 1.5, wide: 0.055, tint: '#d8e6ff', k: 0.75, much: 1 }, snow: { way: [9, -5, -6], long: 0.24, wide: 0.17, tint: '#ffffff', k: 0.95, much: 0.9 },
  petal: { way: [6, -2.2, -5], long: 0.2, wide: 0.13, tint: '#ffc4da', k: 0.95, much: 0.4 }, sugar: { way: [2, -3, 2], long: 0.13, wide: 0.12, tint: '#ffe6f6', k: 0.95, much: 0.6 },
  sand: { way: [-15, -1.2, 7], long: 1.9, wide: 0.085, tint: '#ffcf96', k: 0.6, much: 0.6 }, ash: { way: [3, 2.6, -3], long: 0.26, wide: 0.19, tint: '#ff9a3a', k: 1, much: 0.45 },
};
export class Weather {
  constructor(scene) {
    const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1), a = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) a[i] = Math.random(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('a', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = 0; this.kind = ''; this.k = 0; this.now = null; this.off = [0, 0, 0];
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { off: { value: new T.Vector3() }, eye: { value: new T.Vector3() }, way: { value: new T.Vector3(0, -1, 0) }, size: { value: new T.Vector2() }, tint: { value: new T.Color() }, k: { value: 0 } }, transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: `attribute vec4 a;uniform vec3 off,eye,way;uniform vec2 size;varying vec2 u;varying float f;const vec3 B=vec3(${BOX.map(v => v.toFixed(1))});void main(){u=position.xy*2.;vec3 p=mod(a.xyz*B+off-eye,B)-B*.5;f=smoothstep(17.,11.,length(p.xz))*(.55+.45*a.w);vec4 v=viewMatrix*vec4(p+eye,1.);vec3 d=normalize((viewMatrix*vec4(way,0.)).xyz);
        v.xyz+=d*position.y*size.x*(.7+.6*a.w)+normalize(cross(d,v.xyz))*position.x*size.y;f*=smoothstep(-1.5,-4.,v.z);gl_Position=projectionMatrix*v;}`,
      fragmentShader: 'uniform vec3 tint;uniform float k;varying vec2 u;varying float f;void main(){float d=(1.-u.x*u.x)*(1.-u.y*u.y)*f*k;if(d<.01)discard;gl_FragColor=vec4(tint,d);\n#include <colorspace_fragment>\n}' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.visible = false; scene.add(this.mesh);
  }
  // `dir` and `v`: the way the car is going and how fast, because rain slants towards a moving car.
  update(dt, camera, dir, v, lite) {
    const want = KINDS[this.kind] || null; if (want !== this.now) { this.k = Math.max(0, this.k - dt * 1.2); if (this.k <= 0) this.now = want; } else this.k = Math.min(1, this.k + dt * 0.7); const q = this.now; this.mesh.visible = !!q && this.k > 0; if (!this.mesh.visible) return;
    const u = this.mesh.material.uniforms; q.way.forEach((w, i) => { this.off[i] = (this.off[i] + w * dt) % BOX[i]; }); u.off.value.set(...this.off); u.eye.value.set(camera.position.x + dir.x * 9, camera.position.y + dir.y * 9 - 1, camera.position.z + dir.z * 9); u.way.value.set(q.way[0] - dir.x * v * 0.45, q.way[1] - dir.y * v * 0.45, q.way[2] - dir.z * v * 0.45).normalize(); u.size.value.set(q.long, q.wide); u.tint.value.set(q.tint); u.k.value = q.k * this.k; this.mesh.geometry.instanceCount = Math.floor(N * q.much * (lite ? 0.55 : 1));
  }
}
