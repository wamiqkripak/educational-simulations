// Shared by the three Shorts: stage, sky, instanced parts, one hundred little people, captions.
import * as THREE from '../vendor/three/three.module.js'
export { THREE }
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k
export const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k) }
export const hash = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) }
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const orbit = (c, r, h, a) => v3(c.x + Math.sin(a) * r, c.y + h, c.z + Math.cos(a) * r)
/** value at t from [[t, v], ...] in order */
export const track = (keys, t) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [a, x] = keys[i - 1], [b, y] = keys[i]; return mix(x, y, (t - a) / (b - a)) } return keys.at(-1)[1] }
export const back = (keys, v) => { for (let i = 1; i < keys.length; i++) if (v < keys[i][1]) { const [a, x] = keys[i - 1], [b, y] = keys[i]; return mix(a, b, clamp((v - x) / (y - x || 1))) } return Infinity }

export function stage({ fov = 40, shadow = 13, map = 2048, near = 0.1, far = 900 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
  renderer.setSize(innerWidth, innerHeight); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping
  document.body.prepend(renderer.domElement)
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, innerWidth / innerHeight, near, far)
  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(map, map)
  Object.assign(sun.shadow.camera, { left: -shadow, right: shadow, top: shadow, bottom: -shadow, near: 1, far: 140 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03
  const hemi = new THREE.HemisphereLight(0xffffff, 0x446688, 1.1); scene.add(sun, sun.target, hemi)
  const sky = new THREE.Mesh(new THREE.SphereGeometry(far * 0.7, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sunDir: { value: v3(0, 1, 0) }, sunCol: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 d;uniform vec3 top,low,sunDir,sunCol;void main(){vec3 n=normalize(d);float h=pow(clamp(n.y,0.,1.),.55);vec3 c=mix(low,top,h);float s=max(dot(n,sunDir),0.);c+=sunCol*(pow(s,900.)*2.5+pow(s,18.)*.28);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }))
  scene.add(sky)
  const inst = (geo, mat, n, cast = true, receive = true) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = cast; m.receiveShadow = receive; m.frustumCulled = false; m.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(m); all.push(m); return m }, all = []
  const aim = (pos, to, f, shake = 0, t = 0) => { camera.position.copy(pos).add(v3(Math.sin(t * 91), Math.sin(t * 77), 0).multiplyScalar(shake)); camera.fov = f; camera.updateProjectionMatrix(); camera.lookAt(to); camera.updateMatrixWorld(); sky.position.copy(camera.position) }
  /** colours and sun on the film clock: [t, sky top, sky low, sun colour, strength, height, turn, fill, ...more colours] */
  const light = (keys, t) => {
    let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= t) i++
    const a = keys[i], b = keys[i + 1], k = smooth((t - a[0]) / (b[0] - a[0])), c = (n) => new THREE.Color(a[n]).lerp(new THREE.Color(b[n]), k), v = (n) => mix(a[n], b[n], k)
    const e = THREE.MathUtils.degToRad(v(5)), z = THREE.MathUtils.degToRad(v(6)), dir = v3(Math.sin(z) * Math.cos(e), Math.sin(e), Math.cos(z) * Math.cos(e))
    sun.color = c(3); sun.intensity = v(4); hemi.intensity = v(7); hemi.color = c(2).lerp(new THREE.Color('#ffffff'), 0.4)
    const u = sky.material.uniforms; u.top.value = c(1); u.low.value = c(2); u.sunCol.value = c(3); u.sunDir.value.copy(dir)
    return { dir, c, v }
  }
  const sunAt = (c, dir) => { sun.target.position.copy(c); sun.target.updateMatrixWorld(); sun.position.copy(dir).multiplyScalar(60).add(c) }
  const draw = () => { for (const m of all) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true } renderer.render(scene, camera) }
  return { renderer, scene, camera, sun, hemi, sky, inst, aim, light, sunAt, draw }
}
export const matte = (o = {}) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o })
export const M = new THREE.Matrix4(), L4 = new THREE.Matrix4()
const Q = new THREE.Quaternion(), E = new THREE.Euler(), V = v3(), S = v3()
/** put copy i of a part at a place inside the frame M */
export const loc = (m, i, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => m.setMatrixAt(i, L4.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)).premultiply(M))
export const frame = (x, y, z, yaw = 0, rx = 0, rz = 0, s = 1) => M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, yaw, rz, 'YXZ')), S.setScalar(s))

const SKIN = ['#f2c9a1', '#e0a878', '#c68642', '#8d5524', '#5c3a21', '#ffdbb8'], SHIRT = ['#e76f51', '#2a9d8f', '#f4a261', '#457b9d', '#f1faee', '#6d8f71', '#cdb4db', '#8ecae6', '#ffb703', '#bc6c25'], HAIR = ['#1d1a18', '#3b2417', '#6b4226', '#c9a26b', '#15151d', '#8c3b1f'], PANTS = ['#2b2d42', '#3d405b', '#6b705c', '#1d3557', '#7f5539']
export function people(st, n, looks = {}) {
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10), i = st.inst
  const P = {
    torso: i(cap(0.165, 0.24), matte(), n), hips: i(cap(0.15, 0.06), matte(), n), legL: i(cap(0.068, 0.24).translate(0, -0.17, 0), matte(), n), legR: i(cap(0.068, 0.24).translate(0, -0.17, 0), matte(), n),
    armL: i(cap(0.052, 0.27).translate(0, -0.16, 0), matte(), n), armR: i(cap(0.052, 0.27).translate(0, -0.16, 0), matte(), n), handL: i(new THREE.SphereGeometry(0.062, 10, 8).translate(0, -0.36, 0), matte(), n), handR: i(new THREE.SphereGeometry(0.062, 10, 8).translate(0, -0.36, 0), matte(), n),
    head: i(new THREE.SphereGeometry(0.185, 24, 18), matte({ roughness: 0.7 }), n), hair: i(new THREE.SphereGeometry(0.195, 20, 14, 0, 6.2832, 0, 1.65).rotateX(-0.38), matte(), n),
    eyes: i(new THREE.SphereGeometry(0.026, 10, 8), new THREE.MeshBasicMaterial({ color: 0x17120f }), n * 2, false, false), mouth: i(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshBasicMaterial({ color: 0x6b2a22 }), n, false, false),
  }
  const look = Array.from({ length: n }, (_, k) => ({ shirt: SHIRT[(hash(k) * 10) | 0], skin: SKIN[(hash(k + 0.3) * 6) | 0], hair: HAIR[(hash(k + 0.6) * 6) | 0], pants: PANTS[(hash(k + 0.9) * 5) | 0], hs: [1.05 + hash(k + 5) * 0.25, 1 + hash(k + 6) * 0.4, 1.05 + hash(k + 7) * 0.2], size: 0.94 + hash(k + 8) * 0.14, ...looks[k] }))
  const c = (m, k, v) => m.setColorAt(k, new THREE.Color(v))
  look.forEach((l, k) => { for (const m of [P.torso, P.armL, P.armR]) c(m, k, l.shirt); for (const m of [P.handL, P.handR, P.head]) c(m, k, l.skin); c(P.hair, k, l.hair); for (const m of [P.hips, P.legL, P.legR]) c(m, k, l.pants); c(P.mouth, k, '#fff'); c(P.eyes, k * 2, '#fff'); c(P.eyes, k * 2 + 1, '#fff') })
  /** x, y, z are where the feet stand. a: arms out, g: arms forward, f: legs forward, open: mouth, smile */
  const pose = (k, t, { x, y, z, yaw = 0, tumble = 0, lean = 0, aL = 0.12, aR = -0.12, gL = 0, gR = 0, fL = 0, fR = 0, open = 0.5, wide = 1, hide = false, s = 1, nod = 0 }) => {
    const l = look[k], q = hide ? 0.0001 : l.size * 1.12 * s
    M.makeTranslation(x, y + 0.5 * q, z).multiply(L4.makeRotationY(yaw)).multiply(L4.makeRotationX(tumble)).multiply(L4.makeRotationZ(lean)).multiply(L4.makeTranslation(0, -0.5 * q, 0)).multiply(L4.makeScale(q, q, q))
    loc(P.torso, k, 0, 0.62, 0); loc(P.hips, k, 0, 0.42, 0, 0, 0, 0, 0.98, 1, 0.95); loc(P.legL, k, 0.085, 0.4, 0, fL); loc(P.legR, k, -0.085, 0.4, 0, fR)
    loc(P.armL, k, 0.205, 0.8, 0, -gL, 0, aL); loc(P.handL, k, 0.205, 0.8, 0, -gL, 0, aL); loc(P.armR, k, -0.205, 0.8, 0, -gR, 0, aR); loc(P.handR, k, -0.205, 0.8, 0, -gR, 0, aR)
    const hy = 1.075, dz = nod * 0.06; loc(P.head, k, 0, hy - nod * 0.02, dz, nod); loc(P.hair, k, 0, hy + 0.012 - nod * 0.02, dz - 0.012, nod, 0, 0, ...l.hs)
    const blink = (t * 0.37 + hash(k + 11)) % 1 < 0.025 ? 0.1 : 1, ny = nod * 0.17
    loc(P.eyes, k * 2, 0.066, hy + 0.012 - ny, 0.17 + dz, 0, 0, 0, 1, 1.35 * blink, 0.6); loc(P.eyes, k * 2 + 1, -0.066, hy + 0.012 - ny, 0.17 + dz, 0, 0, 0, 1, 1.35 * blink, 0.6); loc(P.mouth, k, 0, hy - 0.075 - ny, 0.168 + dz, 0, 0, 0, 1.15 * wide, 0.45 + (open - 0.5) * 1.1, 0.5)
  }
  return { P, look, pose }
}

/** word captions, two or three words at a time, the spoken one in colour */
export function captions(lines, hot = []) {
  const chunks = []
  for (const l of lines) { let c = []; const push = () => { if (c.length) chunks.push(c); c = [] }
    for (const w of l.words) { const len = c.reduce((a, x) => a + x[0].length + 1, 0); if (c.length === 3 || (c.length && len + w[0].length > 15)) push(); c.push(w); if (/[.,?!]$/.test(w[0])) push() } push() }
  const el = document.getElementById('cap'); let was = -1
  return (t) => {
    let i = chunks.findLastIndex((c) => t >= c[0][1] - 0.04); const c = chunks[i], next = chunks[i + 1]
    if (!c || t > (next ? Math.min(next[0][1], c.at(-1)[2] + 0.45) : c.at(-1)[2] + 0.5)) { el.style.opacity = 0; return }
    if (i !== was) { el.innerHTML = c.map((w) => `<span>${w[0].replace(/[.,]$/, '')}</span>`).join(' '); was = i }
    const k = clamp((t - c[0][1] + 0.04) / 0.13); el.style.opacity = 1; el.style.scale = 0.82 + 0.18 * (1 - (1 - k) ** 3) + 0.05 * Math.sin(k * Math.PI);
    [...el.children].forEach((s, q) => { s.className = t >= c[q][1] - 0.02 && (q === c.length - 1 || t < c[q + 1][1] - 0.02) ? 'on' : '' })
  }
}
/** start of a word in a line: at(lines, 3, 'eight') */
export const said = (lines, i, w, end = false) => { const x = lines[i].words.find((q) => q[0].toLowerCase().replace(/[^a-z0-9']/g, '') === w); if (!x) throw new Error('no word ' + w + ' in line ' + i); return x[end ? 2 : 1] }
export function play(DURATION, seek) {
  window.OPENER = { DURATION, seek, ready: true }
  if (!location.search.includes('clean')) { const t0 = performance.now(), go = (n) => { seek(((n - t0) / 1000) % DURATION); requestAnimationFrame(go) }; requestAnimationFrame(go) }
}
