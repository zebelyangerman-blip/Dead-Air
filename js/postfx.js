/* Волна-9 — local single-pass finishing on the room and CCTV renderers. */
(function () {
'use strict';
const DE = window.DE;

// Horizontal roll and the cubic distortion curve adapted from Felix Turner's
// BadTVShader, MIT. See lib/BAD-TV-LICENSE.txt. The noise below is original.
const fragment = `
uniform sampler2D frame;
uniform vec2 pixel;
uniform float clock;
uniform float threat;
uniform float distortion;
uniform float bloom;
uniform float inversion;
uniform float heat;
uniform float crt;
varying vec2 coord;

float hash(vec2 p) {
  vec3 x = fract(vec3(p.xyx) * .1031);
  x += dot(x, x.yzx + 33.33);
  return fract((x.x + x.y) * x.z);
}
float smoothNoise(float x) {
  float f = fract(x);
  return mix(hash(vec2(floor(x), 9.0)), hash(vec2(floor(x) + 1.0, 9.0)), f * f * (3.0 - 2.0 * f)) * 2.0 - 1.0;
}
vec3 highlight(vec2 p) {
  return max(vec3(0.0), texture2D(frame, p).rgb - vec3(.73));
}
void main() {
  vec2 radial = (coord - .5) * 2.0;
  float radius = dot(radial, radial);
  vec2 p = coord + radial * radius * .012 * crt;
  float strength = abs(distortion);
  if (distortion < 0.0) {
    float chew = smoothstep(.22, .91, smoothNoise(p.x * 3.0 + clock * 7.0));
    p.y = fract(p.y + chew * (p.y * .76 + .18) * strength);
  }
  float ty = p.y - clock * .39;
  float offset = smoothNoise(ty * 3.0) * .52 * strength;
  offset = offset * offset * offset + smoothNoise(ty * 50.0) * .016 * strength;
  float roll = (.014 * sin(clock * .83) + (fract(clock * .39) - .5) * .17 * strength) * strength;
  p = mix(p, vec2(fract(p.x + offset), fract(p.y - roll)), step(.001, strength));
  float rgb = (.00055 + threat * .0019 + strength * .010 + inversion * .0029) * (.25 + radius * .75);
  rgb += inversion * abs(smoothNoise(floor(p.y * 49.0) + floor(clock * 21.0))) * .008;
  vec2 spread = vec2(rgb, rgb * radial.y * .34);
  vec3 col = texture2D(frame, p).rgb;
  col.r = texture2D(frame, p + spread).r;
  col.b = texture2D(frame, p - spread).b;
  float edgeHeat = smoothstep(.30, 1.50, radius) * heat;
  if (edgeHeat > .012) {
    vec2 blur = radial * pixel * (2.0 + 4.0 * edgeHeat);
    vec3 haze = texture2D(frame, p + blur).rgb + texture2D(frame, p - blur).rgb;
    col = mix(col, haze * .5, edgeHeat * .73);
  }
  if (bloom > .001) {
    vec2 d = pixel * (3.5 + 6.0 * bloom);
    vec3 halo = highlight(p + vec2(d.x, d.y)) + highlight(p + vec2(-d.x, d.y));
    halo += highlight(p + vec2(d.x, -d.y)) + highlight(p - d);
    col += halo * bloom * .29;
  }
  gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
  #include <tonemapping_fragment>
  float noise = hash(gl_FragCoord.xy + vec2(floor(clock * 53.0), floor(clock * 29.0))) - .5;
  float scan = .975 + .025 * sin(p.y * 1190.0);
  if (crt > .0) {
    vec3 linear = gl_FragColor.rgb;
    float red = smoothstep(.038, .16, linear.r - max(linear.g, linear.b));
    float mono = dot(linear, vec3(.2126, .7152, .0722));
    vec3 phosphor = mono * vec3(.91, 1.04, 1.01);
    vec3 channel = mix(linear, phosphor, .70 * (1.0 - red));
    gl_FragColor.rgb = pow(max(vec3(0.0), channel - .0009), vec3(.91));
  }
  float breath = .74 + sin(clock * 4.1) * .19;
  float vignette = 1.0 - smoothstep(.14, 1.84, radius) * (.15 + threat * .48 + crt * .13);
  vignette *= 1.0 - edgeHeat * breath * .58;
  gl_FragColor.rgb *= vignette * mix(1.0, scan, crt);
  if (inversion > .0) {
    float original = dot(gl_FragColor.rgb, vec3(.2126, .7152, .0722));
    float silver = smoothstep(.045, .43, original);
    // Invert density inside exposed shapes. The unexposed frame stays black.
    float density = silver * (.10 + .35 * (1.0 - original));
    vec3 negative = vec3(.70, .88, 1.0) * density * (1.0 - smoothstep(.25, 1.40, radius));
    negative += max(vec3(0.0), gl_FragColor.rgb - .53) * 1.13;
    gl_FragColor.rgb = mix(gl_FragColor.rgb, negative, inversion);
  }
  if (crt > .0 && (p.x < .0 || p.x > 1.0 || p.y < .0 || p.y > 1.0)) gl_FragColor.rgb *= .11;
  gl_FragColor.rgb = clamp(gl_FragColor.rgb, 0.0, 1.0);
  #include <colorspace_fragment>
  gl_FragColor.rgb += noise * (.011 + crt * .019 + strength * .048) * mix(1.0, .33, inversion);
}`;

DE.PostFX = {
  create(renderer, options = {}) {
    const T = window.THREE;
    const size = new T.Vector2();
    let target = null, disposed = false, valid = false;
    const uniforms = {
      frame: {value: null}, pixel: {value: new T.Vector2(1, 1)},
      clock: {value: 0}, threat: {value: 0}, distortion: {value: 0},
      bloom: {value: 0}, inversion: {value: 0}, heat: {value: 0}, crt: {value: options.crt ? 1 : 0},
    };
    const pass = new T.ShaderMaterial({
      uniforms, fragmentShader: fragment, depthWrite: false, depthTest: false,
      vertexShader: `
        varying vec2 coord;
        void main() {
          coord = position.xy * .5 + .5;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }`,
    });
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0], 3));
    const triangle = new T.Mesh(geometry, pass);
    triangle.frustumCulled = false;
    const finishing = new T.Scene(), screen = new T.Camera();
    finishing.add(triangle);
    const invalidate = () => {valid = false;};
    renderer.domElement.addEventListener('webglcontextlost', invalidate);
    renderer.domElement.addEventListener('webglcontextrestored', invalidate);
    function resize() {
      if (disposed || !target) return;
      renderer.getDrawingBufferSize(size);
      if (target.width !== size.x || target.height !== size.y) {
        target.setSize(size.x, size.y);
        uniforms.pixel.value.set(1 / size.x, 1 / size.y);
        valid = false;
      }
    }
    function prepareTarget() {
      if (!target) {
        const type = renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType;
        target = new T.WebGLRenderTarget(1, 1, {type, depthBuffer: true, stencilBuffer: false});
        uniforms.frame.value = target.texture;
      }
      resize();
    }
    return {
      resize,
      async compile(scene, camera) {
        if (disposed || renderer.getContext().isContextLost()) return;
        prepareTarget();
        const restore = renderer.getRenderTarget();
        let scenePrograms;
        try {
          renderer.setRenderTarget(target);
          scenePrograms = renderer.compileAsync(scene, camera);
        } finally {
          renderer.setRenderTarget(restore);
        }
        await Promise.all([scenePrograms, renderer.compileAsync(finishing, screen)]);
      },
      render(scene, camera, state = {}) {
        if (disposed || renderer.getContext().isContextLost()) return;
        if (DE.safeMode || ((state.tier ?? DE.quality?.tier ?? 1) === 0 && !options.crt && !state.invert && !state.heat)) {
          valid = false;
          if (target) {target.dispose(); target = null; uniforms.frame.value = null;}
          renderer.render(scene, camera);
          return;
        }
        prepareTarget();
        const restore = renderer.getRenderTarget();
        if (!state.freeze || !valid) {
          try {
            renderer.setRenderTarget(target);
            renderer.render(scene, camera);
            valid = true;
          } finally {
            renderer.setRenderTarget(restore);
          }
        }
        uniforms.clock.value = state.time || 0;
        uniforms.threat.value = state.threat || 0;
        uniforms.distortion.value = state.glitch || 0;
        uniforms.bloom.value = state.bloom ?? (options.crt ? .10 : .24);
        uniforms.inversion.value = state.invert || 0;
        uniforms.heat.value = state.heat || 0;
        renderer.render(finishing, screen);
      },
      dispose() {
        disposed = true;
        renderer.domElement.removeEventListener('webglcontextlost', invalidate);
        renderer.domElement.removeEventListener('webglcontextrestored', invalidate);
        target?.dispose();
        geometry.dispose();
        pass.dispose();
      },
    };
  },
};
})();
