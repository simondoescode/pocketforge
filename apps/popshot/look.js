// How the picture is finished: real reflections of the place you are in, a soft glow around bright things, and film-like colour.
// In the full look the game is drawn at a high brightness range first, then the glow and colour are added in one go. The fast look skips
// that and colours each thing as it is drawn. Both use the same colour curve, so they match.
import * as T from './vendor/three.js';

// A film curve that keeps hold of its colours. The plain one turns bright reds orange and bright blues pale.
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `
vec3 CustomToneMapping( vec3 color ) {
  vec3 film = ACESFilmicToneMapping( color ); float l = max( dot( color, vec3( .2126, .7152, .0722 ) ), 1e-4 );
  vec3 k = color / l * dot( ACESFilmicToneMapping( vec3( l ) ), vec3( .3333 ) ); float top = max( k.r, max( k.g, k.b ) ); k = mix( k / max( 1., top ), vec3( 1. ), clamp( ( top - 1. ) * .18, 0., .6 ) );
  return saturate( mix( film, k, .5 ) );
}`);

const FULL = 'varying vec2 q; void main(){ q = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const pass = (uniforms, fragmentShader, more) => new T.ShaderMaterial({ uniforms, vertexShader: FULL, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, ...more });
const LEVELS = 5;

export function makeLook(renderer) {
  const has = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const target = (w, h, samples = 0) => new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: T.HalfFloatType, samples, depthBuffer: samples > 0, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  let main = null, steps = [], W = 0, H = 0; const size = new T.Vector2();
  // Arm's "dual filter" blur: each step halves the picture, then each step back up softens it. Far cheaper than one wide blur.
  const down = pass({ t: { value: null }, px: { value: new T.Vector2() }, first: { value: 0 }, over: { value: .8 } }, `uniform sampler2D t; uniform vec2 px; uniform float first, over; varying vec2 q;
    vec3 g(vec2 o){ vec3 c = min(texture2D(t, q + o * px).rgb, vec3(24.)); if (first > .5) { float m = max(c.r, max(c.g, c.b)); c *= smoothstep(over, over * 3., m) / (1. + m * .12); } return c; }
    void main(){ gl_FragColor = vec4((g(vec2(0.)) * 4. + g(vec2(-1., -1.)) + g(vec2(1., -1.)) + g(vec2(-1., 1.)) + g(vec2(1., 1.))) / 8., 1.); }`);
  const up = pass({ t: { value: null }, px: { value: new T.Vector2() } }, `uniform sampler2D t; uniform vec2 px; varying vec2 q; vec3 g(float x, float y){ return texture2D(t, q + vec2(x, y) * px).rgb; }
    void main(){ gl_FragColor = vec4((g(-2., 0.) + g(2., 0.) + g(0., -2.) + g(0., 2.) + (g(-1., 1.) + g(1., 1.) + g(-1., -1.) + g(1., -1.)) * 2.) / 12. * .85, 1.); }`, { transparent: true, blending: T.AdditiveBlending });
  const end = pass({ t: { value: null }, b: { value: null }, glow: { value: .1 }, seed: { value: 0 }, edge: { value: .3 } }, `uniform sampler2D t, b; uniform float glow, seed, edge; varying vec2 q;
    void main(){ vec3 c = texture2D(t, q).rgb + texture2D(b, q).rgb * glow; vec2 e = q - .5; c *= 1. - edge * smoothstep(.12, .62, dot(e, e) * 1.25); gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy + seed, vec2(.06711056, .00583715)))) - .5) / 255.; }`, { toneMapped: true });
  const run = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(scene, cam); };
  const look = {
    able: has, full: false, over: .8, glow: .1,
    fit() {
      renderer.getDrawingBufferSize(size); if (!look.full) { look.free(); return; } if (main && W === size.x && H === size.y) return; look.free(); W = size.x; H = size.y;
      main = target(W, H, 4); for (let i = 1; i <= LEVELS; i++) steps.push(target(W / 2 ** i, H / 2 ** i));
    },
    free() { main?.dispose(); steps.forEach(s => s.dispose()); main = null; steps = []; },
    /** Draws each [scene, camera] over the last. */
    draw(list) {
      if (look.full && !main) look.fit();
      renderer.setRenderTarget(look.full ? main : null); renderer.clear(); list.forEach(([s, c], i) => { if (i) renderer.clearDepth(); renderer.render(s, c); });
      if (!look.full) return;
      down.uniforms.over.value = look.over; end.uniforms.glow.value = look.glow; const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
      let from = main; steps.forEach((s, i) => { down.uniforms.t.value = from.texture; down.uniforms.px.value.set(1 / from.width, 1 / from.height); down.uniforms.first.value = i ? 0 : 1; run(down, s); from = s; });
      for (let i = LEVELS - 1; i > 0; i--) { up.uniforms.t.value = steps[i].texture; up.uniforms.px.value.set(.5 / steps[i].width, .5 / steps[i].height); run(up, steps[i - 1]); }
      end.uniforms.t.value = main.texture; end.uniforms.b.value = steps[0].texture; end.uniforms.seed.value = (end.uniforms.seed.value + 5.588) % 100; run(end, null); renderer.shadowMap.autoUpdate = auto;
    },
    /** Gets every shader ready for the look in use. */
    async warm(list) { look.fit(); renderer.setRenderTarget(look.full ? main : null); await Promise.all(list.map(([s, c]) => renderer.compileAsync(s, c))).catch(() => {}); renderer.setRenderTarget(null); },
    /** A picture of the place in every direction, blurred in steps, for shiny things to reflect. */
    capture(s, at) { const g = new T.PMREMGenerator(renderer), rt = g.fromScene(s, 0, .1, 90, { size: 128, position: at }); g.dispose(); return rt; },
  };
  return look;
}
