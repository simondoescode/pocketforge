// How the picture is finished: real reflections of the place you are in, a soft glow around bright things, and film-like colour.
// In the full look the game is drawn at a high brightness range first, then the glow and colour are added in one go. The fast look skips
// that and colours each thing as it is drawn. Both use the same colour curve and the same grade, so they match.
import * as T from './vendor/three.js';

/** The mood of each place: tint of the dark parts, tint of the bright parts, how colourful, how much contrast. */
export const GRADE = { sun: [[.93, .99, 1.08], [1.035, 1., .955], 1.07, .16], pier: [[.9, .99, 1.1], [1.045, 1., .93], 1.1, .14], cellar: [[.93, 1., 1.06], [1.05, 1., .93], 1.06, .18] };
const MOODS = Object.values(GRADE), v3 = a => `vec3(${a.map(n => n.toFixed(3)).join(', ')})`;
const GRADING = `vec3 graded( vec3 g, vec3 low, vec3 high, vec2 mood ) { float y = dot( g, vec3( .2126, .7152, .0722 ) ); g = max( vec3( 0. ), mix( vec3( y ), g, mood.x ) ) * mix( low, high, smoothstep( .0, .45, y ) ); vec3 s = sqrt( clamp( g, 0., 1. ) ); s = mix( s, s * s * ( 3. - 2. * s ), mood.y ); return s * s; }`;
// In the fast look every shader needs to know the mood, and the exposure is the one number they all get. So it carries the mood too, in steps of 64: which one (from 1), plus 4 for each fifteenth of the colour that is left.
const packed = (exposure, grade, pale) => exposure + 64 * (MOODS.indexOf(grade) + 1 + 4 * Math.round(Math.min(1, Math.max(0, pale)) * 15));
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replaceAll('toneMappingExposure', 'exposed()').replace('uniform float exposed();', `uniform highp float toneMappingExposure;
float exposed() { return mod( toneMappingExposure, 64. ); }
${GRADING}
vec3 moody( vec3 c ) { int n = int( toneMappingExposure / 64. ), k = n % 4; if ( k == 0 ) return c; float pale = float( n / 4 ) / 15.;
${MOODS.map((m, i) => `  if ( k == ${i + 1} ) return graded( c, ${v3(m[0])}, ${v3(m[1])}, vec2( ${m[2].toFixed(3)} * pale, ${m[3].toFixed(3)} ) );`).join('\n')}
  return c; }`);

// A film curve that keeps hold of its colours. The plain one turns bright reds orange and bright blues pale.
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `
vec3 CustomToneMapping( vec3 color ) {
  vec3 film = ACESFilmicToneMapping( color ); float l = max( dot( color, vec3( .2126, .7152, .0722 ) ), 1e-4 );
  vec3 k = color / l * dot( ACESFilmicToneMapping( vec3( l ) ), vec3( .3333 ) ); float top = max( k.r, max( k.g, k.b ) ); k = mix( k / max( 1., top ), vec3( 1. ), clamp( ( top - 1. ) * .18, 0., .6 ) );
  return moody( saturate( mix( film, k, .5 ) ) );
}`);

// A light that is off, or behind a surface, or wholly blocked, costs nothing. The muzzle flash is one of these nearly all of the time.
T.ShaderChunk.lights_fragment_begin = T.ShaderChunk.lights_fragment_begin.replaceAll('RE_Direct( directLight,', 'if ( directLight.visible && max( directLight.color.r, directLight.color.g ) > 0. ) RE_Direct( directLight,').replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.visible = dot( geometryNormal, directLight.direction ) > 0.;');
/** For things whose soft light is worked out ahead of time: leaves out the live version, which would only be thrown away. */
export const baked = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', T.ShaderChunk.lights_fragment_maps.replace('irradiance += getIBLIrradiance( geometryNormal );', '')); };

// The light look, for weak tablets, where every dot on the screen has to be cheap. Shiny things still reflect the room, by one blurred lookup, but bumps, fine noise and
// soft shadow edges are left out. All of it hangs on one word, PLAIN, that every lit material gets while that look is in use.
{ const C = T.ShaderChunk, edit = (k, ...pairs) => { for (const [a, b] of pairs) { if (typeof a === 'string' ? !C[k].includes(a) : !a.test(C[k])) throw new Error('Three.js has changed: ' + k); C[k] = C[k].replace(a, b); } }, either = (plain, rich) => `\n#ifdef PLAIN\n${plain}\n#else\n${rich}\n#endif\n`;
  const body = (name, plain) => edit('lights_physical_pars_fragment', [new RegExp(`(void ${name}\\([^{]*\\{)([^]*?)(\\n\\})`), (_, a, b, c) => a + either(plain, b) + c]);
  C.normal_fragment_maps = either('', C.normal_fragment_maps);
  edit('roughnessmap_fragment', ['#ifdef USE_ROUGHNESSMAP', '#if defined( PLAIN ) && defined( EVEN )\nroughnessFactor = EVEN;\n#elif defined( USE_ROUGHNESSMAP )']);
  edit('lights_physical_fragment', [/vec3 dxy = [^]*?dxy\.z \);/, a => either('float geometryRoughness = 0.;', a)]);
  edit('lights_fragment_begin', ['#ifdef STANDARD', '#if defined( STANDARD ) && ! defined( PLAIN )']);
  edit('lights_fragment_maps', ['#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )', '#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular ) && ! ( defined( PLAIN ) && defined( MATT ) )']);
  body('RE_Direct_Physical', `float lit = saturate( dot( geometryNormal, directLight.direction ) ), p = exp2( 1. + 7. * ( 1. - material.roughness ) ); vec3 got = lit * directLight.color;
    reflectedLight.directSpecular += got * material.specularColorBlended * pow( saturate( dot( geometryNormal, normalize( directLight.direction + geometryViewDir ) ) ), p ) * ( p + 2. ) * .04; reflectedLight.directDiffuse += got * RECIPROCAL_PI * material.diffuseContribution;`);
  body('RE_IndirectDiffuse_Physical', 'reflectedLight.indirectDiffuse += irradiance * RECIPROCAL_PI * material.diffuseContribution;');
  body('RE_IndirectSpecular_Physical', 'float f = 1. - saturate( dot( geometryNormal, geometryViewDir ) ); f *= f; f *= f; reflectedLight.indirectSpecular += radiance * ( material.specularColorBlended * ( 1. - .3 * material.roughness ) + f * .5 * ( 1. - material.roughness ) );');
  edit('shadowmap_pars_fragment', [/vec2 texelSize = vec2\( 1\.0 \) \/ shadowMapSize;[^]*?\) \* 0\.2;/, a => either('shadow = texture( shadowMap, shadowCoord.xyz );', a)]);
  edit('tonemapping_pars_fragment', [/vec3 film = ACESFilmic[^]*?k, \.5 \) \) \);/, a => either('return moody( ACESFilmicToneMapping( color ) );', a)]);
}
/** Every lit material there is, so that they can all change together, also those not on show. */
const every = []; let plain = false;
Object.defineProperty(T.MeshStandardMaterial.prototype, 'defines', { configurable: true, get() { const d = this.given; if (d) { if (plain) d.PLAIN = ''; else delete d.PLAIN; } return d; }, set(d) { if (!this.given) every.push(new WeakRef(this)); this.given = d; } });
function plainly(on) { if (plain === on) return; plain = on; for (let i = every.length; i--;) { const m = every[i].deref(); if (m) m.needsUpdate = true; else every.splice(i, 1); } }

const FULL = 'varying vec2 q; void main(){ q = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const pass = (uniforms, fragmentShader, more) => new T.ShaderMaterial({ uniforms, vertexShader: FULL, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, ...more });
const LEVELS = 5;
/** Runs `fn` with this camera's depth pressed into a sliver at the very front, so that what it sees lies over everything else without wiping the depth in between. */
const front = (c, fn) => { const e = c.projectionMatrix.elements, was = e.slice(), k = .05; for (let i = 2; i < 16; i += 4) e[i] = e[i] * k - e[i + 1] * (1 - k); fn(); for (let i = 0; i < 16; i++) e[i] = was[i]; };

export function makeLook(renderer) {
  const has = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  const slim = renderer.extensions.has('EXT_color_buffer_float');
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const target = (w, h, samples = 0) => {
    // Half the memory of the usual bright-range format, which on a phone is most of the cost of a picture like this.
    const t = new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { ...(slim ? { format: T.RGBFormat, type: T.UnsignedInt101111Type, internalFormat: 'R11F_G11F_B10F' } : { type: T.HalfFloatType }), samples, depthBuffer: samples > 0, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); return t; };
  let main = null, steps = [], W = 0, H = 0; const size = new T.Vector2();
  // Arm's "dual filter" blur: each step halves the picture, then each step back up softens it. Far cheaper than one wide blur.
  const down = pass({ t: { value: null }, px: { value: new T.Vector2() }, first: { value: 0 }, over: { value: .8 } }, `uniform sampler2D t; uniform vec2 px; uniform float first, over; varying vec2 q;
    vec3 g(vec2 o){ vec3 c = min(texture2D(t, q + o * px).rgb, vec3(24.)); if (first > .5) { float m = max(c.r, max(c.g, c.b)); c *= smoothstep(over, over * 3., m) / (1. + m * .12); } return c; }
    void main(){ gl_FragColor = vec4((g(vec2(0.)) * 4. + g(vec2(-1., -1.)) + g(vec2(1., -1.)) + g(vec2(-1., 1.)) + g(vec2(1., 1.))) / 8., 1.); }`);
  const up = pass({ t: { value: null }, px: { value: new T.Vector2() } }, `uniform sampler2D t; uniform vec2 px; varying vec2 q; vec3 g(float x, float y){ return texture2D(t, q + vec2(x, y) * px).rgb; }
    void main(){ gl_FragColor = vec4((g(-2., 0.) + g(2., 0.) + g(0., -2.) + g(0., 2.) + (g(-1., 1.) + g(1., 1.) + g(-1., -1.) + g(1., -1.)) * 2.) / 12. * .85, 1.); }`, { transparent: true, blending: T.AdditiveBlending });
  const end = pass({ t: { value: null }, b: { value: null }, glow: { value: .1 }, seed: { value: 0 }, edge: { value: .3 }, px: { value: new T.Vector2() }, low: { value: new T.Vector3() }, high: { value: new T.Vector3() }, mood: { value: new T.Vector2() } }, `uniform sampler2D t, b; uniform float glow, seed, edge; uniform vec2 px, mood; uniform vec3 low, high; varying vec2 q;
    // Brightness as the eye will get it, so a lamp against a dark wall counts as one edge and not as a hundred.
    float eye(vec3 c){ float y = dot(c, vec3(.3, .59, .11)); return y / (y + .4); } vec4 tap(vec2 o){ vec3 c = texture2D(t, q + o).rgb; float k = 1. / (1. + dot(c, vec3(1.2))); return vec4(c * k, k); }
    // Steps along an edge are smoothed along it. Everywhere else the picture is made a little crisper.
    vec3 tidy(){ vec3 m = texture2D(t, q).rgb, a = texture2D(t, q + vec2(-.75, -.75) * px).rgb, b2 = texture2D(t, q + vec2(.75, -.75) * px).rgb, c = texture2D(t, q + vec2(-.75, .75) * px).rgb, d = texture2D(t, q + vec2(.75, .75) * px).rgb; float ym = eye(m), ya = eye(a), yb = eye(b2), yc = eye(c), yd = eye(d), lo = min(ym, min(min(ya, yb), min(yc, yd))), hi = max(ym, max(max(ya, yb), max(yc, yd)));
      if (hi - lo < max(.05, hi * .16)) { vec3 s = m + (m - (a + b2 + c + d) * .25) * .4; return max(s, m * .7); }
      vec2 r = vec2(yc + yd - ya - yb, ya + yc - yb - yd); r = clamp(r / (min(abs(r.x), abs(r.y)) + max((ya + yb + yc + yd) * .03, .008)), -6., 6.) * px; vec4 n = tap(r * -.1667) + tap(r * .1667), w = n * .5 + (tap(r * -.5) + tap(r * .5)) * .5; vec3 near = n.rgb / n.a, wide = w.rgb / w.a; float y = eye(wide); return y < lo || y > hi ? near : wide; }
    void main(){ vec3 c = tidy() + texture2D(b, q).rgb * glow; vec2 e = q - .5; c *= 1. - edge * smoothstep(.12, .62, dot(e, e) * 1.25); gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    gl_FragColor.rgb = graded(gl_FragColor.rgb, low, high, mood);
    #include <colorspace_fragment>
    gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy + seed, vec2(.06711056, .00583715)))) - .5) / 255.; }`, { toneMapped: true });
  // Three.js finishes off the picture after every scene, smoothing its edges and then throwing the working copy away. Here three scenes share one picture, so that has to wait for the last.
  const gl = renderer.getContext(), wait = () => {}, hold = on => { if (on && look.full) gl.blitFramebuffer = gl.invalidateFramebuffer = wait; else { delete gl.blitFramebuffer; delete gl.invalidateFramebuffer; } };
  const run = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(scene, cam); };
  renderer.info.autoReset = false;
  const look = {
    able: has, full: false, light: false, plainly, pale: 1, over: .8, glow: .1, grade: GRADE.pier,
    fit() {
      renderer.getDrawingBufferSize(size); if (!look.full) { look.free(); return; } if (main && W === size.x && H === size.y) return; look.free(); W = size.x; H = size.y;
      main = target(W, H, 4); for (let i = 1; i <= LEVELS; i++) steps.push(target(W / 2 ** i, H / 2 ** i));
    },
    free() { main?.dispose(); steps.forEach(s => s.dispose()); main = null; steps = []; },
    /** Draws the place, [scene, camera], with what is in your hands over it. The solid parts of that go first, so that nothing behind them is worked out for no reason. */
    draw(a, hand) { const e = renderer.toneMappingExposure; if (!look.full) renderer.toneMappingExposure = packed(e, look.grade, look.pale); try { look.paint(a, hand); } finally { renderer.toneMappingExposure = e; } },
    paint([s, c], hand) {
      if (look.full && !main) look.fit();
      renderer.setRenderTarget(look.full ? main : null); renderer.clear(); renderer.info.reset();
      if (hand) { const [hs, hc] = hand; hs.traverse(o => { if (o.isLight) o.layers.enable(3); else if (o.material) o.layers.set(o.material.transparent ? 3 : 0); }); hold(true); front(hc, () => { renderer.render(hs, hc); }); renderer.render(s, c); hold(false); hc.layers.set(3); front(hc, () => { renderer.render(hs, hc); }); hc.layers.set(0); } else renderer.render(s, c);
      if (!look.full) return;
      down.uniforms.over.value = look.over; end.uniforms.glow.value = look.glow; const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
      let from = main; steps.forEach((s, i) => { down.uniforms.t.value = from.texture; down.uniforms.px.value.set(1 / from.width, 1 / from.height); down.uniforms.first.value = i ? 0 : 1; run(down, s); from = s; });
      for (let i = LEVELS - 1; i > 0; i--) { up.uniforms.t.value = steps[i].texture; up.uniforms.px.value.set(.5 / steps[i].width, .5 / steps[i].height); run(up, steps[i - 1]); }
      end.uniforms.t.value = main.texture; end.uniforms.b.value = steps[0].texture; end.uniforms.seed.value = (end.uniforms.seed.value + 5.588) % 100; end.uniforms.px.value.set(1 / W, 1 / H); const g = look.grade; end.uniforms.low.value.set(...g[0]); end.uniforms.high.value.set(...g[1]); end.uniforms.mood.value.set(g[2] * look.pale, g[3]); run(end, null); renderer.shadowMap.autoUpdate = auto;
    },
    /** Gets every shader ready for the look in use. */
    async warm(list) { look.fit(); renderer.setRenderTarget(look.full ? main : null); await Promise.all(list.map(([s, c]) => renderer.compileAsync(s, c))).catch(() => {}); renderer.setRenderTarget(null); },
    /** A picture of the place in every direction, blurred in steps, for shiny things to reflect. */
    capture(s, at) { const g = new T.PMREMGenerator(renderer), rt = g.fromScene(s, 0, .1, 90, { size: 128, position: at }); g.dispose(); return rt; },
  };
  return look;
}
