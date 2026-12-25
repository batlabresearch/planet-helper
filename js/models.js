// Planets, faces, the rocket and the station toys, all built from simple shapes.
import { THREE, T, dot, camera } from './world.js';
import { RoundedBoxGeometry } from './vendor/three.js';
import { BY } from './data.js';
import { talking } from './voice.js';

const Z = new THREE.Vector3(0, 0, 1);
const flat = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, ...o });

/* ---------- face: always looks at the child ---------- */
function makeFace(r) {
  const g = new THREE.Group(), ink = flat(0x1d2028);
  const put = (mesh, a, b, lift = 1.012) => { const d = new THREE.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)); mesh.position.copy(d).multiplyScalar(r * lift); mesh.quaternion.setFromUnitVectors(Z, d); g.add(mesh); return mesh; };
  const eyes = [-1, 1].map(s => {
    const e = new THREE.Group(), w = new THREE.Mesh(new THREE.CircleGeometry(r * .135, 28), flat(0xffffff)), b = new THREE.Mesh(new THREE.CircleGeometry(r * .105, 28), ink), k = new THREE.Mesh(new THREE.CircleGeometry(r * .036, 16), flat(0xffffff));
    b.position.z = r * .012; k.position.set(r * .035, r * .04, r * .022); const open = new THREE.Group(), lid = new THREE.Mesh(new THREE.TorusGeometry(r * .11, r * .024, 8, 24, Math.PI), ink); open.add(w, b, k); open.scale.y = 1.2; lid.rotation.z = Math.PI; lid.position.y = r * .03; lid.visible = false; e.add(open, lid); e.userData = { open, lid }; return put(e, s * .33, .16);
  });
  [-1, 1].forEach(s => put(new THREE.Mesh(new THREE.CircleGeometry(r * .085, 20), flat(0xff7d6b, { transparent: true, opacity: .6 })), s * .56, -.06));
  const mouth = put(new THREE.Mesh(new THREE.CircleGeometry(r * .12, 24, Math.PI, Math.PI), flat(0x7a1f24)), 0, -.04);
  const s = { sleep: false, next: 2, shut: 0 };
  g.userData = {
    s, tick(dt, t) {
      g.parent.updateWorldMatrix(true, false); g.lookAt(camera.position);
      s.next -= dt; if (s.next < 0) { s.next = 2 + Math.random() * 3; s.shut = .14; } s.shut -= dt;
      const shut = s.sleep || s.shut > 0; eyes.forEach(e => { e.userData.open.visible = !shut; e.userData.lid.visible = shut; });
      const m = s.sleep ? .35 : talking && s.talk ? .55 + Math.abs(Math.sin(t * 11)) * .8 : .75; mouth.scale.y += (m - mouth.scale.y) * Math.min(1, dt * 18);
    },
  };
  return g;
}

function ringMesh(r, a, b, material) {
  const g = new THREE.RingGeometry(r * a, r * b, 96, 1), p = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); uv.setXY(i, (v.length() / r - a) / (b - a), .5); }
  const m = new THREE.Mesh(g, material); m.rotation.x = -Math.PI / 2; return m;
}
const rimMat = c => new THREE.ShaderMaterial({
  uniforms: { c: { value: new THREE.Color(c) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
  vertexShader: 'varying float k;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);k=pow(clamp(-dot(n,normalize(-p.xyz))*1.9,0.,1.),2.4);gl_Position=projectionMatrix*p;}',
  fragmentShader: 'uniform vec3 c;varying float k;void main(){gl_FragColor=vec4(c,k*.6);}',
});

/** A planet group. userData: {id, r, ball, face, ring, tick(dt,t)} */
const SPOT = -1.05;        // turns Jupiter's red storm to the front
export function makePlanet(id, r = 1, { face = false, own = null, moon = false } = {}) {
  const g = new THREE.Group(), tilt = new THREE.Group(), info = BY[id]; g.add(tilt);
  const sun = id === 'sun', map = own?.map ?? T[id];
  const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 40), sun ? flat(0xffffff, { map }) : new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 0 }));
  tilt.add(ball); tilt.rotation.z = -(info?.tilt ?? .3); tilt.rotation.x = id === 'saturn' ? .22 : id === 'uranus' ? .35 : .05;
  // Venus turns slowly and backwards, Mercury slowly, the giants fast
  const u = g.userData = { id, r, ball, tilt, spin: { mercury: .05, venus: -.03, jupiter: .34, saturn: .32, uranus: .27, neptune: .27 }[id] ?? .22, extra: [] };
  ball.rotation.y = { earth: 2.3, jupiter: SPOT }[id] ?? 0;
  if (id === 'earth') { const c = new THREE.Mesh(new THREE.SphereGeometry(r * 1.012, 48, 30), new THREE.MeshStandardMaterial({ alphaMap: T.clouds, transparent: true, depthWrite: false, roughness: 1 })); ball.add(c); u.clouds = c; }
  const glow = { venus: 0xffdf9e, earth: 0x5db4ff, uranus: 0x9ff0f2, neptune: 0x4a7dff }[id];
  if (glow) g.add(new THREE.Mesh(new THREE.SphereGeometry(r * 1.1, 40, 26), rimMat(glow)));
  if (id === 'saturn') tilt.add(u.ring = ringMesh(r, 1.24, 2.25, flat(new THREE.Color(1.75, 1.6, 1.3), { map: T.ring, transparent: true, side: THREE.DoubleSide, depthWrite: false })));
  if (id === 'uranus') tilt.add(u.ring = ringMesh(r, 1.62, 1.68, flat(0xd9f4f5, { transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false })));
  if (own?.ring) tilt.add(u.ring = ringMesh(r, 1.35, 1.95, mat(own.ring, { side: THREE.DoubleSide, roughness: .8, emissive: own.ring, emissiveIntensity: .45 })));
  for (let i = 0; i < (own?.moons ?? 0); i++) { const p = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(r * .17, 20, 14), new THREE.MeshStandardMaterial({ map: T.moon, roughness: 1 })); m.position.x = r * (1.75 + i * .32); p.rotation.set(.35 - i * .3, i * 2.1, 0); p.add(m); g.add(p); u.extra.push([p, 1.1 - i * .25]); }
  if (id === 'earth' && moon) { const p = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(r * .25, 24, 16), new THREE.MeshStandardMaterial({ map: T.moon, roughness: 1 })); m.position.x = r * 1.75; p.rotation.set(.12, 1, 0); p.add(m); g.add(p); u.extra.push([p, .35]); }
  if (sun) {
    for (const [s, o, c] of [[4.4, .75, 0xffa436], [7.5, .28, 0xff7a2a]]) { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot(), color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending })); h.scale.setScalar(r * s); g.add(h); }
    u.spin = .05;
  }
  if (face) { u.face = makeFace(r); g.add(u.face); }
  u.setFace = on => { if (on && !u.face) { u.face = makeFace(r); g.add(u.face); } if (u.face) u.face.visible = on; };
  u.tick = (dt, t) => { ball.rotation.y += dt * u.spin; if (u.clouds) u.clouds.rotation.y += dt * .03; for (const [p, s] of u.extra) p.rotation.y += dt * s; if (u.face?.visible) u.face.userData.tick(dt, t); };
  return g;
}
export const ownMaps = new Map();       // the child's planets keep their pictures loaded
export function ownMap(p) {
  if (!ownMaps.has(p.id)) { const t = new THREE.TextureLoader().load(p.img); t.colorSpace = THREE.SRGBColorSpace; t.userData.keep = true; ownMaps.set(p.id, t); }
  return ownMaps.get(p.id);
}

/* ---------- rocket ---------- */
export const ROCKETS = [0xff5b37, 0x1f8a83, 0xffc62e, 0xe86a92, 0x3f7fd0];
export function makeRocket(k = 0) {
  const c = ROCKETS[k] ?? ROCKETS[0], g = new THREE.Group(), body = [];
  for (let i = 0; i <= 24; i++) { const y = i / 24; body.push(new THREE.Vector2(Math.sin(Math.min(1, .3 + y * .75) * Math.PI) ** .7 * .62 + .02, y * 2.5)); }
  body[24].x = .001;
  const hull = new THREE.Mesh(new THREE.LatheGeometry(body, 40), mat(0xfff1d6)); g.add(hull);
  const nose = []; for (let i = 0; i <= 12; i++) { const y = .74 + i / 12 * .26; nose.push(new THREE.Vector2(Math.sin(Math.min(1, .3 + y * .75) * Math.PI) ** .7 * .62 + .035, y * 2.5 + .015)); } nose[12].x = .001;
  g.add(new THREE.Mesh(new THREE.LatheGeometry(nose, 40), mat(c)));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.27, .065, 16, 36), mat(c)); ring.position.set(0, 1.32, .56); g.add(ring);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(.26, 24, 16), mat(0x1c4d63, { roughness: .15, metalness: .2 })); glass.scale.z = .35; glass.position.set(0, 1.32, .56); g.add(glass);
  const shape = new THREE.Shape(); shape.moveTo(0, .75); shape.quadraticCurveTo(.62, .5, .62, -.32); shape.quadraticCurveTo(.3, -.02, 0, .08);
  const fin = new THREE.ExtrudeGeometry(shape, { depth: .1, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 3, curveSegments: 14 });
  for (let i = 0; i < 3; i++) { const p = new THREE.Group(), m = new THREE.Mesh(fin, mat(c)); m.position.set(.44, .12, -.05); p.rotation.y = Math.PI / 2 + i * Math.PI * 2 / 3 + Math.PI; p.add(m); g.add(p); }
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(.3, .4, .24, 28), mat(0x3b4a55)); jet.position.y = .02; g.add(jet);
  const fire = new THREE.Group(); for (const [w, h, col] of [[.34, 1.7, 0xff5b1f], [.22, 1.15, 0xffc62e], [.11, .7, 0xfff6d8]]) { const f = new THREE.Mesh(new THREE.ConeGeometry(w, h, 20), flat(col, { transparent: true, opacity: .92 })); f.rotation.x = Math.PI; f.position.y = -h / 2; fire.add(f); }
  fire.position.y = -.06; fire.scale.setScalar(.001); g.add(fire);
  g.userData = { fire, power: 0, tick(dt, t) { const p = this.power; fire.scale.set(p || .001, (p * (1 + Math.sin(t * 40) * .16)) || .001, p || .001); } };
  return g;
}

/* ---------- station toys: name, price, builder ---------- */
const M = (g, geo, c, x = 0, y = 0, z = 0, o) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? mat(c, o) : c); m.position.set(x, y, z); g.add(m); return m; };
const box = (w, h, d, r = .08) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const cyl = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 28), ball = r => new THREE.SphereGeometry(r, 28, 18);
export const TOYS = [
  { id: 'plant', cost: 2, say: 'A plant! It loves the light.', make(g) { M(g, cyl(.34, .25, .42), 0xff5b37, 0, .21); for (let i = 0; i < 7; i++) { const l = M(g, ball(.2), i % 2 ? 0x2f9e62 : 0x49b978, Math.cos(i * .9) * .22, .72 + (i % 3) * .17, Math.sin(i * .9) * .22); l.scale.set(.7, 1.5, .7); l.rotation.z = -Math.cos(i * .9) * .6; } } },
  { id: 'lamp', cost: 2, say: 'A lamp! Click!', make(g) { M(g, cyl(.32, .36, .1), 0x1f8a83, 0, .05); M(g, cyl(.045, .045, 1.3), 0xfff1d6, 0, .7); M(g, cyl(.24, .46, .46), 0xffc62e, 0, 1.45, 0, { emissive: 0xffa41f, emissiveIntensity: .55 }); } },
  { id: 'bed', cost: 3, say: 'A cozy bed! Good night.', make(g) { M(g, box(1.1, .3, 2), 0xfff1d6, 0, .24); M(g, box(1.16, .26, 1.3, .12), 0x3f7fd0, 0, .42, .36); M(g, box(.8, .2, .42, .1), 0xffffff, 0, .47, -.68); M(g, box(1.2, .9, .16), 0xff5b37, 0, .5, -1.02); } },
  { id: 'ball', cost: 2, say: 'A ball! Boing!', make(g) { M(g, ball(.42), 0xff5b37, 0, .42); const t = M(g, new THREE.TorusGeometry(.42, .045, 12, 40), 0xfff1d6, 0, .42); t.rotation.x = 1.2; const s = M(g, new THREE.TorusGeometry(.42, .045, 12, 40), 0xffc62e, 0, .42); s.rotation.y = 1; } },
  { id: 'telescope', cost: 4, say: 'A telescope! What can you see?', make(g) { for (let i = 0; i < 3; i++) { const p = new THREE.Group(), l = M(p, cyl(.04, .05, 1.15), 0x8a5a34, .24, .5); l.rotation.z = .42; p.rotation.y = i * 2.09; g.add(p); } const t = new THREE.Group(); M(t, cyl(.24, .2, 1), 0x1f8a83); M(t, cyl(.27, .27, .14), 0xffc62e, 0, .5); M(t, cyl(.13, .13, .4), 0xfff1d6, 0, -.6); t.position.y = 1.2; t.rotation.set(.75, 0, -.3); g.add(t); } },
  { id: 'cat', cost: 5, say: 'Meow! A space cat!', make(g) { const o = 0xffa94d; const b = M(g, ball(.42), 0xfff1d6, 0, .42); b.scale.y = 1.05; M(g, ball(.36), o, 0, 1.02); for (const s of [-1, 1]) { M(g, new THREE.ConeGeometry(.13, .24, 16), o, s * .2, 1.38).rotation.z = -s * .25; M(g, ball(.05), 0x1d2028, s * .13, 1.06, .33); M(g, ball(.12), 0xfff1d6, s * .2, .1, .3); } M(g, ball(.045), 0xe86a92, 0, .97, .36); M(g, ball(.5), 0x9fdcf5, 0, 1.08, 0, { transparent: true, opacity: .25, roughness: .05, depthWrite: false }); M(g, new THREE.TorusGeometry(.33, .06, 12, 30), 0xff5b37, 0, .74).rotation.x = 1.57; const q = M(g, new THREE.TorusGeometry(.3, .06, 10, 20, 3), o, .4, .42, -.2); q.rotation.y = .6; } },
  { id: 'drum', cost: 3, say: 'A drum! Boom, boom!', make(g) { M(g, cyl(.5, .5, .55), 0xe86a92, 0, .32); M(g, cyl(.46, .46, .03), 0xfff1d6, 0, .61); for (const y of [.07, .59]) M(g, new THREE.TorusGeometry(.5, .05, 10, 40), 0xffc62e, 0, y).rotation.x = 1.57; } },
  { id: 'robot', cost: 5, say: 'Beep beep! Hello, robot!', make(g) { M(g, box(.8, .7, .55), 0x3f7fd0, 0, .72); M(g, box(.62, .46, .46), 0xfff1d6, 0, 1.36); M(g, box(.48, .24, .06), 0x1c3440, 0, 1.38, .23); for (const s of [-1, 1]) { M(g, ball(.055), 0x7df0d2, s * .12, 1.38, .27, { emissive: 0x4be0bb, emissiveIntensity: .8 }); M(g, cyl(.09, .09, .5), 0xffc62e, s * .52, .74); M(g, cyl(.13, .15, .36), 0x3b4a55, s * .2, .18); } M(g, cyl(.02, .02, .25), 0x3b4a55, 0, 1.7); M(g, ball(.08), 0xff5b37, 0, 1.86); } },
  { id: 'slide', cost: 5, say: 'A slide! Whee!', make(g) { const s = M(g, box(.62, .08, 2), 0xffc62e, 0, .72, .28); s.rotation.x = .62; for (const x of [-1, 1]) { const r = M(g, box(.08, .24, 2), 0xff5b37, x * .33, .8, .28); r.rotation.x = .62; M(g, cyl(.05, .05, 1.35), 0x1f8a83, x * .3, .67, -.95); } for (let i = 0; i < 4; i++) M(g, cyl(.035, .035, .6), 0xfff1d6, 0, .25 + i * .3, -.95).rotation.z = 1.57; } },
  { id: 'cake', cost: 3, say: 'Yum! A star cake!', make(g) { M(g, cyl(.6, .5, .1), 0xfff1d6, 0, .05); M(g, cyl(.46, .46, .34), 0xe86a92, 0, .27); M(g, cyl(.3, .3, .28), 0xfff1d6, 0, .57); for (let i = 0; i < 7; i++) M(g, ball(.07), 0xffc62e, Math.cos(i * .9) * .38, .46, Math.sin(i * .9) * .38); M(g, cyl(.03, .03, .22), 0x3f7fd0, 0, .8); M(g, ball(.06), 0xffa41f, 0, .95, 0, { emissive: 0xff8a1f, emissiveIntensity: 1 }); } },
  { id: 'tent', cost: 4, say: 'A tent! Peekaboo!', make(g) { const t = M(g, new THREE.ConeGeometry(.95, 1.5, 6), 0x1f8a83, 0, .75, 0, { flatShading: true }); t.rotation.y = .52; const s = new THREE.Shape(); s.moveTo(-.32, 0); s.lineTo(.32, 0); s.lineTo(0, .85); const d = M(g, new THREE.ShapeGeometry(s), 0x12343b, 0, .02, .84, { side: THREE.DoubleSide }); d.rotation.x = -.5; M(g, ball(.1), 0xffc62e, 0, 1.55); } },
  { id: 'balloons', cost: 3, say: 'Balloons! Up, up, up!', make(g) { [[-.28, 1.5, 0xff5b37], [.26, 1.7, 0xffc62e], [0, 2.05, 0x3f7fd0]].forEach(([x, y, c]) => { M(g, ball(.27), c, x, y).scale.y = 1.2; const s = M(g, cyl(.012, .012, y - .2), 0xfff1d6, x / 2, y / 2); s.rotation.z = -Math.atan2(x, y); }); M(g, box(.3, .2, .3), 0x1f8a83, 0, .1); } },
];
export function makeToy(id) { const g = new THREE.Group(); TOYS.find(t => t.id === id).make(g); g.userData.id = id; return g; }

/* ---------- small pictures for buttons ---------- */
export const PIC = {};
export function drawPictures() {
  const n = 256, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(n, n, false);
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, .1, 50), key = new THREE.DirectionalLight(0xfff4e2, 3); key.position.set(-3, 4, 5); s.add(key, new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.1));
  const shot = (o, dist, y = 0, up = 0) => { s.add(o); c.position.set(0, y + up, dist); c.lookAt(0, y, 0); r.render(s, c); s.remove(o); return r.domElement.toDataURL(); };
  for (const id of Object.keys(BY)) { const p = makePlanet(id, 1); PIC[id] = shot(p, id === 'saturn' ? 8.6 : id === 'uranus' ? 6.6 : id === 'sun' ? 7 : 4.4); }
  for (const t of TOYS) { const g = makeToy(t.id), b = new THREE.Box3().setFromObject(g), z = b.getSize(new THREE.Vector3()); g.rotation.y = t.id === 'slide' ? .9 : .45; PIC[t.id] = shot(g, Math.max(z.x, z.y, z.z) * 2.5 + .5, z.y / 2, .9); }
  ROCKETS.forEach((_, i) => { const g = makeRocket(i); g.rotation.z = -.35; g.position.x = -.4; PIC['rocket' + i] = shot(g, 6.3, 1.1); });
  r.dispose(); r.forceContextLoss();
  // the main canvas has to upload the pictures again for itself
  for (const k in T) T[k].needsUpdate = true;
}
export function lights(root, { sun = 3, sky = .7 } = {}) {
  const d = new THREE.DirectionalLight(0xfff1dc, sun); d.position.set(-4, 5, 7); root.add(d, new THREE.HemisphereLight(0xdfeeff, 0x3a3f52, sky)); return d;
}
