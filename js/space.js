// The sky behind the home screen: the glow of the Milky Way and 27,000 sharp stars. tools/sky.py makes both files from a real star map.
import * as THREE from './vendor/three.js';

const FAR = 'mat3(modelViewMatrix) * position';          // only the direction counts, so the stars stay infinitely far away
export async function loadStars() {
  try { const { n, data } = await (await fetch('tex/stars.json')).json(), b = Uint8Array.from(atob(data), c => c.charCodeAt()); return b.length === n * 8 ? b : null; } catch { return null; }
}
export function makeSpace(map, stars) {
  const g = new THREE.Group(); map.colorSpace = THREE.NoColorSpace; map.anisotropy = 1;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 32), new THREE.ShaderMaterial({
    uniforms: { map: { value: map } }, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: `varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * vec4(${FAR}, 1.); }`,
    // the picture is stored brighter than it is shown; the tiny noise hides the steps between dark shades
    fragmentShader: 'uniform sampler2D map; varying vec2 v; void main() { vec3 c = texture2D(map, v).rgb; c *= c * .58; float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); gl_FragColor = vec4(c + (n - .5) / 170., 1.); }',
  }));
  dome.renderOrder = -10;
  const n = stars.length / 8, d = new DataView(stars.buffer), p = new Float32Array(n * 3), a = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) p[i * 3 + k] = (d.getUint16(i * 8 + k * 2, true) / 65535 * 2 - 1) * 300; a[i * 2] = stars[i * 8 + 6] / 255; a[i * 2 + 1] = stars[i * 8 + 7] / 255; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('look', new THREE.BufferAttribute(a, 2));
  const dots = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: { px: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    // look.x: brightness, look.y: 0 blue-white ... 1 orange
    vertexShader: `attribute vec2 look; uniform float px; varying vec3 c; varying float s, big; void main() {
      gl_Position = projectionMatrix * vec4(${FAR}, 1.); s = (1.5 + look.x * 3.6 + smoothstep(.34, 1., look.x) * 17.) * px; gl_PointSize = s; big = smoothstep(.34, .6, look.x);
      c = mix(mix(vec3(.62, .76, 1.), vec3(1., .98, .95), smoothstep(.1, .5, look.y)), vec3(1., .72, .46), smoothstep(.55, 1., look.y)) * min(1., .12 + look.x * 2.3); }`,
    // a sharp core; bright stars also get a soft halo and faint rays, as in a photograph
    fragmentShader: `varying vec3 c; varying float s, big; void main() { vec2 q = gl_PointCoord * 2. - 1.; float r = length(q), e = 1. - smoothstep(.75, 1., r);
      float core = exp(-r * r * mix(3.2, 60., big)), halo = big * .2 * exp(-r * 4.2), ray = big * .34 * (exp(-abs(q.x) * 34.) * exp(-abs(q.y) * 3.6) + exp(-abs(q.y) * 34.) * exp(-abs(q.x) * 3.6));
      gl_FragColor = vec4(mix(c, vec3(1.), core * big * .75) * (core + halo + ray) * e, 1.); }`,
  }));
  dots.onBeforeRender = r => { dots.material.uniforms.px.value = r.getPixelRatio(); }; dome.frustumCulled = dots.frustumCulled = false; g.add(dome, dots);
  // Turned so that the bright middle of the Milky Way stands at the upper right of the first view and its band runs down to the lower left.
  const wide = innerWidth > innerHeight, e = wide ? .62 : 1.05, F = new THREE.Vector3(-Math.sin(.5) * Math.cos(e), -Math.sin(e), -Math.cos(.5) * Math.cos(e)), R = F.clone().cross(new THREE.Vector3(0, 1, 0)).normalize(), U = R.clone().cross(F), to = (x, y) => F.clone().addScaledVector(R, x).addScaledVector(U, y).normalize();
  const X = wide ? to(.33, .2) : to(.13, .2), Y = X.clone().cross(wide ? to(-.36, -.3) : to(-.2, -.3)).normalize(); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, X.clone().cross(Y)));
  return g;
}
