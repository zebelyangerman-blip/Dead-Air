/* Волна-9 — physical CCTV sets, lit and photographed through fixed security cameras. */
(function () {
'use strict';
const DE = window.DE, K = DE._C;
const TAU = Math.PI * 2;
const ventRibX = 1.795, ventRibZ = i => 2.89 - i * 1.63;

K.createFeeds = function () {
  const T = window.THREE;
  if (!T || !T.WebGLRenderer) return null;
  const source = document.createElement('canvas');
  const options = {canvas: source, antialias: false, alpha: false, powerPreference: 'low-power', depth: true, stencil: false};
  const gl = source.getContext('webgl2', options);
  if (!gl) return null;
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const software = debug && /swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
  const renderer = new T.WebGLRenderer({...options, context: gl});
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = !software;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const post = DE.PostFX?.create(renderer, {crt:true});
  const safe = new URLSearchParams(location.search).get('safe') === '1';
  let lost = false, size = 0, detailWarmGeneration=0, warmedTextures=new WeakSet();
  const choices = [];
  source.addEventListener('webglcontextlost', event => {event.preventDefault(); lost = true; detailWarmGeneration++;});
  source.addEventListener('webglcontextrestored', () => {
    lost = false; warmedTextures=new WeakSet();
    for (const scene of choices) if (scene) scene.shadowAt = -1;
    warmDetail();
  });

  const materials = new Map(), maps = new Map();
  const cube = new T.BoxGeometry(1, 1, 1);
  const pipe = new T.CylinderGeometry(1, 1, 1, 12);
  const cone = new T.CylinderGeometry(1, .32, 1, 16, 1, true);
  const ball = new T.SphereGeometry(1, 16, 8);
  const ring = new T.TorusGeometry(1, .075, 5, 26);
  const plane = new T.PlaneGeometry(1, 1);
  const yAxis = new T.Vector3(0, 1, 0), dummy = new T.Object3D();
  const direct = new T.Vector3(), midpoint = new T.Vector3();
  const scratchColor = new T.Color();
  let seed = 3481996;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function canvas(w, h, paint) {
    const image = document.createElement('canvas');
    image.width = w; image.height = h;
    paint(image.getContext('2d'), w, h);
    return image;
  }
  function tex(image) {
    const texture = new T.CanvasTexture(image);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return texture;
  }
  function solid(color, roughness = .8, metalness = .08) {
    const key = [color, roughness, metalness].join('/');
    if (!materials.has(key)) materials.set(key, new T.MeshStandardMaterial({color, roughness, metalness}));
    return materials.get(key);
  }
  function worn(color, mode = 'paint', sheen) {
    const key = [color, mode, sheen].join('/');
    if (materials.has(key)) return materials.get(key);
    if (!maps.has(mode)) {
      const image = canvas(256, 256, (x, w, h) => {
        x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, w, h);
        for (let i = 0; i < 3600; i++) {
          const d = (120 + rand() * 130) | 0;
          x.fillStyle = `rgba(${d},${d},${d},${.08 + rand() * .18})`;
          const u = rand() * w, v = rand() * h;
          x.fillRect(u, v, mode === 'metal' ? 2 + rand() * 17 : .5 + rand() * 4, .5 + rand() * (mode === 'cloth' ? 8 : 3));
        }
        for (let i = 0; i < 40; i++) {
          const u = rand() * w, v = rand() * h, r = 2 + rand() * 25;
          const dust = x.createRadialGradient(u, v, 0, u, v, r);
          dust.addColorStop(0, i % 2 ? '#20202036' : '#ffffff5c');
          dust.addColorStop(1, '#77777700');
          x.fillStyle = dust; x.fillRect(u - r, v - r, r * 2, r * 2);
        }
        if (mode === 'cloth') {
          for (let i = 0; i < w; i += 4) {
            x.fillStyle = '#72727248'; x.fillRect(i, 0, 1, h);
            x.fillStyle = '#ffffff36'; x.fillRect(i + 1, 0, 1, h);
          }
        }
      });
      maps.set(mode, tex(image));
    }
    const m = new T.MeshStandardMaterial({color, map: maps.get(mode), roughness: sheen ?? (mode === 'metal' ? .54 : .87), metalness: mode === 'metal' ? .35 : .04});
    materials.set(key, m);
    return m;
  }
  function bright(color, intensity = 1) {
    return new T.MeshStandardMaterial({color, emissive: color, emissiveIntensity: intensity, roughness: .65});
  }
  function unlit(color) {return new T.MeshBasicMaterial({color});}
  const iron = worn(0x303b42, 'metal'), black = worn(0x22292c), rust = worn(0x88533b, 'metal');
  const silver = worn(0x8b9994, 'metal'), cream = worn(0xaca48b), brass = worn(0x988250, 'metal');
  const nickel = worn(0x8b9994, 'metal', .38), pipeSteel = worn(0x45534e, 'metal', .43);
  const reelAlloy = worn(0xb0a98d, 'metal', .40), ventRails = worn(0x747d74, 'metal', .39);
  const wood = worn(0x705447, 'cloth'), rubber = solid(0x161c1d, .93);
  function mesh(parent, geometry, material, x, y, z, sx = 1, sy = 1, sz = 1) {
    const shape = new T.Mesh(geometry, material);
    shape.position.set(x, y, z); shape.scale.set(sx, sy, sz);
    parent.add(shape);
    return shape;
  }
  function box(parent, material, w, h, d, x, y, z) {return mesh(parent, cube, material, x, y, z, w, h, d);}
  function operatorChair(parent, x, y, z, yaw, color = 0x344449) {
    const chair = group(parent, x, y, z, yaw), upholstery = worn(color, 'cloth');
    mesh(chair, ball, upholstery, 0, .482, 0, .335, .084, .31);
    mesh(chair, ball, upholstery, 0, .865, -.245, .31, .41, .086).rotation.x = -.14;
    rod(chair, iron, .035, [0,.46,-.24], [0,.95,-.30]);
    rod(chair, silver, .044, [0,.12,0], [0,.42,0]);
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5, u = Math.cos(a) * .36, v = Math.sin(a) * .36;
      rod(chair, iron, .028, [0,.16,0], [u,.062,v]);
      mesh(chair, ball, rubber, u,.051,v,.059,.052,.062);
    }
    shadow(chair,0,0,0,1.11,.95);
    return chair;
  }
  function rod(parent, material, r, a, b) {
    const o = new T.Vector3(...a), p = new T.Vector3(...b);
    direct.subVectors(p, o); midpoint.addVectors(o, p).multiplyScalar(.5);
    const shape = mesh(parent, pipe, material, midpoint.x, midpoint.y, midpoint.z, r, direct.length(), r);
    shape.quaternion.setFromUnitVectors(yAxis, direct.normalize());
    return shape;
  }
  function circle(parent, material, r, depth, x, y, z) {
    const shape = mesh(parent, pipe, material, x, y, z, r, depth, r);
    shape.rotation.x = Math.PI / 2;
    return shape;
  }
  function group(parent, x, y, z, yaw = 0) {
    const g = new T.Group();
    g.position.set(x, y, z); g.rotation.y = yaw; parent.add(g);
    return g;
  }
  function array(parent, geo, material, entries) {
    if (!entries.length) return;
    const batch = new T.InstancedMesh(geo, material, entries.length);
    entries.forEach(([x, y, z, sx, sy, sz, color = null], i) => {
      dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
      batch.setMatrixAt(i, dummy.matrix);
      if (color !== null) batch.setColorAt(i, scratchColor.set(color));
    });
    parent.add(batch);
    return batch;
  }
  function batchScenery(scene, moving) {
    scene.updateMatrixWorld(true);
    const buckets = new Map();
    scene.traverse(node => {
      if (!node.isMesh || node.isInstancedMesh || node.material.transparent || moving.some(root => root.getObjectById(node.id))) return;
      const key = `${node.geometry.id}/${node.material.id}`;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(node);
    });
    for (const pieces of buckets.values()) {
      if (pieces.length < 3) continue;
      const batch = new T.InstancedMesh(pieces[0].geometry, pieces[0].material, pieces.length);
      pieces.forEach((piece, i) => {batch.setMatrixAt(i, piece.matrixWorld);piece.removeFromParent();});
      scene.add(batch);
    }
  }

  function sign(parent, x, y, z, w, h, lines, options = {}) {
    const fg = options.fg || '#d8d3ba', bg = options.bg || '#283739';
    const map = tex(canvas(512, 256, (g, W, H) => {
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.strokeStyle = fg; g.globalAlpha = .52; g.lineWidth = 3; g.strokeRect(11, 11, W - 22, H - 22);
      g.globalAlpha = 1; g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      const step = H / (lines.length + .85);
      lines.forEach((line, i) => {
        g.font = `bold ${i === 0 ? .78 * step : .49 * step}px Arial`;
        g.fillText(line, W * .5, step * (.94 + i), W * .88);
      });
      for (let i = 0; i < 320; i++) {
        g.globalAlpha = rand() * .16;
        g.fillStyle = i % 2 ? '#0c1615' : '#edd1a8';
        g.fillRect(rand() * W, rand() * H, rand() * 5 + 1, 1 + rand() * 3);
      }
    }));
    const material = options.lit ? new T.MeshBasicMaterial({map, toneMapped: false}) : new T.MeshStandardMaterial({map, roughness: .76});
    const p = mesh(parent, plane, material, x, y, z, w, h, 1);
    p.rotation.y = options.yaw || 0;
    return p;
  }
  const diffuse = canvas(128, 128, (x, w, h) => {
    const glow = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    glow.addColorStop(0, '#ffffffcd'); glow.addColorStop(.24, '#ffffff86');
    glow.addColorStop(.53, '#ffffff33'); glow.addColorStop(1, '#ffffff00');
    x.fillStyle = glow; x.fillRect(0, 0, w, h);
  });
  const falloff = tex(diffuse);
  function shadow(parent, x, y, z, w, d, opacity = .61) {
    const m = new T.MeshBasicMaterial({map: falloff, color: 0x05090c, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2});
    const o = mesh(parent, plane, m, x, y + .007, z, w, d, 1);
    o.rotation.x = -Math.PI / 2;
    return o;
  }
  function glow(parent, color, opacity, x, y, z, w, h) {
    if (safe) return;
    const m = new T.SpriteMaterial({color, opacity, depthWrite: false, map: falloff, blending: T.AdditiveBlending, toneMapped: false});
    const s = new T.Sprite(m);
    s.position.set(x, y, z); s.scale.set(w, h, 1); parent.add(s);
  }
  function point(parent, color, intensity, x, y, z, distance = 10) {
    const light = new T.PointLight(color, intensity, distance, 2);
    light.position.set(x, y, z); parent.add(light);
    return light;
  }
  function fitting(parent, x, y, z, w, color, live = false) {
    box(parent, iron, w + .19, .13, .26, x, y, z);
    const lens = live ? bright(color, .44) : worn(0x61645b, 'metal');
    box(parent, lens, w, .07, .11, x, y - .084, z + .013);
    if (live) {
      glow(parent, color, .072, x, y - .085, z + .09, w * 1.6, .42);
      (parent.userData.emitters ||= []).push({lens, level:.44});
    }
  }
  function road(w, d, a, b, type) {
    const texture = tex(canvas(256, 256, (g, W, H) => {
      g.fillStyle = a; g.fillRect(0, 0, W, H);
      if (type === 'tiles') {g.fillStyle = b; g.fillRect(1, 1, 126, 126); g.fillRect(129, 129, 126, 126);}
      else {g.fillStyle = b; g.fillRect(0, 0, 2, H); g.fillRect(0, 0, W, 2);}
      for (let i = 0; i < 6100; i++) {
        const v = i % 2 ? 0 : 210;
        g.fillStyle = `rgba(${v},${v},${v},${rand() * .23})`;
        g.fillRect(rand() * W, rand() * H, .5 + rand() * 3, .5 + rand() * 2);
      }
      g.strokeStyle = '#c1ccbf35'; g.lineWidth = 2.5; g.strokeRect(1, 1, 126, 126); g.strokeRect(129, 129, 126, 126);
    }));
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.repeat.set(Math.max(1, w / 1.7), Math.max(1, d / 1.7));
    return new T.MeshStandardMaterial({map: texture, roughness: .66});
  }
  function shell(scene, dims, colors, type = 'tiles') {
    const [w, h, d, rear] = dims, mid = rear + d / 2;
    const paint = worn(colors[0]), lower = worn(colors[1]);
    const floor = mesh(scene, plane, road(w, d, colors[2], colors[3], type), 0, 0, mid, w, d, 1);
    floor.rotation.x = -Math.PI / 2;
    box(scene, paint, w + .18, h, .15, 0, h / 2, rear - .075);
    box(scene, lower, w, 1.02, .045, 0, .51, rear + .028);
    box(scene, iron, w, .085, .05, 0, 1.03, rear + .05);
    for (const i of [-1, 1]) {
      box(scene, paint, .145, h, d, i * (w / 2 + .07), h / 2, mid);
      box(scene, lower, .038, 1.02, d, i * (w / 2 - .03), .51, mid);
      box(scene, iron, .05, .085, d, i * (w / 2 - .053), 1.03, mid);
      box(scene, iron, .06, .11, d, i * (w / 2 - .06), .075, mid);
    }
    box(scene, paint, w, .08, .025, 0, .43, rear + .054);
    box(scene, iron, w, .11, d, 0, h + .056, mid);
    const seams = [];
    for (let z = rear + 1.2; z < rear + d; z += 1.4) seams.push([0, h - .045, z, w, .09, .07]);
    array(scene, cube, iron, seams);
    grime(scene, w, h, d, rear);
  }

  // Local contact darkening and mineral seepage stay on fixed surfaces in every feed.
  let grimeMap;
  function grime(scene, w, h, d, rear) {
    grimeMap ||= tex(canvas(384, 128, (g, width, height) => {
      const edge = g.createLinearGradient(0, height, 0, 0);
      edge.addColorStop(0, '#04070be6'); edge.addColorStop(.23, '#090d10ac');
      edge.addColorStop(.58, '#10130f37'); edge.addColorStop(1, '#10130f00');
      g.fillStyle = edge; g.fillRect(0, 0, width, height);
      for (let i = 0; i < 130; i++) {
        const x = rand() * width, y = rand() * 46, length = 9 + rand() ** 2 * 78;
        const stain = g.createLinearGradient(x, y, x + 2, y + length);
        stain.addColorStop(0, '#0c100d05'); stain.addColorStop(.38, i % 3 ? '#15191367' : '#5a514057');
        stain.addColorStop(1, '#12181400'); g.fillStyle = stain;
        g.fillRect(x, y, rand() ** 2 * 8 + .5, length);
      }
    }));
    const seal = new T.MeshBasicMaterial({map: grimeMap, color: 0xb2b6ae, transparent: true, opacity: .71, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2});
    mesh(scene, plane, seal, 0, .54 * h, rear + .085, w, h * 1.08, 1);
    for (const side of [-1, 1]) {
      mesh(scene, plane, seal, side * (w / 2 - .075), .54 * h, rear + d / 2, d, h * 1.08, 1).rotation.y = -side * Math.PI / 2;
      for (let z = rear + 1.8; z < rear + d - .4; z += 3.5) shadow(scene, side * (w / 2 - .18), 0, z, .9, 6.5, .77);
    }
    shadow(scene, 0, 0, rear + .03, w * 1.3, 2.1, .82);
  }
  function door(parent, x, y, z, w, h, options = {}) {
    const g = group(parent, x, y, z, options.yaw || 0);
    const core = worn(options.color || 0x495856, 'metal');
    const frame = options.frame || iron;
    box(g, rubber, w + .21, h + .12, .16, 0, h / 2, 0);
    for (const i of [-1, 1]) box(g, frame, .105, h + .18, .18, i * (w / 2 + .07), h / 2, .065);
    box(g, frame, w + .24, .11, .18, 0, h + .067, .065);
    if (options.double) {
      for (const i of [-1, 1]) {
        box(g, core, w / 2 - .02, h - .06, .095, i * w / 4, h / 2, .105);
        box(g, iron, w / 2 - .22, .79, .06, i * w / 4, h * .67, .164);
        box(g, unlit(options.glass || 0x223941), w / 2 - .32, .67, .065, i * w / 4, h * .67, .19);
        rod(g, silver, .024, [i * .13, h * .39, .197], [i * .13, h * .51, .197]);
      }
    } else {
      box(g, core, w, h - .05, .10, 0, h / 2, .095);
      box(g, frame, w * .73, h * .265, .028, 0, h * .715, .153);
      box(g, unlit(options.glass || 0x121a1d), w * .64, h * .22, .03, 0, h * .715, .17);
      box(g, solid(0x41545a, .45), w * .64, .017, .012, 0, h * .786, .19);
      box(g, frame, w * .9, .09, .04, 0, .15, .155);
      rod(g, silver, .031, [w * .32, 1, .18], [w * .17, 1, .18]);
    }
    if (options.label) sign(g, 0, h * .43, .184, w * .72, .16, options.label, {bg: '#263137'});
    return g;
  }
  function crate(parent, x, y, z, w, h, d, label) {
    const g = group(parent, x, y, z, rand() * .16 - .08);
    box(g, wood, w, h, d, 0, h / 2, 0);
    const slats = [];
    for (let i = 0; i < 5; i++) slats.push([0, h * (.12 + i * .19), d / 2 + .008, w, .014, .014]);
    array(g, cube, iron, slats);
    for (const s of [-1, 1]) box(g, cream, .085, h, .03, s * w * .43, h / 2, d / 2 + .035);
    if (label) sign(g, 0, h * .63, d / 2 + .025, w * .4, .16, [label], {bg: '#b2a489', fg: '#413123'});
    return g;
  }
  function tripod(parent, x, y, z, yaw, scale = 1) {
    const g = group(parent, x, y, z, yaw);
    g.scale.setScalar(scale);
    box(g, iron, .48, .38, .67, 0, 1.59, 0);
    box(g, rubber, .5, .12, .42, 0, 1.41, 0);
    circle(g, rubber, .178, .27, 0, 1.59, .44);
    circle(g, silver, .147, .035, 0, 1.59, .584);
    circle(g, unlit(0x253c3f), .105, .043, 0, 1.59, .6);
    box(g, iron, .25, .17, .25, -.28, 1.82, -.08);
    box(g, bright(0xd97644, .95), .095, .035, .026, .15, 1.71, .35);
    for (let i = 0; i < 3; i++) {
      const t = i * TAU / 3;
      rod(g, nickel, .04, [0, 1.37, 0], [.52 * Math.cos(t), .02, .52 * Math.sin(t)]);
      rod(g, nickel, .024, [0, .72, 0], [.29 * Math.cos(t), .63, .29 * Math.sin(t)]);
    }
    shadow(parent, x, y, z, 1.9 * scale, 1.3 * scale);
    return g;
  }
  function cable(parent, points, material = rubber, radius = .021) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
    parent.add(new T.Mesh(new T.TubeGeometry(path, 18, radius, 5, false), material));
  }

  function studio(s) {
    shell(s, [13.2, 4.45, 12.5, -5.8], [0x394a50, 0x2e3b46, '#424c4b', '#56615e']);
    const blue = worn(0x43586c, 'cloth'), edge = solid(0x1d2731), pale = worn(0x789495);
    for (let i = 0; i < 12; i++) {
      const x = -5.8 + i * 1.03;
      box(s, edge, 1.01, 3.42, .095, x, 2.23, -5.68);
      box(s, i % 3 === 0 ? blue : worn(0x304451, 'cloth'), .89, 3.30, .075, x, 2.24, -5.6);
    }
    for (let i = 0; i < 7; i++) {
      const z = -4.85 + i * 1.23;
      box(s, edge, .10, 2.43, 1.17, -6.49, 2.50, z);
      box(s, i % 2 ? blue : worn(0x324553, 'cloth'), .065, 2.34, 1.08, -6.41, 2.50, z);
    }
    const panel = group(s, -.85, 2.8, -5.48);
    box(panel, iron, 3.4, 1.13, .09, 0, 0, 0);
    sign(panel, 0, 0, .05, 3.25, 1.01, ['ВОЛНА–9', 'ТЕЛЕВИЗИОННАЯ СЛУЖБА'], {bg: '#2a4d55', fg: '#c2d1ba'});
    const accent = worn(0x55716d, 'metal');
    box(s, accent, 5.2, .029, .06, -.8, 3.48, -5.46);
    box(s, accent, 4.5, .023, .06, -.8, 2.11, -5.43);
    door(s, 4.6, 0, -5.58, 1.25, 2.2, {color: 0x464c49, label: ['РЕЖИССЁРСКАЯ']});
    sign(s, 4.6, 2.64, -5.43, 1.31, .28, ['В ЭФИРЕ'], {fg: '#ffd7ab', bg: '#773721', lit: true});
    glow(s, 0xda653b, .28, 4.6, 2.6, -5.34, 2.4, 1);
    const stage = group(s, -1.0, .08, -2.97);
    mesh(stage, pipe, worn(0x3a5155), 0, .043, 0, 4.1, .13, 2.05);
    mesh(stage, pipe, iron, 0, -.018, .015, 4.15, .12, 2.09);
    const table = group(stage, -.2, .08, -.45, .01);
    for (let i = 0; i < 7; i++) {
      const k = (i - 3) * .22;
      const row = group(table, Math.sin(k) * 2.6, 0, Math.cos(k) * 1.3 - 1, k * .92);
      box(row, blue, .62, .86, .40, 0, .44, 0);
      box(row, pale, .67, .058, .45, 0, .19, .015);
      box(row, wood, .69, .079, .61, 0, .89, 0);
    }
    sign(table, 0, .50, .524, 1.36, .20, ['НОВОСТИ'], {bg: '#344952'});
    for (const i of [-1, 1]) {
      const x = .79 * i;
      box(s, cream, .31, .008, .19, x - 1.1, 1.10, -3.2).rotation.y = i * .23;
      rod(s, iron, .018, [x - .76, 1.1, -3.38], [x - .77, 1.40, -3.4]);
      box(s, rubber, .058, .075, .108, x - .77, 1.41, -3.39);
      box(s, blue, .43, .60, .1, x - 1.32, 1.15, -3.85);
    }
    const chair = operatorChair(s, -1.12, .15, -3.68, 2.98);
    const fallen = operatorChair(s, .84, .34, -1.18, -.59, 0x444a42);
    fallen.rotation.x = -1.54; fallen.rotation.z = .12;
    tripod(s, -3.75, 0, .35, -.42, 1.27);
    tripod(s, 2.25, 0, -.17, -2.7, .98);
    tripod(s, 4.65, 0, 2.75, -2.1, 1.14);
    rod(s, iron, .055, [-6.2, 4, -2.8], [6.2, 4, -2.8]);
    rod(s, nickel, .035, [-6.2, 4.23, -2.8], [6.2, 4.23, -2.8]);
    for (const x of [-4.6, -1.9, .9, 3.7]) {
      rod(s, iron, .026, [x, 4.18, -2.8], [x, 3.79, -2.8]);
      const light = box(s, rubber, .57, .28, .46, x, 3.74, -2.8); light.rotation.x = -.6;
      box(s, silver, .35, .048, .24, x, 3.596, -2.72);
      cable(s, [[x+.23,4.16,-2.8],[x+.12,3.83,-2.46],[x+.35,3.43,-2.32],[x+.39,3.17,-2.42]], rubber, .011);
    }
    cable(s, [[-6, 4.17, -.6], [-1.7, 3.7, -.52], [1.7, 3.5, -.65], [6.5, 4.1, -.58]], rubber, .021);
    cable(s, [[-3.75, 1.56, .21], [-3.6, .42, .94], [-3.4, .04, 1.38], [-2.5, .02, 2.1], [.7, .02, 2.9]]);
    crate(s, -5.25, 0, -1.74, 1.07, .48, .77, 'КАБЕЛЬ');
    const p = point(s, 0xec7247, 5.4, 4.41, 2.66, -5.19, 5.1);
    const evening = point(s, 0xffad64, 0, -2.70, 3.59, .24, 10.3);
    return {lamp: p, chair, evening, moving:[chair]};
  }

  function north(s) {
    shell(s, [4.5, 3.17, 20, -16], [0x67736c, 0x495d57, '#6f746b', '#525e59'], 'slab');
    const row = [], wire = [], pin = [];
    for (let i = 0; i < 6; i++) {
      const z = 1.3 - 2.68 * i;
      fitting(s, .05, 2.99, z, 1.28, 0xc1ddd1, i === 4);
      for (const k of [-1, 1]) {
        row.push([k * 2.17, 1.55, z + 1.08, .16, 3.13, .087]);
        wire.push([k * 2.16, 2.43, z, .06, .058, 2.68]);
        pin.push([k * 2.205, 1.65, z - .6, .015, .35, .28]);
      }
    }
    array(s, cube, iron, row); array(s, cube, pipeSteel, wire); array(s, cube, cream, pin);
    const alt = [0x55665d, 0x52545b, 0x62574b];
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) {
      door(s, k * 2.225, 0, -1.62 - i * 3.9 + (k === 1 ? 1.05 : 0), .98, 2.1, {yaw: -k * Math.PI / 2, color: alt[i], label: [String(104 + i * 2 + (k > 0 ? 1 : 0))]});
    }
    const exit = door(s, .1, 0, -15.8, 1.48, 2.18, {color: 0x514c44, double: true, glass: 0x192e34});
    sign(exit, 0, 2.61, .16, 1.1, .24, ['ВЫХОД'], {bg: '#1f5947', fg: '#b9e7bf', lit: true});
    sign(s, -2.177, 1.94, .45, .94, .36, ['СЕВЕР', 'КОРПУС А'], {yaw: Math.PI / 2});
    for (const [x, z] of [[-1.73, -4.4], [1.91, -7.5], [-1.9, .93]]) {
      box(s, cream, .29, .018, .55, x, .015, z).rotation.y = .2;
      shadow(s, x, 0, z, .78, .9, .39);
    }
    for (const x of [-.91, .92]) {
      box(s, worn(0xaaa385), .029, .004, 13.2, x, .004, -7.4);
    }
    box(s, iron, .14, 3.3, 4.2, -2.23, 1.66, .64);
    cable(s, [[2.11,2.88,-2.6],[1.67,2.80,-3.58],[.72,2.48,-4.69],[-.25,2.57,-5.37],[-2.15,2.91,-5.7]], rubber, .018);
    const p = point(s, 0xaac5b6, 8, .05, 2.61, -9.42, 6);
    return {lamp: p};
  }

  function rack(s, x, z, w, levels, yaw, withReels) {
    const g = group(s, x, 0, z, yaw);
    const shelves = [], supports = [], cargo = [], labels = [], spools = [], spoolHoles = [];
    const height = levels * .49 + .23;
    for (const u of [-1, 1]) for (const v of [-1, 1]) supports.push([u * (w / 2 - .026), height / 2, v * .33, .053, height, .064]);
    for (let i = 0; i <= levels; i++) {
      const y = .16 + i * .49;
      shelves.push([0, y, 0, w, .055, .68]);
      if (i === levels) continue;
      let u = -w / 2 + .075;
      while (u < w / 2 - .29) {
        const wide = .14 + rand() * .19, tall = .27 + rand() * .10;
        if (rand() > .12) {
          const c = [0x868a67, 0x9a7a63, 0xb0a385, 0x627081, 0x696a69, 0x794a42][Math.floor(rand() * 6)];
          if (withReels && rand() > .61) {
            spools.push([u + wide / 2, y + .185, .32, .154, .062, .154, c]);
            spoolHoles.push([u + wide / 2, y + .185, .358, .037, .024, .037]);
          } else {
            cargo.push([u + wide / 2, y + tall / 2 + .035, .045 + rand() * .075, wide, tall, .415, c]);
            labels.push([u + wide / 2, y + tall * .73, .348, wide * .68, .024, .006]);
          }
        }
        u += wide + .018 + rand() * .043;
      }
    }
    array(g, cube, iron, supports); array(g, cube, silver, shelves);
    array(g, cube, worn(0xc4beab), cargo); array(g, cube, cream, labels);
    const reels = group(g, 0, 0, 0);
    const spoolGeom = pipe.clone().rotateX(Math.PI / 2);
    const translate = ([u, y, z, sx, sy, sz, c]) => [u, y, z, sx, sz, sy, c];
    array(reels, spoolGeom, reelAlloy, spools.map(translate));
    array(reels, spoolGeom, rubber, spoolHoles.map(translate));
    shadow(g, 0, 0, 0, w + .4, 1.18);
  }
  function archive(s) {
    shell(s, [9.4, 3.45, 14.3, -8], [0x555a4d, 0x3b4740, '#4a4b41', '#555849'], 'slab');
    rack(s, -.66, -7.25, 4.43, 5, 0, true);
    rack(s, 3.2, -7.13, 2.65, 5, 0, true);
    rack(s, -2.38, -2.75, 6.55, 5, Math.PI / 2, true);
    rack(s, 2.72, -2.85, 6.34, 5, -Math.PI / 2, true);
    rack(s, -4.05, -1.0, 6.5, 5, Math.PI / 2, false);
    rack(s, 4.10, -1.1, 6.5, 5, -Math.PI / 2, false);
    sign(s, -2.24, 2.91, .61, 1.18, .33, ['1987—1989', 'ФОНД ЭФИРА'], {bg: '#625c37', fg: '#ebe1b8'});
    sign(s, 2.71, 2.93, .41, 1.26, .36, ['ЗАПИСЬ Б', '17.11.87 · 06:12'], {bg: '#4b4032', fg: '#cbb99c', lit: true});
    const cart = group(s, -1.18, 0, -1.05, -.31);
    box(cart, iron, .84, .09, 1.04, 0, .29, 0);
    box(cart, wood, .84, .06, 1.04, 0, .72, 0);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      rod(cart, brass, .027, [a * .39, .21, b * .45], [a * .39, .84, b * .45]);
      circle(cart, rubber, .13, .105, a * .4, .14, b * .44);
    }
    crate(cart, -.13, .75, -.16, .53, .25, .57, '1991');
    circle(cart, nickel, .22, .025, .07, .77, .29).rotation.x = 0;
    crate(s, 1.67, 0, -.32, .66, .48, .54, '04');
    crate(s, -2.7, 0, 3.38, 1.0, .55, .79, 'ПЛЁНКА');
    shadow(s, -1.18, 0, -1.05, 1.7, 1.7);
    const spool = circle(s, nickel, .24, .026, .53, .033, 1.06); spool.rotation.x = 0;
    circle(s, rubber, .117, .041, .53, .037, 1.06).rotation.x = 0;
    const tapePath = new T.CatmullRomCurve3([[.63,1.18],[.86,1.45],[.57,1.73],[.12,1.54],[-.49,1.92],[-.21,2.28],[.40,2.03],[.13,2.65],[-.55,2.62],[-.80,2.45]].map(([x,z])=>new T.Vector3(x,.017,z)));
    const ribbon = [], indices = [];
    for (let i = 0; i <= 64; i++) {
      const {x,y,z} = tapePath.getPoint(i / 64), tangent = tapePath.getTangent(i / 64);
      ribbon.push(x - tangent.z * .021, y + .006, z + tangent.x * .021, x + tangent.z * .022, y, z - tangent.x * .022);
      if (i < 64) indices.push(i*2,i*2+1,i*2+2,i*2+2,i*2+1,i*2+3);
    }
    const film = new T.BufferGeometry();
    film.setAttribute('position', new T.Float32BufferAttribute(ribbon, 3)); film.setIndex(indices); film.computeVertexNormals();
    mesh(s, film, new T.MeshStandardMaterial({color:0x171a19, roughness:.22, metalness:.28, side:T.DoubleSide}), 0, 0, 0);
    cable(s, [[-2.7,3.31,-1.9],[-1.18,3.08,-1.24],[-.64,2.67,-1.31],[-.32,2.51,-1.15]], rubber, .014);
    fitting(s, .18, 3.23, -1.83, 1.28, 0xe4ca95);
    fitting(s, .30, 3.22, -5.24, 1.19, 0xbae0d2, true);
    const p = point(s, 0xa5d8ce, 6.8, .25, 3.02, -5.6, 5.7);
    return {lamp: p};
  }

  function lobby(s) {
    shell(s, [12.4, 4.20, 11.9, -5.74], [0x657172, 0x455052, '#71716a', '#343e42']);
    const jamb = worn(0x756f62, 'metal'), blue = worn(0x303f4a, 'metal');
    const entry = door(s, -2.05, 0, -5.54, 3.17, 2.6, {double: true, color: 0x646e6a, frame: jamb, glass: 0x263e4b});
    sign(entry, 0, 2.95, .12, 2.25, .28, ['ТЕЛЕЦЕНТР «ВОЛНА–9»'], {bg: '#2a4c54', fg: '#c0d5be', lit: true});
    const panes = [];
    for (const x of [-5.43, -.05, 1.50, 3.05, 4.60]) {
      box(s, jamb, 1.42, 1.53, .085, x, 2.11, -5.57);
      box(s, unlit(0x1d3546), 1.27, 1.36, .034, x, 2.11, -5.51);
      box(s, silver, 1.29, .025, .027, x, 2.11, -5.48);
      box(s, jamb, .036, 1.38, .029, x, 2.11, -5.475);
      for (let i = 0; i < 8; i++) {
        const u = x - .57 + rand() * 1.12;
        panes.push([u, 1.48 + rand() * 1.23, -5.485, .008 + rand() * .007, .035 + rand() * .095, .005, i % 3 ? 0x3a5962 : 0x557477]);
      }
    }
    array(s, cube, unlit(0xffffff), panes);
    const desk = group(s, 3.7, 0, -2.25, -.26);
    box(desk, blue, 2.95, .99, .91, 0, .50, 0);
    box(desk, wood, 3.12, .083, 1.02, 0, 1.029, .015);
    box(desk, cream, 2.84, .11, .12, 0, .92, .448);
    sign(desk, 0, .61, .465, 1.13, .22, ['ПРОПУСКА'], {bg: '#344852'});
    box(desk, iron, .53, .34, .49, .73, 1.26, -.09);
    box(desk, bright(0xb0c5a1, .28), .39, .225, .02, .73, 1.27, .17);
    box(desk, rubber, .6, .027, .21, .70, 1.081, .29);
    box(desk, cream, .44, .014, .23, -.42, 1.086, .22).rotation.y = .1;
    rod(desk, brass, .034, [-1.00, 1.075, -.24], [-1.00, 1.73, -.24]);
    const shade = mesh(desk, cone, worn(0x717b59, 'metal'), -1.0, 1.72, -.24, .24, .16, .24);
    shade.rotation.z = Math.PI;
    glow(desk, 0xffae70, .22, -1.00, 1.63, -.16, .7, .57);
    shadow(s, 3.7, 0, -2.25, 3.85, 2.14);
    const bench = group(s, -4.85, 0, -1.83, .76);
    for (const i of [-1, 0, 1]) {
      box(bench, worn(0x745b4d, 'cloth'), .58, .11, .51, i * .59, .52, 0);
      box(bench, worn(0x745b4d, 'cloth'), .58, .35, .085, i * .59, .75, -.20).rotation.x = -.13;
      rod(bench, iron, .026, [i * .59, 0, .19], [i * .59, .55, .19]);
    }
    const directory = group(s, -6.09, 2.12, -1.6, Math.PI / 2);
    box(directory, iron, 1.52, 1.0, .054, 0, 0, 0);
    sign(directory, 0, .32, .032, 1.38, .28, ['ПЛАН ЭТАЖА'], {bg: '#787e71', fg: '#ddd9bc'});
    sign(directory, 0, -.12, .032, 1.38, .58, ['01 • СТУДИЯ', '02 • АППАРАТНАЯ', '03 • АРХИВ'], {bg: '#445355', fg: '#d4d4b5'});
    const pot = mesh(s, cone, cream, -4.63, .23, -4.47, .38, .52, .38);
    mesh(s, pipe, wood, -4.63, .49, -4.47, .36, .045, .36);
    for (let i = 0; i < 13; i++) {
      const q = i * 2.19, d = .24 + rand() * .42, h = .84 + rand() * .7;
      const x = pot.position.x + Math.cos(q) * d, z = pot.position.z + Math.sin(q) * d;
      rod(s, solid(0x51644d), .014, [-4.63, .48, -4.47], [x, h, z]);
      const leaf = mesh(s, ball, worn(i % 2 ? 0x546044 : 0x6e7555), x, h, z, .14, .03, .31);
      leaf.rotation.set(.48, q, i % 2 ? .12 : -.27);
    }
    const barrier = group(s, -.8, 0, 1.72, -.19);
    box(barrier, worn(0x5b5a4b, 'metal'), .68, .96, .34, 0, .49, 0);
    box(barrier, silver, .72, .075, .40, 0, .98, 0);
    circle(barrier, brass, .12, .07, .13, .76, .18);
    rod(barrier, iron, .027, [.13, .76, .20], [.43, 1.07, .79]);
    rod(barrier, iron, .028, [.13, .76, .20], [-.3, .71, .77]);
    rod(barrier, iron, .027, [.13, .76, .20], [-.02, .31, .6]);
    const clock = group(s, 1.97, 3.41, -5.52);
    circle(clock, rubber, .31, .08, 0, 0, 0);
    circle(clock, cream, .271, .035, 0, 0, .052);
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12;
      box(clock, iron, .014, .037, .025, Math.sin(a) * .225, Math.cos(a) * .225, .073).rotation.z = -a;
    }
    rod(clock, iron, .010, [0, 0, .076], [-.09, .13, .077]);
    rod(clock, iron, .012, [0, 0, .079], [.17, .09, .08]);
    fitting(s, -2.3, 3.93, -2.88, 1.37, 0x9cc8d5, true);
    fitting(s, 2.7, 3.94, 1.1, 1.35, 0xb2c2bf);
    cable(s, [[-3.2,4.09,-1.88],[-2.01,3.91,-.70],[-1.31,3.61,-.57],[-1.16,3.32,-.61]], black, .017);
    const p = point(s, 0x93c1d8, 7.7, -2.65, 3.79, -2.92, 5.8);
    return {lamp: p};
  }

  function stairFlight(s, x, y, start, direction) {
    const width = 2.34, tread = .44, rise = .218, count = 10;
    const pad = worn(0x6c6b5b), edge = worn(0xa28c62, 'metal');
    const steps = [], nosings = [], scratches = [];
    for (let i = 0; i < count; i++) {
      const h = y + (i + 1) * rise, z = start + i * tread * direction;
      steps.push([x, h - rise / 2, z, width, rise, tread + .015]);
      nosings.push([x, h - .022, z - tread * direction * .48, width, .031, .035]);
      scratches.push([x - .57 + rand() * 1.1, h + .001, z, .17 + rand() * .7, .007, .046]);
    }
    array(s, cube, pad, steps); array(s, cube, edge, nosings); array(s, cube, iron, scratches);
    for (const v of [-1, 1]) {
      const u = x + v * 1.12;
      rod(s, rust, .039, [u, y + 1.01, start - .24 * direction], [u, y + 3.08, start + 4.25 * direction]);
      rod(s, iron, .024, [u, y + .67, start - .21 * direction], [u, y + 2.73, start + 4.21 * direction]);
      for (let i = 0; i < count; i += 2) {
        const h = y + (i + 1) * rise, z = start + i * tread * direction;
        rod(s, iron, .022, [u, h - .02, z], [u, h + .89, z]);
      }
    }
  }
  function stairs(s) {
    shell(s, [6.9, 6.35, 10.2, -6.1], [0x6a695a, 0x564c40, '#4b524b', '#59564a'], 'slab');
    stairFlight(s, 1.32, 0, 1.57, -1);
    stairFlight(s, -1.30, 2.18, -2.49, 1);
    box(s, worn(0x5d6052), 5.2, .15, 3.1, 0, 2.10, -4.30);
    box(s, iron, 5.33, .16, .07, 0, 2.11, -2.77);
    box(s, worn(0x5e6252), 2.47, .21, 2.78, -1.3, 4.26, 3.0);
    door(s, -.62, 2.18, -5.94, 1.27, 2.17, {color: 0x6d6150, label: ['ЭТАЖ 02']});
    sign(s, -.62, 4.75, -5.73, 1.24, .28, ['ВЫХОД ↗'], {bg: '#34554a', fg: '#c0d6b0', lit: true});
    glow(s, 0x8dccad, .25, -.62, 4.75, -5.72, 2.6, .64);
    sign(s, 3.34, 3.26, -3.38, .97, .77, ['02', 'ЛЕСТНИЦА'], {yaw: -Math.PI / 2, bg: '#635b47', fg: '#ddd1aa'});
    sign(s, 3.34, 3.32, .73, .37, .54, ['↓', 'ПОДВАЛ'], {yaw: -Math.PI / 2, bg: '#464534'});
    rod(s, rust, .054, [3.27, .1, -4.68], [3.27, 6.15, -4.68]);
    rod(s, pipeSteel, .043, [3.18, .1, -4.55], [3.18, 6.15, -4.55]);
    box(s, iron, .16, 6.57, .19, -3.2, 3.24, -.32);
    fitting(s, .72, 5.82, -4.28, 1.21, 0xc2d1a7, true);
    fitting(s, 2.34, 2.09, .42, .66, 0xcb924d);
    cable(s, [[-3.33,5.83,-3.72],[-2.93,5.53,-3.69],[-2.65,4.88,-3.61],[-2.41,4.49,-3.73]], rubber, .023);
    const p = point(s, 0xd6c9a0, 6.1, .77, 5.63, -4.21, 5.9);
    return {lamp: p};
  }

  function dummyProp(parent, x, z, yaw, scale, headless) {
    const g = group(parent, x, 0, z, yaw), china = worn(0xc3af92), joints = worn(0x6f655b, 'metal');
    g.scale.setScalar(scale);
    const at = (mat, a, b, c, u, v, w) => mesh(g, ball, mat, a, b, c, u, v, w);
    at(china, 0, 1.28, 0, .227, .37, .135);
    at(china, 0, .97, 0, .184, .156, .12);
    at(joints, 0, 1.62, 0, .055, .116, .058);
    if (!headless) {
      const head = at(china, 0, 1.79, .02, .117, .166, .116);
      head.rotation.z = .14;
      at(china, .033, 1.783, .126, .041, .032, .043);
    }
    for (const i of [-1, 1]) {
      at(joints, i * .222, 1.493, 0, .068, .069, .063);
      at(china, i * .258, 1.335, .015, .065, .179, .056).rotation.z = i * .20;
      at(joints, i * .294, 1.173, .033, .043, .04, .042);
      at(china, i * .265, 1.017, .12, .045, .174, .045).rotation.x = -.56;
      at(china, i * .095, .735, .006, .072, .20, .07);
      at(joints, i * .091, .53, .004, .054, .053, .049);
      at(china, i * .087, .332, .0, .058, .211, .058);
      at(china, i * .087, .11, .052, .061, .052, .137);
    }
    rod(g, iron, .034, [0, .03, -.14], [0, 1.23, -.14]);
    box(g, iron, .55, .039, .56, 0, .034, -.12);
    shadow(parent, x, 0, z, 1.28 * scale, 1.14 * scale);
  }
  function storage(s) {
    shell(s, [11.65, 4.30, 12.45, -6.45], [0x373944, 0x303640, '#46414b', '#584d45'], 'slab');
    const scenery = group(s, -.63, 0, -5.80, .10);
    const backing = worn(0x262e45, 'cloth');
    box(scenery, wood, 6.3, 3.37, .21, 0, 1.74, -.08);
    box(scenery, backing, 6.08, 3.20, .24, 0, 1.74, 0);
    for (let i = 0; i < 37; i++) {
      const u = -2.88 + rand() * 5.76, v = .39 + rand() * 2.62, k = .015 + rand() * .028;
      if (Math.hypot(u + .28, v - 2.06) > 1.0) box(scenery, solid(0xb8ac91), k, k, .015, u, v, .132).rotation.z = Math.PI / 4;
    }
    const moon = new T.Shape();
    moon.moveTo(.35, .98);
    moon.bezierCurveTo(-.57, 1.13, -1.14, .47, -.93, -.28);
    moon.bezierCurveTo(-.76, -1.02, .12, -1.24, .61, -.65);
    moon.bezierCurveTo(-.15, -.82, -.58, -.25, -.36, .36);
    moon.bezierCurveTo(-.23, .68, .02, .86, .35, .98);
    mesh(scenery, new T.ExtrudeGeometry(moon, {depth: .075, bevelEnabled: false, curveSegments: 16}), worn(0xc6b18d), -.32, 2.06, .16);
    box(scenery, worn(0x3e524d), 6.06, .25, .07, 0, .44, .155);
    sign(s, -4.18, 2.73, -5.98, 1.2, .39, ['ДЕКОРАЦИИ', 'ФОНД 03'], {bg: '#5b4742'});
    const curtain = worn(0x693f47, 'cloth'), folds = [];
    for (let i = 0; i < 16; i++) folds.push([5.36, 2.09, -4.33 + .53 * i, .23 + rand() * .14, 3.96 - rand() * .08, .34]);
    array(s, pipe, curtain, folds);
    dummyProp(s, -.92, -2.91, -.2, 1, false);
    dummyProp(s, 1.02, -1.82, -.61, 1.12, true);
    dummyProp(s, 3.73, -3.4, .28, .91, false);
    dummyProp(s, 4.0, .54, -1.28, 1.13, false);
    crate(s, -4.1, 0, -.62, 1.84, .94, 1.21, 'РЕКВИЗИТ');
    crate(s, -4.18, .94, -.63, 1.31, .57, .86, '03');
    crate(s, -2.58, 0, -4.24, 1.46, .66, 1.12, 'ЗВЁЗДЫ');
    crate(s, -3.66, 0, 2.34, 1.07, .69, 1.01, 'ЛИЦА');
    const ladder = group(s, 3.91, 0, -1.85, .14);
    ladder.rotation.x = -.18;
    for (const k of [-1, 1]) rod(ladder, iron, .045, [k * .30, 0, 0], [k * .30, 3.1, 0]);
    for (let i = 0; i < 8; i++) rod(ladder, silver, .026, [-.3, .3 + i * .34, 0], [.3, .3 + i * .34, 0]);
    tripod(s, -1.94, 0, .34, -.49, .9);
    fitting(s, -1.63, 3.97, -1.8, .94, 0xe2b68c);
    const cabinet = group(s, 2.63, 0, -5.17, -.37);
    box(cabinet, iron, 1.32, 2.26, .077, 0, 1.13, -.28);
    for (const side of [-1, 1]) box(cabinet, iron, .085, 2.24, .62, side * .62, 1.12, 0);
    for (const y of [.09, 1.14, 2.24]) box(cabinet, iron, 1.28, .08, .64, 0, y, 0);
    const hinge = group(cabinet, -.61, 1.13, .305, -.61); hinge.rotation.z = -.09;
    box(hinge, worn(0x615c4e, 'metal'), .97, 2.12, .081, .49, 0, 0);
    rod(hinge, silver, .022, [.85,-.19,.054],[.85,.08,.054]);
    const lens = bright(0xbd776a, .52);
    box(cabinet, lens, .29, .024, .029, .26, 2.12, -.23);
    s.userData.emitters = [{lens, level:.52}];
    cable(s, [[2.85,4.1,-4.68],[2.71,3.72,-4.71],[2.98,3.23,-4.62],[3.12,2.88,-4.72]], rubber, .022);
    const p = point(cabinet, 0xcf8677, 4.8, .17, 1.88, -.02, 4.5);
    const well = group(s, -.29, .032, -1.87, .06);
    box(well, rust, 1.12, .064, 1.52, 0, .009, 0);
    box(well, black, .98, .048, 1.32, 0, .041, 0);
    const hatch = group(well, 0,.076,-.65);
    box(hatch, worn(0x494841,'metal'), .98, .058, 1.31, 0, 0,.65);
    for (let i=0;i<7;i++) box(hatch, iron,.87,.009,.018,0,.034,.16+i*.15);
    rod(hatch, silver,.019,[-.092,.038,1.13],[.092,.038,1.13]);
    sign(s, -.71,.32,-2.78,.62,.16,['КОЛЛЕКТОР'],{bg:'#50422e',fg:'#c8ba92'});
    return {lamp: p, hatch, moving:[hatch]};
  }

  function vent(s) {
    const w = 3.7, h = 2.36, d = 18.6, rear = -15, mid = rear + d / 2;
    const steel = worn(0x515957, 'metal'), flange = worn(0x66675c, 'metal');
    const floor = mesh(s, plane, road(w, d, '#5e5b50', '#464b43', 'slab'), 0, 0, mid, w, d, 1);
    floor.rotation.x = -Math.PI / 2;
    box(s, steel, w, .13, d, 0, h + .05, mid);
    box(s, iron, w, h, .11, 0, h / 2, rear - .1);
    for (const k of [-1, 1]) {
      box(s, steel, .13, h, d, k * 1.9, h / 2, mid);
      rod(s, pipeSteel, .025, [k * 1.69, .185, 3.5], [k * 1.69, .185, -14.85]);
      rod(s, ventRails, .016, [k * 1.67, 2.16, 3.5], [k * 1.67, 2.16, -14.85]);
    }
    const bands = [], brads = [];
    for (let i = 0; i < 11; i++) {
      const z = ventRibZ(i);
      bands.push([0, .055, z, 3.73, .080, .07], [0, 2.32, z, 3.73, .095, .10]);
      for (const e of [-1, 1]) {
        bands.push([e * ventRibX, 1.18, z, .105, 2.38, .10]);
        for (const y of [.18, .59, 1.18, 1.78, 2.20]) brads.push([e * 1.73, y, z + .03, .035, .035, .035]);
      }
    }
    array(s, cube, flange, bands); array(s, ball, rust, brads);
    grime(s, w, h, d, rear);
    const condensation = [];
    for (let i = 0; i < 60; i++) {
      const x = (rand() < .5 ? -1 : 1) * (1.72 + rand() * .10);
      const y = .36 + rand() * 1.82, z = 2.8 - rand() * 10.4, r = .007 + rand() * .012;
      condensation.push([x,y,z,r,r*(1.6+rand()),r]);
    }
    array(s, ball, solid(0x828e85, .14, .06), condensation);
    cable(s, [[1.65,2.220,1.43],[1.28,2.112,-.55],[.86,1.83,-1.31],[.91,1.89,-2.09],[1.68,2.24,-2.89]], rust, .019);
    for (const x of [-1.28, 1.28]) {
      box(s, iron, .19, 2.4, .1, x, 1.20, -11.98);
      box(s, steel, .065, 1.7, .08, x - .08, 1.1, -4.4);
    }
    circle(s, iron, 1.10, .24, 0, 1.16, -12.14);
    circle(s, rubber, .96, .19, 0, 1.16, -11.96);
    const fan = group(s, 0, 1.16, -11.84);
    mesh(s, ring, flange, 0, 1.16, -11.78, 1.02, 1.02, .54);
    circle(fan, rust, .19, .17, 0, 0, .08);
    for (let i = 0; i < 6; i++) {
      const k = group(fan, 0, 0, 0);
      k.rotation.z = TAU * i / 6;
      const blade = box(k, flange, .29, .76, .075, .11, .49, 0);
      blade.rotation.z = .36;
    }
    const grille = [];
    for (const x of [-1.63, -1.45, 1.38, 1.60]) grille.push([x, 1.07, 2.62, .054, 2.13, .055]);
    for (const y of [.062, .19, 2.08, 2.24]) grille.push([0, y, 2.62, 3.66, .048, .065]);
    array(s, cube, iron, grille);
    sign(s, -1.39, 1.56, -.42, .48, .20, ['ВШ–07'], {bg: '#695e41', fg: '#c6ba92', yaw: .51});
    fitting(s, .87, 2.24, -2.35, .31, 0xcaa674);
    fitting(s, -.94, 2.24, -8.72, .28, 0xdc9c5d, true);
    const p = point(s, 0xd9955e, 4.8, -.88, 1.97, -8.7, 5.3);
    return {lamp: p, fan};
  }

  function control(s) {
    shell(s, [8.45, 3.61, 12.58, -6.31], [0x59646a, 0x4c5d60, '#555c5f', '#687064']);
    const closure = door(s, 1.95, 0, -6.04, 2.10, 2.66, {color: 0x4a5960, double: true, glass: 0x2c4748});
    const status = bright(0xe7a156, 1.4);
    box(closure, status, .20, .075, .057, 1.32, 1.57, .27);
    sign(closure, 0, 2.95, .12, 2.16, .34, ['АППАРАТНАЯ № 2'], {bg: '#365056', fg: '#c0d2bf', lit: true});
    for (const z of [-1.44, -2.04, -2.65]) {
      box(s, iron, .31, 2.27, .56, -3.91, 1.21, z);
      box(s, rust, .07, .16, .28, -3.732, 1.84, z);
      for (let i = 0; i < 5; i++) box(s, silver, .023, .025, .32, -3.736, 1.19 + i * .072, z);
      rod(s, iron, .034, [-3.9, 2.36, z], [-3.9, 3.49, z]);
    }
    const trays = [];
    for (let i = 0; i < 18; i++) trays.push([-.28, 3.30, -6.03 + i * .55, 2.62, .056, .062]);
    array(s, cube, silver, trays);
    rod(s, iron, .038, [-1.61, 3.31, -6.27], [-1.61, 3.31, 4.25]);
    rod(s, iron, .038, [1.05, 3.31, -6.27], [1.05, 3.31, 4.25]);
    cable(s, [[-.6, 3.31, 3.9], [-.62, 3.18, -.6], [0, 3.27, -3.9], [.52, 3.34, -6.22]], rubber, .047);
    cable(s, [[.45, 3.31, 3.9], [.27, 3.16, -.6], [.5, 3.22, -3.9], [.85, 3.34, -6.22]], rust, .018);
    sign(s, -.83, 1.71, -6.187, 1.05, 1.33, ['НЕ ГАСИТЬ', 'ЭФИР'], {bg: '#968667', fg: '#332f29'});
    const toolbox = crate(s, -2.39, 0, 1.95, 1.03, .56, .82, 'ЗИП');
    box(toolbox, iron, .36, .09, .10, 0, .59, 0);
    crate(s, 3.49, 0, -.86, .87, .72, .79, 'СВЯЗЬ');
    const diag = worn(0xa09155), barrier = group(s, 2.27, 0, .36, -.40);
    for (const k of [-1, 1]) {
      const leg = box(barrier, diag, .48, .83, .10, 0, .40, k * .18);
      leg.rotation.x = k * -.33;
    }
    sign(barrier, 0, .40, .253, .41, .26, ['МОКРО'], {bg: '#9f8b51', fg: '#3b3128'});
    const board = group(s, 4.14, 1.97, -2.95, -Math.PI / 2);
    box(board, iron, 1.21, .84, .078, 0, 0, 0);
    sign(board, 0, .23, .048, 1.08, .24, ['РАСПИСАНИЕ'], {bg: '#5d675b', fg: '#d6c9a6'});
    for (let i = 0; i < 5; i++) box(board, rubber, .93 - i % 3 * .11, .015, .028, -.06, .028 - i * .077, .073);
    cable(s, [[4.07, 3.34, .72], [4.06, 3.36, -3.98], [4.03, 3.23, -4.7], [4.03, .7, -4.7]], iron, .025);
    cable(s, [[4.16, 3.28, .72], [4.15, 3.30, -4.05], [4.12, 3.17, -4.82], [4.12, .7, -4.82]], rust, .022);
    fitting(s, -.39, 3.11, .22, .86, 0xdbbd95);
    const console = group(s,-.66,0,-3.64,.24);
    box(console, worn(0x534539),2.6,.081,.81,0,.85,0);
    box(console, iron,2.51,.47,.11,0,.59,-.32);
    for (const x of [-1.1,1.1]) box(console,iron,.09,.82,.76,x,.43,0);
    const monitorColors=[0x798d78,0x7b8773,0x6d8278];
    for (const [i,x] of [-.77,0,.74].entries()) {
      box(console,iron,.52,.32,.31,x,1.024,-.21);
      box(console,rubber,.45,.246,.031,x,1.034,-.037);
      box(console,bright(monitorColors[i],.58),.33,.16,.012,x,1.035,-.017);
      for (let j=0;j<5;j++)box(console,rubber,.32,.005,.007,x,.978+j*.026,-.008);
    }
    box(console,black,1.97,.046,.29,0,.906,.16).rotation.x=.12;
    for (let i=0;i<17;i++)box(console,i%4?cream:rust,.071,.022,.047,-.89+i*.11,.947,.105);
    const chair = operatorChair(s,-.52,0,-2.55,Math.PI+.27);
    cable(s, [[3.98,3.23,-2.41],[2.45,3.09,-1.79],[1.87,2.70,-1.82],[1.73,2.35,-1.98]], rubber, .018);
    const p = point(s,0x9cbea8,5.6,-.59,1.58,-3.34,4.2);
    return {lamp: p, status, chair, moving:[chair]};
  }

  function announcer() {
    const root = new T.Group();
    const pinstripe = worn(0x1b2332, 'cloth'), lapel = worn(0x343a46, 'cloth');
    const enamel = worn(0x9b8264, 'metal'), skin = worn(0xbeb096), oxblood = worn(0x80302e, 'cloth');
    const torso = group(root, 0, .91, 0);
    mesh(torso, ball, pinstripe, 0, .36, 0, .252, .456, .145);
    box(torso, pinstripe, .38, .185, .23, 0, .103, 0);
    box(torso, cream, .178, .384, .022, 0, .488, .127);
    box(torso, oxblood, .055, .305, .024, 0, .48, .145).rotation.z = -.055;
    box(torso, oxblood, .076, .067, .03, 0, .628, .152).rotation.z = -.27;
    for (const i of [-1, 1]) {
      box(torso, lapel, .09, .378, .036, i * .101, .488, .136).rotation.z = i * -.301;
      box(torso, lapel, .114, .025, .027, i * .124, .27, .121).rotation.z = i * .12;
    }
    circle(torso, brass, .016, .011, .012, .284, .152);
    circle(torso, brass, .014, .011, .010, .213, .142);
    const legs = [], arms = [];
    for (const i of [-1, 1]) {
      const leg = group(root, i * .106, .94, 0);
      box(leg, pinstripe, .147, .50, .151, 0, -.235, 0);
      const ankle = group(leg, 0, -.444, 0);
      box(ankle, pinstripe, .124, .437, .128, 0, -.218, 0);
      box(ankle, rubber, .133, .073, .234, 0, -.438, .036);
      legs.push([leg, ankle]);
      const arm = group(torso, i * .251, .62, 0);
      mesh(arm, ball, pinstripe, 0, -.102, 0, .110, .228, .094);
      const wrist = group(arm, 0, -.282, 0);
      mesh(wrist, ball, pinstripe, 0, -.116, 0, .078, .176, .069);
      box(wrist, cream, .103, .03, .098, 0, -.256, 0);
      mesh(wrist, ball, skin, 0, -.299, 0, .059, .076, .038);
      for (let f = 0; f < 4; f++) box(wrist, skin, .014, .083 - Math.abs(f - 2) * .011, .016, (f - 1.5) * .023, -.362, .012).rotation.x = -.13 - f * .07;
      arms.push([arm, wrist]);
    }
    rod(torso, iron, .057, [0, .715, 0], [0, .842, 0]);
    const head = group(torso, 0, .923, .015);
    box(head, enamel, .476, .341, .36, 0, 0, 0);
    box(head, enamel, .505, .043, .372, 0, .176, 0);
    box(head, rust, .495, .047, .367, 0, -.168, .012);
    box(head, rubber, .444, .302, .055, 0, .003, .19);
    const raster = canvas(512, 384, (g, w, h) => {
      if (DE.paintAnnouncer) {DE.paintAnnouncer(g, w, h, 'card', 0);return;}
      g.fillStyle = '#132527';g.fillRect(0, 0, w, h);
      const signal = ['#c0c8aa', '#b5b16e', '#6eac9d', '#617d4d', '#927a8f', '#946c65', '#5f6e91'];
      signal.forEach((c, i) => {g.fillStyle = c;g.fillRect(i * w / 7, 0, w / 7 + 1, 116);});
      g.strokeStyle = '#d2dbc1aa'; g.lineWidth = 3;g.strokeRect(9, 9, w - 18, h - 18);
      g.beginPath();g.arc(w / 2, h / 2, 59, 0, TAU);g.moveTo(w / 2 - 72, h / 2);g.lineTo(w / 2 + 72, h / 2);
      g.moveTo(w / 2, 19);g.lineTo(w / 2, h - 19);g.stroke();
      for (let y = 1; y < h; y += 4) {g.fillStyle = '#07151355';g.fillRect(0, y, w, 1);}
      g.fillStyle = '#d0e6c2';g.font = 'bold 26px monospace';g.textAlign = 'center';g.fillText('ВОЛНА–9', w / 2, 164);
    });
    const crt = tex(raster);
    const crtCase = new T.MeshBasicMaterial({map: crt, color: 0xbccac2});
    mesh(head, plane, crtCase, -.032, .016, .221, .353, .244, 1);
    for (const i of [-1, 1]) circle(head, enamel, .019, .036, .192, .041 + i * .063, .226);
    rod(head, iron, .010, [-.13, .183, -.034], [-.298, .483, -.081]);
    rod(head, silver, .010, [.123, .183, -.026], [.226, .326, -.066]);
    glow(head, 0xa3d1bd, .26, -.025, .016, .23, .82, .67);
    shadow(root, 0, 0, 0, 1.7, 1.12, .80);
    return {root, torso, head, legs, arms, crtCase, crt, raster, lastPose:0, nextFrame:0};
  }

  function choir() {
    const root = new T.Group();
    const ivory = worn(0x595e52, 'metal'), burn = worn(0x3c2320, 'metal'), core = bright(0xb23826, 1.45);
    const points = [];
    for (const [x, y, z, scale, angle] of [[.02, .76, .0, .45, .04], [-.51, .39, -.06, .33, -.27], [.52, .40, -.13, .37, .31]]) {
      const g = group(root, x, y, z, angle);
      const trumpet = mesh(g, cone, ivory, 0, 0, -.037, scale, .62, scale); trumpet.rotation.x = Math.PI / 2;
      const burntWall = new T.MeshStandardMaterial({color: burn.color, map: burn.map, roughness: .66, metalness: .23, side: T.BackSide});
      mesh(g, cone, burntWall, 0, 0, -.023, scale * .92, .591, scale * .92).rotation.x = Math.PI / 2;
      mesh(g, ring, rust, 0, 0, .281, scale, scale, scale * .93);
      circle(g, rubber, scale * .40, .053, 0, 0, -.223);
      circle(g, core, scale * .092, .061, 0, 0, -.184);
      for (const tooth of [-2,-1,0,1,2]) {
        box(g,burn,scale*.034,scale*(.34-Math.abs(tooth)*.04),.013,tooth*scale*.052,0,-.152);
      }
      glow(g, 0xb52a1e, .16, 0, 0, .23, .33, .33);
      points.push(g);
    }
    for (let i = 0; i < 6; i++) cable(root, [[(-1) ** i * .18, .19 + i * .053, -.08], [Math.sin(i) * .28, .73, -.83], [Math.cos(i) * .22, .29, -1.18], [Math.sin(i * 3) * .28, .06, -1.65]], i % 2 ? rust : rubber, .033);
    const belly = root.children.filter(item => !points.includes(item));
    const limbs = group(root, 0, 0, 0);
    const jawOutline = new T.Shape([
      new T.Vector2(-.019,-.013),new T.Vector2(.044,-.030),new T.Vector2(.128,-.025),
      new T.Vector2(.166,-.032),new T.Vector2(.183,-.020),new T.Vector2(.172,.013),
      new T.Vector2(.112,.023),new T.Vector2(.039,.027),new T.Vector2(-.016,.010),
    ]);
    const jawShape = new T.ExtrudeGeometry(jawOutline,{depth:.032,bevelEnabled:false,curveSegments:1});
    jawShape.rotateX(Math.PI / 2).translate(0,.016,0);
    const clampMetal = worn(0x98846b,'metal',.46);
    const arms = [-1,1].map(side => {
      const mount = new T.Vector3(side * .33,.36,-.10), elbow = new T.Vector3();
      const anchor = new T.Vector3(side * (ventRibX - .135),side < 0 ? .77 : 1.18,ventRibZ(side < 0 ? 4 : 5));
      const segments = [1,2].map(index => {
        const link = group(limbs,0,0,0);
        cable(link,[[0,0,0],[-.034,.31,-.022],[.016,.69,.023],[0,1,0]],rubber,index===1?.036:.026);
        cable(link,[[.018,0,.025],[.032,.28,.055],[-.024,.66,.042],[0,1,0]],rust,.014);
        return link;
      });
      const hinge = mesh(limbs,ball,clampMetal,0,0,0,.054,.052,.055);
      const clamp = group(limbs,0,0,0);
      box(clamp,iron,.106,.081,.192,-.036,0,0);
      const jaws = [-1,1].map(jawSide => {
        const jaw = group(clamp,0,0,jawSide * .078);
        mesh(jaw,jawShape,clampMetal,0,0,0,1,1,jawSide);
        mesh(jaw,ball,rust,-.012,.026,0,.027,.017,.027);
        return jaw;
      });
      return {side,mount,elbow,anchor,segments,hinge,clamp,jaws};
    });
    const contactShadow=shadow(root, 0, 0, 0, 2.6, 2.6, .82);
    return {root, points, arms, core, belly, contactShadow, inverse:new T.Matrix4()};
  }

  const setup = [
    [studio, [4.25, 3.15, 6.19], [-.70, 1.42, -3.66], 50, 0x929594, [-2.73, .16, -3.15], [1.95, 0, -2.78]],
    [north, [-.77, 2.64, 3.28], [.18, 1.34, -9.2], 49, 0xa9ac98, [.05, 0, -10.23], [-.16, 0, -5.70]],
    [archive, [.72, 2.79, 5.48], [-.12, 1.3, -3.6], 51, 0x9f9e8e, [.63, 0, -5.1], [1.2, 0, -2.90]],
    [lobby, [4.65, 3.43, 5.65], [-.95, 1.35, -3.52], 54, 0xa3b3b5, [-2.55, 0, -5.16], [-2.07, 0, -3.2]],
    [stairs, [2.96, 4.93, 3.59], [-.25, 2.07, -2.02], 59, 0xb4b4a2, [-.41, 2.18, -5.66], [1.22, 2.18, -3.50]],
    [storage, [-4.20, 2.95, 5.65], [.52, 1.48, -3.33], 52, 0xaaa5b4, [2.20, 0, -5.25], [2.45, 0, -2.56]],
    [vent, [.16, 1.35, 3.24], [-.06, .94, -8.40], 43, 0x8c9585],
    [control, [-2.96, 2.79, 5.34], [1.1, 1.43, -4.29], 48, 0xa7b0a6, [.58, 0, -5.43], [1.72, 0, -5.16]],
  ];
  // Hemisphere, extinction, IR cone, optical output and phosphor temperature per camera.
  const optics = [
    [.12,.096,.62,385,0xc6ddcd], [.11,.103,.58,222,0xc4decd],
    [.14,.090,.62,261,0xc9ddd2], [.13,.093,.70,303,0xc6d7dc],
    [.14,.089,.72,190,0xc8d8ca], [.12,.094,.65,293,0xc8d7de],
    [.08,.107,.58,167,0xc5d3c7], [.12,.097,.64,239,0xc2ddd4],
  ];

  function replica(actor) {
    if (!actor) return null;
    const root=actor.root.clone(true), equivalents=new Map();
    function map(source, copy) {
      equivalents.set(source,copy);
      source.children.forEach((child,i)=>map(child,copy.children[i]));
    }
    map(actor.root,root);
    root.visible=false;
    return {root, part:source=>equivalents.get(source)};
  }

  const Ann = announcer(), Cho = choir(), roomActors=DE._W?.creatures;
  const Editor=replica(roomActors?.ed), Silence=replica(roomActors?.sil);
  if(Silence){
    Silence.part(roomActors.sil.timeTag).visible=false;
    Silence.part(roomActors.sil.faceGhost).material=roomActors.sil.ambientFace.clone();
    for(const {model,ambient} of roomActors.sil.coat)Silence.part(model).material=ambient;
  }
  function actorMaps(actor,textures=new Set()){
    actor?.root.traverse(({material})=>{
      if(!material)return;
      for(const m of Array.isArray(material)?material:[material]){
        for(const key of ['map','bumpMap','normalMap','roughnessMap','emissiveMap']){
          if(m[key]?.isTexture)textures.add(m[key]);
        }
      }
    });
    return textures;
  }
  function warmDetail(){
    if(lost||gl.isContextLost()||software||DE.quality.tier===0)return;
    const generation=++detailWarmGeneration, roomReady=DE.World.detailReady, creatureReady=DE.World.creatureArt?.ready;
    const current=()=>generation===detailWarmGeneration&&roomReady===DE.World.detailReady&&
      creatureReady===DE.World.creatureArt?.ready&&!lost&&!gl.isContextLost()&&DE.quality.tier>0;
    Promise.all([roomReady,creatureReady]).then(()=>{
      if(!current())return;
      const pending=[...actorMaps(Silence,actorMaps(Editor))].filter(texture=>!warmedTextures.has(texture));
      function schedule(){
        requestAnimationFrame(()=>{
          if(typeof requestIdleCallback==='function')requestIdleCallback(upload,{timeout:32});
          else setTimeout(upload,0);
        });
      }
      function upload(){
        if(!current())return;
        const texture=pending.shift();
        if(!warmedTextures.has(texture)){
          renderer.initTexture(texture);
          warmedTextures.add(texture);
        }
        if(pending.length)schedule();
      }
      if(pending.length)schedule();
    });
  }
  function moteCloud(s, eye, ch) {
    if (safe) return;
    const N = ch === 6 ? 74 : 42, cloud = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      cloud[i * 3] = (rand() - .5) * (ch === 6 ? 3.1 : 6.4);
      cloud[i * 3 + 1] = .25 + rand() * (ch === 6 ? 1.65 : 3.2);
      cloud[i * 3 + 2] = eye[2] - 2.2 - rand() * 9.5;
    }
    const shape = new T.BufferGeometry();
    shape.setAttribute('position', new T.BufferAttribute(cloud, 3));
    const m = new T.PointsMaterial({color: ch === 6 ? 0xe4c193 : 0xe3d8bd, size: ch === 6 ? .026 : .018, sizeAttenuation: true, map: falloff, transparent: true, opacity: .45, depthWrite: false});
    const o = new T.Points(shape, m);
    s.add(o); return o;
  }
  function prepare(ch) {
    seed = (19781117 + Math.imul(ch + 1, 0x45d9f3b)) >>> 0;
    const [make, eye, target, fov, sky, origin, end] = setup[ch];
    const [ambient, density, angle, intensity, tint] = optics[ch];
    const s = new T.Scene();
    s.background = new T.Color(0x030607);
    s.fog = new T.FogExp2(0x030607, density);
    const h = new T.HemisphereLight(sky, 0x464941, ambient);
    s.add(h);
    const env = make(s);
    batchScenery(s, [...(env.moving||[]), ...(env.fan?[env.fan]:[])]);
    const dust = moteCloud(s, eye, ch);
    const view = new T.PerspectiveCamera(fov, 16 / 9, .10, 32);
    const cameraTarget = new T.Vector3(...target);
    view.position.set(...eye); view.lookAt(cameraTarget);
    const origin3 = origin ? new T.Vector3(...origin) : null;
    const end3 = end ? new T.Vector3(...end) : null;
    const bloom = [];
    s.traverse(node => {
      if (node.isSprite) bloom.push(node);
      if (node.isMesh && node.material.isMeshStandardMaterial && !node.material.transparent) {
        node.receiveShadow = true;
        node.castShadow = node.geometry !== plane;
      }
    });
    const ir = new T.SpotLight(tint, intensity, 21, angle, .78, 2);
    ir.position.copy(view.position); ir.target.position.copy(cameraTarget);
    ir.castShadow = !software;
    ir.shadow.mapSize.set(768,768);
    ir.shadow.camera.near = .21; ir.shadow.camera.far = 20;
    ir.shadow.radius = 3; ir.shadow.bias = -.00018; ir.shadow.normalBias = .017;
    ir.shadow.autoUpdate = false;
    s.add(ir, ir.target);
    return {s, h, view, eye, cameraTarget, origin: origin3, end: end3, dust, env, bloom, ir,
      practical:env.lamp.intensity, chairYaw:env.chair?.rotation.y, shadowAt:-1};
  }

  function sceneFor(ch) {return choices[ch] || (choices[ch] = prepare(ch));}

  function resizeFeed(tier) {
    const width = [512,896,1120][tier] ?? 896;
    if (width === size) return;
    renderer.setSize(width, Math.round(width * 9 / 16), false);
    size = width;
  }

  async function prime(canPrepare) {
    let next = 0;
    while (next < setup.length) {
      await new Promise(resolve => {
        if ('requestIdleCallback' in window) window.requestIdleCallback(resolve, {timeout: 240});
        else window.setTimeout(resolve, 80);
      });
      if (lost || gl.isContextLost()) return;
      if (!canPrepare()) continue;
      const scene = sceneFor(next);
      const tier = DE.quality.tier;
      resizeFeed(tier);
      const actor=next===2?Editor:next===6?Cho:next===7?Silence:null;
      const previous=actor?.root.parent, visible=actor?.root.visible;
      if(actor){scene.s.add(actor.root);actor.root.visible=true;}
      let compilation;
      try{
        compilation=post?post.compile(scene.s,scene.view):renderer.compileAsync(scene.s,scene.view);
        for(const texture of actorMaps(actor)){
          if(warmedTextures.has(texture))continue;
          renderer.initTexture(texture);
          warmedTextures.add(texture);
        }
      }finally{
        if(actor){
          actor.root.visible=visible;
          if(previous)previous.add(actor.root);
          else scene.s.remove(actor.root);
        }
      }
      await compilation;
      if (lost || gl.isContextLost()) return;
      if (!canPrepare()) continue;
      if (scene.ir.castShadow) {
        scene.ir.shadow.needsUpdate = true;
        renderer.shadowMap.needsUpdate = true;
      }
      if (post) post.render(scene.s, scene.view, {tier, bloom:.12});
      else renderer.render(scene.s, scene.view);
      scene.casting = false;
      scene.shadowAt = 0;
      next++;
    }
  }

  const annBlocking = [
    null,
    // Position between the room's rear and front marks, yaw, gaze, roll, hand and shoulder.
    [.49, -.82, -.41, .18, .10, .13],
    [.49, -.14, -.13, -.46, .34, .21],
    [.18, -.77, -.29, -.13, .19, .08],
    [.58, -.41, .12, .27, .82, .15],
    [.94, -.08, -.04, -.29, .57, .27],
  ];

  function updateAnn(scene, pose, ch, t) {
    if (!pose || !scene.origin) {Ann.root.visible = false; return;}
    if (Ann.root.parent !== scene.s) scene.s.add(Ann.root);
    Ann.root.visible = true;
    const [mark, yaw, gaze, roll, hand, lean] = annBlocking[pose];
    const side = ch % 2 ? -1 : 1;
    Ann.root.position.lerpVectors(scene.origin, scene.end, mark);
    Ann.root.rotation.y = Math.atan2(scene.eye[0] - Ann.root.position.x, scene.eye[2] - Ann.root.position.z) + yaw * side;
    Ann.torso.rotation.set(lean, -.23 * hand * side, -.35 * roll * side);
    Ann.head.rotation.set(pose >= 4 ? -.18 : -.08, gaze * side, roll * side);
    Ann.crtCase.color.setScalar(pose >= 2 ? .98 : .75);
    for (let i = 0; i < 2; i++) {
      const facing = i ? 1 : -1;
      const held = facing === side ? hand : hand * .23;
      const [hip, knee] = Ann.legs[i], [arm, wrist] = Ann.arms[i];
      hip.rotation.x = facing * side * .09 - lean * .26;
      knee.rotation.x = -.04 - lean * .33;
      arm.rotation.set(-held, facing * .15 * hand, facing * (.08 + held * .12));
      wrist.rotation.x = -.14 - held * 1.31;
    }
    if (ch===0) {
      Ann.root.position.set(pose===1?-1.12:-.99,-.22,-3.69);
      Ann.root.rotation.y=.09;
      Ann.torso.rotation.x=pose===1?.21:.37;
      Ann.head.rotation.set(.06,pose===1?.15:.50,pose===1?-.24:.32);
      Ann.legs.forEach(([hip,knee])=>{hip.rotation.x=-1.49;knee.rotation.x=1.59;});
      Ann.arms.forEach(([arm,wrist])=>{arm.rotation.x=pose===1?-.61:-.91;wrist.rotation.x=-.79;});
    } else if (ch===1) {
      Ann.root.rotation.y+=pose===1?1.12:.40;
      Ann.head.rotation.y-=pose===1?.42:.18;
    } else if (ch===3) {
      Ann.root.position.x-=.39;
      Ann.torso.rotation.z=.27;
      Ann.head.rotation.z=pose===1?-.27:.19;
      Ann.arms[1][0].rotation.x=pose===1?-.27:-1.03;
    } else if (ch===4) {
      Ann.legs[1][0].rotation.x=-.55;
      Ann.legs[1][1].rotation.x=.34;
      Ann.legs[0][0].rotation.x=.36;
      Ann.head.rotation.x=.19;
      Ann.arms[1][0].rotation.x=-.47;
    } else if (ch===7&&pose>=4) {
      Ann.root.position.x+=.29;
      Ann.torso.rotation.x=.28;
      Ann.head.rotation.y=-.26;
    }
    if (DE.paintAnnouncer&&(Ann.lastPose!==pose||pose>=2&&t>=Ann.nextFrame)) {
      const g=Ann.raster.getContext('2d');
      DE.paintAnnouncer(g,Ann.raster.width,Ann.raster.height,pose>=2?'stare':'card',t,
        pose>=2?.45*(DE.input.mx||0):0);
      Ann.crt.needsUpdate=true;Ann.lastPose=pose;Ann.nextFrame=t+.13;
    }
  }
  function updateCho(scene, ch, stage, t) {
    if (ch !== 6 || stage < 2) {Cho.root.visible = false; return;}
    if (Cho.root.parent !== scene.s) scene.s.add(Cho.root);
    const advanced = stage >= 3;
    Cho.root.visible = true;
    Cho.root.position.set(advanced ? -.31 : .20, advanced ? .035 : .26, advanced ? -3.58 : -4.23);
    Cho.root.rotation.set(.07, advanced ? .22 : -.54, advanced ? -.24 : .06);
    Cho.belly.forEach(piece => {piece.visible = advanced;});
    Cho.points.forEach((p,i)=>{
      p.visible=advanced;p.rotation.x=-.11+i*.20+Math.sin(t*6.2+i)*.074;p.rotation.z=-.15+i*.11;
    });
    Cho.core.emissiveIntensity = advanced ? 1.34 : .12;
    Cho.root.updateMatrix();
    Cho.inverse.copy(Cho.root.matrix).invert();
    for(const {side,mount,elbow,anchor,segments,hinge,clamp,jaws} of Cho.arms){
      // Keep the jaws at the flange while the shoulder and cable joints take the load.
      clamp.position.copy(anchor).applyMatrix4(Cho.inverse);
      clamp.quaternion.copy(Cho.root.quaternion).invert();
      if(side<0)clamp.rotateY(Math.PI);
      elbow.lerpVectors(mount,clamp.position,.51);
      elbow.y+=(advanced?.52:.32)+Math.sin(t*3.4+side)*.043;
      elbow.z+=side*.19;
      hinge.position.copy(elbow);
      for(let i=0;i<segments.length;i++){
        const from=i===0?mount:elbow, to=i===0?elbow:clamp.position;
        const segment=segments[i];
        direct.subVectors(to,from);
        segment.position.copy(from);
        segment.scale.y=direct.length();
        segment.quaternion.setFromUnitVectors(yAxis,direct.normalize());
      }
      const opening=(advanced?.015:.12)+(1+Math.sin(t*3.4+side))*(advanced?.018:.046);
      jaws[0].rotation.y=opening;
      jaws[1].rotation.y=-opening;
    }
  }

  function updateEditor(choice,ch,stage,t) {
    if(!Editor)return;
    const {root,part}=Editor, source=roomActors.ed;
    const archive=ch===2&&stage===1, storage=ch===5&&stage===2;
    root.visible=archive||storage;
    if(choice.env.hatch)choice.env.hatch.rotation.x=storage?-.38-.15*Math.sin(t*1.1)**2:0;
    if(!root.visible)return;
    if(root.parent!==choice.s)choice.s.add(root);
    const settle=Math.sin(t*.73)*.13, pair=Math.sin(t*1.67)*.17;
    root.position.set(archive?-1.24+.44*pair:.71+settle,storage?.08:0,archive?-2.72:-1.15+.36*pair);
    root.rotation.set(storage?-.89:.045,archive?-.86+settle:.64,storage?.14:-.078,'YXZ');
    const torso=part(source.torso),head=part(source.head);
    torso.rotation.set(archive?-.19:-.31,-.23+pair,archive?.19:.12);
    head.rotation.set(storage?.38:.13,archive?.53+settle:-.12+settle,-.22);
    source.arms.forEach(({upper,lower,wrist,fingers,side})=>{
      const stretch=archive?(side<0?1.56:.33):.86+side*.26+pair;
      part(upper).rotation.set(-stretch,side*.2,side*(.13+stretch*.13));
      part(lower).rotation.set(-.38-stretch*.24,side*.13,0);
      part(wrist).rotation.x=.29;
      fingers.forEach(({pivot,tip},i)=>{
        part(pivot).rotation.x=.18+i*.095;
        part(tip).rotation.x=.21;
      });
    });
    source.rolls.forEach((roll,i)=>{part(roll).rotation.z=(i?1:-1)*t*3.62;});
    source.streamers.forEach((tape,i)=>{part(tape).rotation.set(storage?.95:.051,.17*Math.sin(t+i),.16+i*.08);});
    source.tails?.forEach((tail,i)=>{
      part(tail).rotation.set(.064*Math.sin(t*1.7+i),0,.043*Math.sin(t*1.2+i*.8));
    });
  }

  function updateSilence(choice,ch,active,t) {
    if(!Silence)return;
    const {root,part}=Silence, source=roomActors.sil;
    root.visible=ch===7&&active;
    if(!root.visible)return;
    if(root.parent!==choice.s)choice.s.add(root);
    // The figure stands directly behind the operator chair, in its optical blind spot.
    root.position.set(-.66,0,-2.00);
    root.rotation.set(0,-.35,0);
    part(source.body).rotation.set(0,0,0);
    part(source.head).rotation.set(0,-.02,.012*Math.sin(Math.floor(t*11)*11.71));
    DE._W.poseSilenceStatic(part(source.faceGhost),t);
  }

  return {
    get available() {return !lost && !gl.isContextLost();},
    software: Boolean(software),
    prime,
    warmDetail,
    draw(ch, dt, t, S, F, tier, annPose = K.annPose(F.ann, ch)) {
      if (!this.available) return null;
      resizeFeed(tier);
      const scene = sceneFor(ch);
      const {view, env, h, dust, bloom, ir} = scene;
      const [ambient, , , strength] = optics[ch];
      view.lookAt(scene.cameraTarget);
      if (!safe) view.rotateZ(.0017 * Math.sin(t * 1.7 + ch * .7));
      const dropout = Math.max(0, Math.sin(t * 14.2 + ch * 2.13) + Math.sin(t * 21 + ch * 5.8) - 1.61);
      const ventPressure = ch === 6 && F.cho.stage >= 2 ? .89 : 1;
      const twilight = S.mode==='twilight' ? Math.max(0,1-(S.twilightT||0)/4.5) : 0;
      const daylight = S.mode==='prologue' ? 1 : twilight;
      const micro = S.micro?.kind === 'chair' && S.micro.channel === ch ? S.micro : null;
      const microDepth = micro ? Math.sin(Math.PI * Math.min(1, micro.time / Math.max(.01, micro.duration))) : 0;
      h.intensity = ambient + daylight * .035;
      ir.intensity = strength * (1 - .17 * daylight);
      env.lamp.intensity = scene.practical * (safe ? 1 : .94 + .06 * Math.sin(t * 3.12) - dropout * .21) * ventPressure;
      if (!env.chair) {
        env.lamp.intensity *= 1 - microDepth * .91;
        for (const {lens,level} of scene.s.userData.emitters || []) lens.emissiveIntensity = level * (1 - microDepth * .98);
      }
      if(env.evening)env.evening.intensity=daylight*56;
      let trainingDropout=0;
      if(env.chair){
        const training=ch===0&&S.mode==='prologue'&&DE.Story.lessons[S.prologue?.step]?.id==='cameras'?S.prologue:null;
        if(training&&env.training!==training){env.training=training;env.trainingStart=t;}
        const onset=training?t-env.trainingStart:0;
        if(onset>=.16&&onset<.34)trainingDropout=.52;
        env.chair.rotation.y=scene.chairYaw+(daylight&&env.training===S.prologue&&t-env.trainingStart>=.16?.28:0)-microDepth*.42;
      }
      if (env.fan) env.fan.rotation.z -= dt * (2.12 + F.cho.stage * .45);
      if (env.status) env.status.emissiveIntensity = S.doorClosed ? 1.48 + .35 * Math.sin(t * 6) : .22;
      if (dust) {
        dust.position.set(Math.sin(t * .37) * .22, Math.sin(t * .48) * .25, Math.cos(t * .29) * .12);
        dust.material.opacity = ch === 6 ? .33 + F.cho.stage * .14 : .41;
        dust.visible = tier > 0;
      }
      const useGlow = tier > 0 && (!DE.quality || DE.quality.glow !== false);
      for (const glint of bloom) glint.visible = useGlow;
      updateAnn(scene, daylight ? 0 : annPose, ch, t);
      updateCho(scene, ch, daylight ? 0 : F.cho.stage, t);
      updateEditor(scene,ch,daylight?0:F.ed?.stage,t);
      updateSilence(scene,ch,!daylight&&F.sil?.active,t);
      const casting = !daylight && (annPose || ch === 6 || microDepth || ch === 2 && F.ed?.stage === 1 || ch === 5 && F.ed?.stage === 2 || ch === 7 && F.sil?.active);
      if (ir.castShadow && (scene.shadowAt < 0 || scene.casting !== Boolean(casting) || casting && t >= scene.shadowAt)) {
        ir.shadow.needsUpdate = true; renderer.shadowMap.needsUpdate = true;
        scene.casting = Boolean(casting); scene.shadowAt = t + .22;
      }
      const interference = Math.max(trainingDropout,(K.roll||0)*.73+(K.burst||0)*.12);
      if(post)post.render(scene.s,view,{time:t,tier,glitch:interference,threat:(S.threat||0)*.23,bloom:software?.0:.12});
      else renderer.render(scene.s, view);
      return this.available ? source : null;
    },
    dispose() {post?.dispose();renderer.dispose();renderer.forceContextLoss();},
  };
};
})();
