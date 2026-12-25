// A fall through the whole Earth. Time, speed and place come from fall.mjs (real density inside the Earth, no air).
import { THREE, clamp, mix, smooth, hash, v3, orbit, track, stage, matte, frame, loc, people, captions, said, play } from '../lib/kit.js'
import L from './lines.js'
import LAND from './land.js'
import FALL from './fall.js'

const DURATION = L.at(-1).end + 0.95
const T = { back: said(L, 0, 'hole') - 0.1, dig: L[1].t, jump: said(L, 2, 'jump'), centre: said(L, 3, 'center'), pop: said(L, 5, 'pop') + 0.1, stop: said(L, 5, 'stop'), miss: said(L, 7, 'miss'), yoyo: said(L, 7, 'back') + 0.25 }
const secs = (t) => (t < T.miss ? track([[T.jump + 0.35, 0], [T.jump + 0.9, 60], [T.centre, 1145], [T.centre + 0.7, 1230], [L[4].t, 1330], [L[4].end, 2120], [T.pop, 2290]], t) : track([[T.miss, 2290], [T.yoyo, 3300]], t))
const at = (s) => { const k = s % 4580, m = k > 2290 ? 4580 - k : k, i = Math.min(FALL.length - 2, Math.max(0, (m - 10) / 20 | 0)), a = FALL[i], b = FALL[i + 1], f = clamp((m - a[0]) / (b[0] - a[0])); const g = m < 10 ? [6371, 9.8 * m] : m > 2280 ? [-6371 + (2290 - m) ** 2 * 0.0049, 9.8 * (2290 - m)] : [mix(a[1], b[1], f), mix(a[2], b[2], f)]; return { r: g[0], mph: g[1] * 2.23694 } }
if (Math.abs(at(1145).mph - 22188) > 60 || Math.abs(at(1145).r) > 20) throw new Error('centre is wrong')

const st = stage({ shadow: 9, map: 2048, far: 2000 }), { scene, camera, inst } = st
const group = () => { const g = new THREE.Group(); scene.add(g); return g }, planet = group(), tunnel = group(), ice = group()

// ---------- 1. the planet, cut open to the middle ----------
const R = 10, deg = Math.PI / 180
const map = document.createElement('canvas'); map.width = 4096; map.height = 2048
{ const c = map.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 2048); for (const [k, v] of [[0, '#dff1fb'], [0.1, '#3f8fc4'], [0.5, '#1565a8'], [0.9, '#3f8fc4'], [1, '#dff1fb']]) g.addColorStop(k, v); c.fillStyle = g; c.fillRect(0, 0, 4096, 2048)
  const path = () => { c.beginPath(); for (const p of LAND) for (const r of p) r.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](((x + 180) / 360) * 4096, ((90 - y) / 180) * 2048)) }
  c.lineJoin = 'round'; path(); c.strokeStyle = 'rgba(150,225,235,.55)'; c.lineWidth = 16; c.stroke()
  const l = c.createLinearGradient(0, 0, 0, 2048); for (const [k, v] of [[0, '#ffffff'], [0.1, '#f4f8f8'], [0.17, '#7d9b62'], [0.3, '#5c9a4c'], [0.36, '#d9be7f'], [0.43, '#c9b36a'], [0.5, '#3f8f45'], [0.6, '#6aa04e'], [0.68, '#c8b06d'], [0.76, '#6f9d55'], [0.82, '#f4f8f8'], [1, '#ffffff']]) l.addColorStop(k, v); path(); c.fillStyle = l; c.fill('evenodd')
}
const tex = new THREE.CanvasTexture(map); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}float fbm(vec2 p){return n(p)*.55+n(p*2.1+3.)*.28+n(p*4.3+7.)*.17;}'
// colour of the rock at a share of the way out: inner core, outer core, mantle, crust
const ROCK = 'vec3 rock(float r,float q){vec3 ic=mix(vec3(1.,.93,.68),vec3(1.,.98,.88),q),oc=mix(vec3(1.,.55,.08),vec3(1.,.74,.2),q),lm=mix(vec3(.62,.12,.05),vec3(.86,.24,.07),q),um=mix(vec3(.45,.09,.07),vec3(.62,.17,.08),q),cr=mix(vec3(.24,.17,.14),vec3(.42,.31,.24),q);vec3 c=mix(ic,oc,smoothstep(.186,.197,r));c=mix(c,lm,smoothstep(.538,.552,r));c=mix(c,um,smoothstep(.885,.905,r));return pow(mix(c,cr,smoothstep(.9943,.9947,r)),vec3(1.7));}'
const spin = new THREE.Group(); planet.add(spin)
const shell = new THREE.Mesh(new THREE.SphereGeometry(R, 384, 256, Math.PI * 0.75, Math.PI * 1.5), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 })); spin.add(shell)
const cutM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 p;${NOISE}${ROCK}void main(){float r=length(p)/10.,a=atan(p.y,p.x);float q=fbm(vec2(a*9.,r*16.))*.75+fbm(p*2.6)*.35;if(r>.99)q=fbm(p*110.)*.6+fbm(vec2(dot(p,vec2(.45,.89))*900.,dot(p,vec2(.89,-.45))*150.))*.75;vec3 c=rock(r,q);c*=.82+.34*smoothstep(1.,.0,r);c+=vec3(1.,.55,.2)*.35*exp(-pow((r-.19)*9.,2.));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })
const FACE = [-Math.PI / 4, -Math.PI * 0.75].map((y) => { const m = new THREE.Mesh(new THREE.CircleGeometry(R * 0.99995, 1024, -Math.PI / 2, Math.PI), cutM); m.rotation.y = y; spin.add(m); return m })
const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, R * 2.02, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x06121f, side: THREE.DoubleSide })), rim = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, R * 2.005, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x7fe3ff, side: THREE.BackSide })); spin.add(pipe, rim)
const air = new THREE.Mesh(new THREE.SphereGeometry(R * 1.055, 96, 64), new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 nn,v;void main(){vec4 q=modelViewMatrix*vec4(position,1.);nn=normalize(normalMatrix*normal);v=normalize(q.xyz);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec3 nn,v;void main(){float k=pow(clamp(dot(nn,v),0.,1.)*2.6,2.2);gl_FragColor=vec4(vec3(.25,.62,1.)*k,k);}' })); planet.add(air)
const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 1800 }, (_, i) => { const a = hash(i) * 6.283, z = hash(i + 0.5) * 2 - 1, q = Math.sqrt(1 - z * z); return [Math.cos(a) * q * 900, z * 900, Math.sin(a) * q * 900] }).flat(), 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.8 })); planet.add(stars)
const you = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 18), new THREE.MeshBasicMaterial({ color: 0xff3b1f })), halo = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 18), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })); planet.add(you, halo)
// the deepest hole ever dug, at its true size: 7.6 of 3,959 miles
const EL = 63 * deg, DEEP = (12.262 / 6371) * R, digDir = v3(Math.cos(EL) * Math.SQRT1_2, Math.sin(EL), Math.cos(EL) * Math.SQRT1_2), digAt = digDir.clone().multiplyScalar(R), normalA = v3(-Math.SQRT1_2, 0, Math.SQRT1_2)
const scratch = new THREE.Mesh(new THREE.BoxGeometry(0.0011, DEEP, 0.0008).translate(0, -DEEP / 2, 0), new THREE.MeshBasicMaterial({ color: 0xfff27a })); { const x = new THREE.Vector3().crossVectors(digDir, normalA); scratch.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, digDir, normalA)); scratch.position.copy(digAt).addScaledVector(normalA, 0.0006); planet.add(scratch) }

// ---------- 2. inside the hole ----------
const TR = 1.75, tubeU = { r: { value: 1 }, scroll: { value: 0 }, fast: { value: 0 }, t: { value: 0 } }
const tube = new THREE.Mesh(new THREE.CylinderGeometry(TR, TR, 60, 72, 1, true, Math.PI * 0.5, Math.PI), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: tubeU, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform float r,scroll,fast,t;${NOISE}${ROCK}
  void main(){float a=atan(p.x,-p.z),y=p.y-scroll,st=mix(1.,.09,fast);float q=fbm(vec2(a*5.,y*1.4*st))*.7+n(vec2(a*22.,y*3.*st))*.45;vec3 c=rock(r,q);
  c*=(.42+.7*pow(max(cos(a),0.),.7))*mix(vec3(.95,.82,.6),vec3(1.),smoothstep(.12,.4,r));c*=1.-.55*smoothstep(6.,26.,abs(p.y));float line=smoothstep(.93,1.,n(vec2(a*34.,y*.05+floor(a*34.))))*fast;c+=vec3(1.,.9,.75)*line*.7;gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }` })); tunnel.add(tube)
const lamps = inst(new THREE.TorusGeometry(TR - 0.05, 0.045, 8, 48, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: 0xbff3ff }), 16, false, false), specks = inst(new THREE.BoxGeometry(0.02, 1, 0.02), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }), 70, false, false)

// ---------- 3. the two ends, both on ice ----------
const snow = new THREE.Mesh(new THREE.RingGeometry(1.7, 70, 72, 40), matte({ color: 0xdcecf8 })); { const p = snow.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y); p.setZ(i, (r < 1.9 ? 0 : 0.1 * Math.sin(x * 0.9 + 1) * Math.sin(y * 0.8)) + smooth((r - 9) / 26) * (1.6 + 2.4 * hash(Math.round(Math.atan2(y, x) * 5)))) } snow.geometry.rotateX(-Math.PI / 2); snow.geometry.computeVertexNormals() } snow.receiveShadow = true; ice.add(snow)
const throat = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 40, 64, 1, true).translate(0, -20, 0), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { heat: { value: 1 } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform float heat;${NOISE}void main(){float a=atan(p.x,p.z),d=-p.y;float q=fbm(vec2(a*6.,d*1.6));vec3 icy=mix(vec3(.45,.72,.86),vec3(.8,.93,1.),q),rk=mix(vec3(.12,.1,.12),vec3(.25,.19,.18),q);vec3 c=mix(icy,rk,smoothstep(.5,1.3,d+q*.7));c=pow(c,vec3(1.5))*(1.-.8*smoothstep(.6,6.,d));c+=mix(vec3(.05,.4,.75),vec3(1.,.3,.03),heat)*(smoothstep(2.,17.,d)*1.5+smoothstep(14.,34.,d));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); ice.add(throat)
const glow = new THREE.Mesh(new THREE.CircleGeometry(1.75, 48).rotateX(-Math.PI / 2).translate(0, -39, 0), new THREE.MeshBasicMaterial({ color: 0xffd98a })); ice.add(glow)
const lip = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.09, 12, 72).rotateX(Math.PI / 2), matte({ color: 0xffffff })); lip.castShadow = lip.receiveShadow = true; ice.add(lip)
const blocks = inst(new THREE.DodecahedronGeometry(0.4, 0), matte({ color: 0xd9ecf7, flatShading: true }), 26)
const PN = 7, PG = { body: inst(new THREE.SphereGeometry(0.26, 24, 18).scale(1, 1.45, 0.95), matte({ color: 0x1b2430, roughness: 0.6 }), PN), belly: inst(new THREE.SphereGeometry(0.21, 24, 18).scale(1, 1.4, 0.7), matte({ color: 0xffffff }), PN), beak: inst(new THREE.ConeGeometry(0.05, 0.16, 8).rotateX(Math.PI / 2), matte({ color: 0xff9d2e }), PN), foot: inst(new THREE.SphereGeometry(0.08, 10, 8).scale(1, 0.4, 1.4), matte({ color: 0xff9d2e }), PN * 2), wing: inst(new THREE.SphereGeometry(0.16, 12, 10).scale(0.35, 1.25, 0.7).translate(0, -0.14, 0), matte({ color: 0x1b2430 }), PN * 2), white: inst(new THREE.SphereGeometry(0.055, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }), PN * 2, false, false), pupil: inst(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshBasicMaterial({ color: 0x10141c }), PN * 2, false, false) }
const PENG = [[2.35, 2.35], [2.5, 2.9], [2.4, 3.6], [3.4, 3.2], [2.5, 1.65], [3.3, 4.05], [2.5, 4.55]] // distance, direction
const crew = people(st, 1, { 0: { shirt: '#ff5a36', skin: '#e0a878', hair: '#3b2417', pants: '#22406b', hs: [1.06, 1.1, 1.06], size: 1.05 } })
const pack = inst(new THREE.CapsuleGeometry(0.12, 0.14, 4, 10).scale(1, 1, 0.7), matte({ color: 0x2ec4b6 }), 1)
const only = (g) => { planet.visible = g === 0; tunnel.visible = lamps.visible = specks.visible = g === 1; ice.visible = blocks.visible = g === 2; for (const m of Object.values(crew.P)) m.visible = g > 0; pack.visible = g > 0; for (const m of Object.values(PG)) m.visible = g === 2; st.sky.visible = g === 2 }

// ---------- light, screen ----------
const ICE1 = ['#2f7fc4', '#dff0fa', '#fff1d8', 3.4, 30, 40, 1.35], ICE2 = ['#4a63b8', '#ffd9cf', '#ffd2ad', 2.9, 24, -38, 1.5]
const $ = (id) => document.getElementById(id)
$('hud').innerHTML = `<div class="hud l" id="tm"><small>TIME</small><b id="clock"></b></div><div class="hud r" id="sp"><small>MILES AN HOUR</small><b id="mph"></b></div>
<svg id="mini" viewBox="-50 -50 100 100" style="position:fixed;right:5.5vw;top:29vw;width:17vw;overflow:visible"><circle r="46" fill="#7a1a0c" stroke="#58a6d6" stroke-width="5"/><circle r="25" fill="#ff9a1f"/><circle r="9" fill="#fff3c4"/><path d="M0-48V48" stroke="#06121f" stroke-width="7"/><circle id="dot" r="8" fill="#fff" stroke="#0a1420" stroke-width="3"/></svg>
<div id="t1" class="tag"></div><div id="note" style="position:fixed;left:0;right:0;top:22vw;text-align:center;font:800 4.6vw/1.25 Mont;text-shadow:0 .3vw 1.6vw rgb(0 20 40/.8);opacity:0"></div>`
document.documentElement.style.setProperty('--accent', '#7fe3ff')
const cap = captions(L), pin = (id, p, text, on, dy = 0) => { const e = $(id), v = p.clone().project(camera); e.textContent = text; e.style.opacity = on; const half = e.offsetWidth / 2 + innerWidth * 0.03
  e.style.transform = `translate(${clamp(((v.x + 1) / 2) * innerWidth, half, innerWidth - half)}px,${((1 - v.y) / 2) * innerHeight + (dy * innerWidth) / 100}px) translate(-50%,-100%)` }
const fall = (t, k) => ({ gL: 0.3 + Math.sin(t * 13) * 0.3, gR: 0.3 + Math.sin(t * 13 + 2) * 0.3, aL: 2.35 + Math.sin(t * 17) * 0.28 * k, aR: -2.35 + Math.sin(t * 15 + 1) * 0.28 * k, fL: -0.45 + Math.sin(t * 9) * 0.35, fR: 0.4 + Math.sin(t * 9 + 1) * 0.35, open: 1.7, wide: 1.1 })
let scrollAt; { const step = 1 / 240, a = [0]; for (let i = 1; i <= DURATION * 240; i++) a[i] = a[i - 1] + (Math.min(1, at(secs(i * step)).mph / 22188) * 62 + 1.5) * step; scrollAt = (t) => a[Math.min(a.length - 1, Math.round(t * 240))] }

function penguins(t, on, eye) { PENG.forEach(([d, a], i) => {
  const hop = on ? Math.abs(Math.sin(t * 6 + i * 1.7)) * 0.05 * (t > T.stop ? 1 : 0.3) : 0, x = Math.sin(a) * d, z = Math.cos(a) * d, yaw = Math.atan2(eye.x - x, eye.z - z), s = on ? 1 + hash(i) * 0.25 : 0.0001, up = clamp((eye.y - 0.6) * 0.35, -0.5, 0.45)
  frame(x, 0.38 * s + hop, z, yaw, 0, Math.sin(t * 3 + i) * 0.05, s); loc(PG.body, i, 0, 0, 0); loc(PG.belly, i, 0, -0.05, 0.1); loc(PG.beak, i, 0, 0.2 + up * 0.1, 0.27, -up)
  for (const q of [0, 1]) { const o = q ? 1 : -1, k = i * 2 + q; loc(PG.foot, k, 0.1 * o, -0.36, 0.08); loc(PG.wing, k, 0.25 * o, 0.12, 0, 0, 0, o * (0.25 + (on && t > T.stop ? Math.abs(Math.sin(t * 11 + i)) * 0.9 : 0))); loc(PG.white, k, 0.085 * o, 0.25 + up * 0.08, 0.205); loc(PG.pupil, k, 0.085 * o, 0.25 + up * 0.12, 0.245) } }) }
blocks.count = 26; for (let i = 0; i < 26; i++) { const a = hash(i + 3) * 6.283, d = 4.2 + hash(i + 9) * 14; frame(Math.sin(a) * d, 0.05, Math.cos(a) * d, i, i, 0, 0.5 + hash(i) * 1.3); loc(blocks, i, 0, 0, 0) }

function seek(t) {
  t = Math.min(t, DURATION - 0.001)
  const s = secs(t), f = at(s), v = f.mph / 22188, home = t < T.jump + 0.55, out = t >= T.pop - 0.12 && t < T.miss + 0.28
  const far = (t >= T.back && t < L[2].t - 0.12) || t >= T.yoyo, g = far ? 0 : home || out ? 2 : 1; only(g); camera.up.set(0, 1, 0); camera.near = 0.1
  let person = null
  if (g === 0) {
    const yo = t >= T.yoyo, whole = v3(0, 0.6, 0), d0 = 74
    if (!yo) { // out to the planet, down to the scratch, out again
      const a = smooth((t - T.back) / 0.7), into = smooth((t - T.dig - 0.05) / 1.35), away = smooth((t - said(L, 1, "it's") + 0.05) / 1.1), k = into * (1 - away), d = Math.exp(mix(Math.log(mix(24, d0, a)), Math.log(0.105), k)), w = clamp((d - 0.105) / (d0 - 0.105)), dir = v3(mix(0.1, 0.22, a), mix(0.75, 0.14, a), 1).normalize().lerp(v3(-0.05, 0.1, 1).normalize(), k)
      const tip = digAt.clone().addScaledVector(digDir, -DEEP * 0.7), to = tip.clone().lerp(whole.clone().lerp(v3(0, 8, 0), 1 - a), w); camera.near = Math.min(0.1, d * 0.1); st.aim(to.clone().addScaledVector(dir, d), to, 24)
      scratch.scale.set(1, clamp((t - said(L, 1, 'deepest')) / 1.6) || 0.001, 1)
    } else st.aim(v3(Math.sin(t * 0.25) * 10, 8, d0), whole, 24)
    spin.rotation.y = 0; const y = yo ? Math.cos((t - T.yoyo) ** 1.55 * 4.2 + 0.9) * R : R + 0.5; you.position.set(0, y, 0.9); halo.position.set(0, y, 0.3); halo.scale.setScalar(0.95 + 0.08 * Math.sin(t * 20)); you.visible = halo.visible = yo || t < T.dig + 0.4
    const sun = v3(-0.5, 0.55, 0.9).normalize(); st.sunAt(v3(), sun); st.sun.position.copy(sun).multiplyScalar(80); st.sun.color.set('#fff6e6'); st.sun.intensity = 3.6; st.hemi.intensity = 0.55; scene.background = new THREE.Color('#050a16')
  } else if (g === 1) {
    const roll = t < T.miss ? smooth((t - T.centre + 0.05) / 0.75) * Math.PI : Math.PI + 0, sway = Math.sin(t * 1.7) * 0.25, dir = t < T.miss ? 1 : -1 // after the middle, down has become up
    const y = scrollAt(t) * dir, fast = clamp(v * 1.6); camera.up.set(Math.sin(roll), Math.cos(roll), 0)
    st.aim(v3(sway * 1.4, mix(0.6, -0.5, smooth(v)) * Math.cos(roll), 5.6 + v * 1.1), v3(0, 0.15, 0), 50, 0.012 + v * 0.05, t)
    tubeU.r.value = Math.abs(f.r) / 6371; tubeU.scroll.value = y; tubeU.fast.value = fast; tubeU.t.value = t
    for (let i = 0; i < 16; i++) { const p = ((((i * 4.2 + y) % 67.2) + 67.2) % 67.2) - 33.6; frame(0, p, 0, 0, 0, 0, 1); loc(lamps, i, 0, 0, 0, 0, 0, 0, 1, 1 + fast * 3, 1) }
    for (let i = 0; i < 70; i++) { const p = ((((hash(i) * 40 + y * (1.1 + hash(i + 2) * 0.5)) % 40) + 40) % 40) - 20, a = hash(i + 5) * 6.283, q = 0.7 + hash(i + 7) * 0.9; frame(Math.sin(a) * q, p, Math.cos(a) * q, 0, 0, 0, 1); loc(specks, i, 0, 0, 0, 0, 0, 0, 1, 0.06 + fast * 1.9, 1) }
    person = { x: Math.sin(t * 2.1) * 0.12, y: -0.55 + Math.sin(t * 3.3) * 0.08, z: 0.1, yaw: 0.35 + Math.sin(t * 1.3) * 0.5, tumble: Math.sin(t * 1.1) * 0.25 + (t < T.miss ? 0 : Math.PI), lean: Math.sin(t * 1.9) * 0.22, ...fall(t, 0.4 + v) }
    const cA = new THREE.Color('#2a1c1a'), glow = [[0, '#fff0c0'], [0.19, '#ffe9a8'], [0.3, '#ff9d2e'], [0.54, '#ff7a1a'], [0.6, '#b3280e'], [0.9, '#7a1c10'], [1, '#3a2a26']], r = tubeU.r.value; let i = 0; while (i < glow.length - 2 && glow[i + 1][0] < r) i++; cA.set(glow[i][1]).lerp(new THREE.Color(glow[i + 1][1]), clamp((r - glow[i][0]) / (glow[i + 1][0] - glow[i][0])))
    scene.background = cA.clone().multiplyScalar(0.35); st.sun.color.set('#fff2e0'); st.sun.intensity = 2.6; st.hemi.color.copy(cA).lerp(new THREE.Color('#fff'), 0.45); st.hemi.intensity = 1.9; st.sunAt(v3(0, 0, 0), v3(-0.5, 0.7 * Math.cos(roll) + 0.1, 0.9).normalize())
  } else {
    const heat = home ? 1 - smooth((t - said(L, 2, 'heat') + 0.1) / 0.5) * (t >= L[2].t - 0.2 ? 1 : 0) : 0; throat.material.uniforms.heat.value = heat; glow.material.color.set('#6fd3ff').lerp(new THREE.Color('#ffdf9a'), heat).multiplyScalar(2.2)
    const { dir } = st.light([[0, ...(home ? ICE1 : ICE2)], [99, ...(home ? ICE1 : ICE2)]], t); st.sunAt(v3(0, 0, 0), dir); scene.background = null; if (!home) st.hemi.color.set('#cfe2ff')
    if (home) {
      const j = t - T.jump, k = clamp(j / 0.18), up = j > 0 ? j * 4.4 - 15 * j * j : 0, out0 = j > 0 ? clamp(j / 0.42) : 0, z = mix(1.98, 0.2, out0)
      person = { x: 0, y: 0.09 + up, z: -z, yaw: 0.0, nod: j > 0 ? 0.3 : 0.34 + Math.sin(t * 2) * 0.08, aL: 0.25 + (j > -0.35 ? smooth((j + 0.35) * 4) * 2 : Math.sin(t * 5) * 0.06), aR: -0.25 - (j > -0.35 ? smooth((j + 0.35) * 4) * 2 : Math.sin(t * 5) * 0.06), open: j > -0.2 ? 1.6 : 0.6, fL: out0 * -0.6, fR: out0 * 0.5 }
      if (t < T.back) { const e = smooth(t / T.back); st.aim(v3(mix(0.3, 0.6, e), mix(4.3, 5.4, e), mix(1.5, 2.1, e)), v3(0, mix(-0.2, -0.9, e), mix(-1.05, -0.65, e)), 58) }
      else { const e = (t - L[2].t + 0.12) / (T.jump + 0.55 - L[2].t); st.aim(v3(mix(2.6, 1.4, e), mix(1.0, 2.5, smooth(e * 1.2)), mix(4.4, 3.7, e)), v3(0, mix(0.95, 0.35, e), -0.8), 46) }
      penguins(t, false, v3())
    } else { // feet first: whoever jumps in standing comes out standing on their head
      const u = t - T.pop, rise = 1 - (1 - clamp((u + 0.12) / (T.stop - T.pop + 0.12))) ** 2.6, drop = Math.max(0, t - T.miss), y = mix(-0.9, 1.25, rise) + Math.sin(t * 2.5) * 0.02 - 11 * drop * drop, grab = smooth((t - said(L, 6, 'grab')) / 0.35), slip = smooth((t - T.miss) / 0.12)
      person = { x: mix(0, 0.62, grab) * (1 - slip * 0.6), y: y - 0.55, z: mix(0, 0.25, grab), yaw: Math.PI + 0.35 - grab * 0.55, tumble: Math.PI, lean: Math.sin(t * 2) * 0.08 - grab * 0.35, aL: mix(2.2, 1.75, grab) + Math.sin(t * (grab ? 21 : 7)) * 0.2, aR: mix(-2.2, -1.5, grab) + Math.sin(t * (grab ? 19 : 7) + 1) * 0.2, fL: -0.35 + Math.sin(t * 6) * 0.3, fR: 0.3 + Math.sin(t * 6 + 1) * 0.3, open: 1.6 }
      const e = smooth((t - T.pop) / 1.6), z = smooth((t - L[6].t) / 0.5); st.aim(v3(mix(-1.2, -2.2, e) + z * 0.9, mix(1.6, 1.5, e) + z * 0.5, mix(8.4, 7.2, e) - z * 1.5), v3(mix(0.2, 0.5, e), 0.75, 0), 40)
      penguins(t, true, v3(person.x, y, person.z))
    }
  }
  if (person) { crew.pose(0, t, person); loc(pack, 0, 0, 0.62, -0.19) }
  const inside = t > T.jump + 0.3 && t < T.yoyo + 9, yo = t >= T.yoyo, show = clamp((t - T.jump - 0.3) * 5)
  for (const id of ['tm', 'sp', 'mini']) $(id).style.opacity = inside ? show * (id !== 'tm' && yo ? 0 : 1) : 0
  const clock = yo ? 3300 + (t - T.yoyo) ** 1.8 * 5200 : s, hh = clock / 3600 | 0, p2 = (n) => String(n | 0).padStart(2, '0'); $('clock').textContent = hh ? `${hh}:${p2((clock % 3600) / 60)}:${p2(clock % 60)}` : `${(clock / 60) | 0}:${p2(clock % 60)}`
  $('mph').textContent = (g === 2 && out && t > T.stop - 0.05 && t < T.miss ? 0 : Math.round(f.mph / 10) * 10).toLocaleString('en-US'); $('mph').style.color = Math.abs(t - T.centre - 0.3) < 0.7 ? '#ffd23e' : '#fff'; $('mph').style.scale = 1 + 0.16 * Math.max(0, 1 - Math.abs(t - T.centre - 0.12) / 0.3)
  $('dot').setAttribute('cy', (-f.r / 6371) * 46)
  const digging = t > said(L, 1, 'seven') - 0.1 && t < L[2].t - 0.12; pin('t1', digAt.clone().addScaledVector(digDir, 0.002), digging && t > said(L, 1, "it's") ? 'Deepest hole ever: 7.6 miles' : '7.6 miles', digging ? clamp((t - said(L, 1, 'seven') + 0.1) * 8) : 0, -3); $('t1').style.background = '#ffd23e'; $('t1').style.color = '#0a1420'
  const note = t > L[2].t && t < T.jump - 0.1 ? 'Drilled pole to pole, so the spin\nof the Earth can’t hit you with the wall' : ''; $('note').innerText = note; $('note').style.opacity = note ? clamp((t - L[2].t) * 5) : 0
  cap(t); st.draw()
}
const N = L.map((l) => l.t)
window.DBG = { T }
play(DURATION, seek)
