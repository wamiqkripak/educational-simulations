// Rising sea: a real run (seed 17) of sim.js, filmed. Every number and every death on screen comes from that run.
import { THREE, clamp, mix, smooth, hash, v3, orbit, track, back, stage, matte, frame, loc, captions, said, play } from '../lib/kit.js'
import L from './lines.js'
import { run, ground, sea, YEARS } from './sim.js'

const SEED = 17, HER = 81, { all, log, live } = run(SEED)
const root = (c) => { while (c.mum >= 0) c = all[c.mum]; return c.id }
const fam = all.map(root), stand = live.filter((c) => c.fin < 0.45), swim = live.filter((c) => c.fin >= 0.45), mean = (a, k) => a.reduce((s, c) => s + c[k], 0) / a.length
const legs0 = mean(all.filter((c) => c.mum < 0), 'leg'), GREW = mean(stand, 'leg') / legs0
{ // the words of the film against the log
  const ok = (c, m) => { if (!c) throw new Error('the words do not match the simulation: ' + m) }, y = (n) => log[n - 1]
  ok(y(20).drown === 22, 'wave of year 20'); ok(y(67).alive === 28, '28 left'); ok(y(74).land > 0 || y(75).land === 0, 'island gone'); ok(y(75).land === 0, 'island gone')
  ok(GREW > 8.4 && GREW < 9, 'almost nine times: ' + GREW); ok(swim.length > 20, 'fins'); ok(live.length === 100 && live.every((c) => fam[c.id] === HER), 'all from her')
}
const DURATION = L.at(-1).end + 1.15, back0 = said(L, 7, 'all') - 0.1 // the last line goes back to the first day
const YEAR = [[0, 0], [said(L, 0, 'then'), 0], [L[0].end, 1.2], [L[1].t, 1.6], [said(L, 1, 'and'), 11], [L[1].end, 16.6], [L[2].t + 0.35, 19.25], [L[2].end + 0.1, 20.75], [L[3].t + 0.15, 60], [said(L, 3, 'only') + 0.25, 67.36], [L[3].end + 0.1, 67.5], [L[4].t + 0.5, 72], [L[4].end, 75.3], [L[5].t, 77], [L[5].end, 95], [L[6].end, 99], [back0, 100]]
const yearAt = (t) => (t >= back0 ? 0 : track(YEAR, t)), filmAt = (y) => (y <= 0 ? -9 : back(YEAR, y))

// ---------- births, deaths and paths on the film clock ----------
const waveFrom = (y) => y - 0.55, waveTo = (y) => y + 0.35, WX = 15 // a wave crosses the island from left to right
const life = all.map((c) => {
  const x = c.path.at(-1)[1], hit = c.end === 'drown' && log[c.y1 - 1]?.wave ? mix(waveFrom(c.y1), waveTo(c.y1), (x + WX) / (2 * WX)) : c.y1 + (hash(c.id) - 0.5) * 0.5
  return { a: c.mum < 0 ? -9 : filmAt(c.y0 + 0.08 + hash(c.id + 0.5) * 0.27), d: c.y1 === Infinity ? Infinity : filmAt(hit) }
})
const spot = (c, y) => { const p = c.path, k = clamp(y - p[0][0], 0, p.length - 1), i = Math.min(p.length - 1, k | 0), j = Math.min(p.length - 1, i + 1), e = smooth((k - i) * 1.5); return [mix(p[i][1], p[j][1], e), mix(p[i][2], p[j][2], e)] }
const where = (c, y, w) => { let x = 0, z = 0; for (const o of [-1, -0.5, 0, 0.5, 1]) { const s = spot(c, y + o * w); x += s[0] / 5; z += s[1] / 5 } return [x, z] }
const aliveAt = (t) => (t >= back0 ? 100 : life.filter((l) => l.a <= t && l.d > t).length)

// ---------- the world ----------
const st = stage({ shadow: 12, map: 3072 }), { scene, camera, inst } = st
scene.fog = new THREE.Fog(0xffffff, 60, 260)
const SEG = 200, SIZE = 70, land = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG).rotateX(-Math.PI / 2)
const bump = (x, z) => Math.sin(x * 2.1 + Math.sin(z * 1.7)) * Math.sin(z * 2.3 + 1) * 0.035
const floor = (x, z) => { const r = Math.hypot(x, z); return ground(x, z) - (r > 11 ? (r - 11) * 0.12 : 0) }
{ const p = land.attributes.position, col = [], a = new THREE.Color(), pal = ['#caa66a', '#f3dca4', '#8fcb5f', '#5fae4f', '#3f8f4a', '#cfc8b8'].map((c) => new THREE.Color(c))
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = floor(x, z) + bump(x, z); p.setY(i, h)
    const k = h + bump(z * 1.3, x) * 3; if (k < -0.1) a.lerpColors(pal[0], pal[1], smooth((k + 3) / 2.9)); else if (k < 0.25) a.copy(pal[1]); else if (k < 0.5) a.lerpColors(pal[1], pal[2], (k - 0.25) / 0.25); else if (k < 1.7) a.lerpColors(pal[2], pal[3], (k - 0.5) / 1.2); else a.lerpColors(pal[3], pal[4], clamp((k - 1.7) / 1)); col.push(a.r, a.g, a.b) }
  land.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); land.computeVertexNormals() }
const isle = new THREE.Mesh(land, matte({ vertexColors: true })); isle.receiveShadow = isle.castShadow = true; scene.add(isle)

// trees go under and fall
const TREES = Array.from({ length: 700 }, (_, i) => { const a = hash(i) * 6.283, r = Math.sqrt(hash(i + 0.4)) * 7; return { x: Math.cos(a) * r, z: Math.sin(a) * r, s: 0.7 + hash(i + 0.7) * 0.7, i } }).filter((p) => { p.y = ground(p.x, p.z); return p.y > 0.55 && all.filter((c) => c.mum < 0).every((c) => Math.hypot(c.path[0][1] - p.x, c.path[0][2] - p.z) > 0.45) }).slice(0, 34)
const trunk = inst(new THREE.CylinderGeometry(0.05, 0.09, 0.8, 7).translate(0, 0.4, 0), matte({ color: 0x8a5f3c }), TREES.length), crown = inst(new THREE.IcosahedronGeometry(0.42, 2), matte({ color: 0x3d9a56 }), TREES.length * 3)

// the sea: depth from the real ground, one long crest when a wave comes
const GL_GROUND = 'float ground(vec2 p){float r=length(p),a=atan(p.y,p.x),e=1.+.12*sin(a*3.+1.)+.07*sin(a*5.);return 3.1*exp(-pow(r/(4.4*e),2.))+1.35*exp(-(pow(p.x-4.6,2.)+pow(p.y-2.2,2.))/7.)+exp(-(pow(p.x+4.8,2.)+pow(p.y-1.5,2.))/9.)-.0052*r*r-.25-max(r-11.,0.)*.12;}'
const U = { time: { value: 0 }, crest: { value: v3(-99, 0, 1.5) }, deep: { value: new THREE.Color() }, shallow: { value: new THREE.Color() }, foam: { value: new THREE.Color() }, skyc: { value: new THREE.Color() }, fogc: { value: new THREE.Color() }, sunDir: st.sky.material.uniforms.sunDir, sunCol: st.sky.material.uniforms.sunCol, under: { value: 0 }, clear: { value: 0 } }
const water = new THREE.Mesh(new THREE.PlaneGeometry(400, 400, 1, 1), null)
water.geometry = new THREE.PlaneGeometry(90, 90, 260, 260).rotateX(-Math.PI / 2)
water.material = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: U,
  vertexShader: `varying vec3 w;varying float cr;uniform vec3 crest;uniform float time;void main(){vec4 p=modelMatrix*vec4(position,1.);float bend=p.z*p.z*.012;cr=exp(-pow((p.x+bend-crest.x)/crest.z,2.));float back=exp(-pow((p.x+bend-crest.x+crest.z*1.6)/(crest.z*2.2),2.));p.y+=crest.y*(cr*.8+back*.35)+.035*sin(p.x*1.3+time*1.6)*sin(p.z*1.1-time*1.2);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader: `varying vec3 w;varying float cr;uniform float time,under,clear;uniform vec3 crest,deep,shallow,foam,skyc,sunDir,sunCol,fogc;${GL_GROUND}
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  float wave(vec2 p){return n(p*.55+time*.35)*.6+n(p*1.3-time*.5)*.28+n(p*3.1+vec2(time*.7,-time*.4))*.12;}
  void main(){vec2 p=w.xz;float e=.12;float a=wave(p);vec3 N=normalize(vec3(a-wave(p+vec2(e,0)),e*2.4,a-wave(p+vec2(0,e))));
  vec3 V=normalize(cameraPosition-w);if(under>.5){float g=pow(clamp(dot(-V,vec3(0,1,0)),0.,1.),1.6);vec3 c=mix(deep*1.2,vec3(.75,1.,.98),g*(.55+.75*a));gl_FragColor=vec4(c,mix(.93,.4,smoothstep(.25,.7,g)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  return;}
  float fr=pow(1.-max(dot(N,V),0.),4.),d=w.y-ground(p);
  vec3 c=mix(shallow,deep,smoothstep(0.,3.4,d+a*.5));float lip=clamp(cr*crest.y*1.4,0.,1.);fr*=1.-lip*.85;c=mix(c,skyc,fr*.7);c=mix(c,shallow*.9,lip*.55);
  float ring=smoothstep(.13,.0,abs(d-.07-.05*sin(time*1.7+a*7.)))*.9+smoothstep(.05,.0,abs(d-.36-.1*sin(time*1.1+a*5.)))*.35*step(.45,a);
  float q=n(p*vec2(1.6,.9)+time*.8)*.6+n(p*4.+time)*.4,s=p.x+p.y*p.y*.012-crest.x;float top=min(1.,crest.y*1.6)*(smoothstep(.62,1.05,cr*.8+n(p*vec2(3.2,1.1)+time)*.45)*(.35+.5*n(p*7.+time*2.))+smoothstep(-5.,-.3,s)*step(s,0.)*smoothstep(.5,.8,q)*.55);
  c=mix(c,foam,clamp(ring+top,0.,1.));vec3 H=normalize(V+sunDir);c+=sunCol*pow(max(dot(N,H),0.),220.)*.9;
  float f=smoothstep(60.,260.,length(cameraPosition-w));c=mix(c,fogc,f);gl_FragColor=vec4(c,mix(.42,.93,smoothstep(0.,3.2,d))*mix(1.,.3,clear)+fr*.2);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` })
scene.add(water)
const farSea = new THREE.Mesh(new THREE.RingGeometry(44, 600, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0f6f93 })); scene.add(farSea)

// ---------- the creatures ----------
const N = 460, BODY = 0.3, C = {
  body: inst(new THREE.SphereGeometry(BODY, 40, 28).scale(1, 1.08, 0.94), matte({ roughness: 0.6 }), N), belly: inst(new THREE.SphereGeometry(0.2, 32, 24).scale(1, 0.82, 0.8), matte({ roughness: 0.7 }), N),
  leg: inst(new THREE.CylinderGeometry(0.052, 0.06, 1, 8).translate(0, -0.5, 0), matte(), N * 2), knee: inst(new THREE.SphereGeometry(0.075, 10, 8), matte(), N * 2), foot: inst(new THREE.SphereGeometry(0.095, 12, 8).scale(1, 0.55, 1.45).translate(0, 0, 0.05), matte(), N * 2),
  white: inst(new THREE.SphereGeometry(0.092, 14, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 }), N * 2, false), pupil: inst(new THREE.SphereGeometry(0.052, 12, 10), new THREE.MeshBasicMaterial({ color: 0x14101a }), N * 2, false, false), glint: inst(new THREE.SphereGeometry(0.017, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), N * 2, false, false),
  mouth: inst(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: 0x5c1f2a }), N, false, false), fin: inst(new THREE.SphereGeometry(0.2, 14, 10).scale(1, 0.22, 0.62).translate(0.17, 0, 0), matte({ roughness: 0.6 }), N * 2), tail: inst(new THREE.ConeGeometry(0.2, 0.36, 12).scale(1, 1, 0.3).rotateX(Math.PI / 2).translate(0, 0, -0.1), matte({ roughness: 0.6 }), N),
  petal: inst(new THREE.SphereGeometry(0.07, 10, 8).scale(1, 0.4, 0.62).translate(0.075, 0, 0), matte({ color: 0xffffff }), 5), heart: inst(new THREE.SphereGeometry(0.052, 10, 8), matte({ color: 0xffc93c }), 1),
}
const drops = inst(new THREE.SphereGeometry(0.07, 6, 5), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, transparent: true, opacity: 0.92 }), 900, false, false), bubbles = inst(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xd8fffb, transparent: true, opacity: 0.65 }), 160, false, false)
const PAL = ['#ffd23e', '#ff9f43', '#7ed6a5', '#54a0ff', '#a66cff', '#f7f1e3', '#c8e04a', '#4fd1d9'], HERS = '#ff5470'
const tint = (id) => (fam[id] === HER ? HERS : PAL[(hash(fam[id] + 0.17) * 8) | 0]), cA = new THREE.Color(), cB = new THREE.Color(), GREY = new THREE.Color('#b9bdc4')
const crestAt = (y) => { const n = Math.round(y + 0.1); const g = log[n - 1]; if (!g?.wave || y < waveFrom(n) || y > waveTo(n)) return [-99, 0]; return [mix(-WX, WX, (y - waveFrom(n)) / (waveTo(n) - waveFrom(n))), g.wave * 2.6] }

let flash = 0
function creature(i, c, t, y, w, S, cam) {
  const l = life[c.id], home = t >= back0, [x, z] = home ? c.path[0].slice(1) : where(c, y, w), [x2, z2] = home ? [x, z] : where(c, y + 0.18, w), g = floor(x, z), speed = Math.hypot(x2 - x, z2 - z) / 0.18
  const born = home || (c.y0 > 20 && c.y0 < 61) ? 1 : smooth((t - l.a) / 0.28), dead = home ? 0 : clamp((t - l.d) / 0.75), depth = S - g, swims = c.fin >= 0.45 && depth > c.leg + 0.1, ph = hash(c.id + 2) * 6.28
  const crest = U.crest.value, lift = crest.y * 0.8 * Math.exp(-(((x + z * z * 0.012 - crest.x) / crest.z) ** 2)), her = c.id === HER
  let py = g + c.leg + BODY * 0.85, rx = 0, rz = 0, yaw = speed > 0.15 ? Math.atan2(x2 - x, z2 - z) : ph
  const near = Math.hypot(cam.x - x, cam.y - py, cam.z - z), look = Math.atan2(cam.x - x, cam.z - z); if (near < 9 || home) yaw = look + Math.sin(t * 0.9 + ph) * (her ? 0.12 : 0.35)
  if (swims) { py = Math.max(g + 0.35, S - 0.05 - flash * (0.35 + hash(c.id + 4) * 1.7) + Math.sin(t * 2 + ph) * 0.09); rx = flash ? -0.25 + Math.sin(t * 2.2 + ph) * 0.15 : -0.35; if (flash) yaw = look + 0.75 * Math.sin(ph) + Math.sin(t * 1.4 + ph) * 0.3 }
  else py += Math.abs(Math.sin(t * 8 + ph)) * 0.05 * clamp(speed) + Math.sin(t * 2.2 + ph) * 0.012
  const panic = !home && !dead && l.d - t < 0.5
  if (dead) { const up = c.end === 'drown' || depth > 0; py = up ? Math.max(py + 0.1, S - 0.1 + lift) - dead * 1.1 : py - dead * 0.35; rz = Math.sin(ph) * 1.4 * dead; rx = -dead * 0.8 }
  const s = born * (1 - smooth((dead - 0.45) / 0.55)) * (her && home ? 1.12 : 1) * 1.12
  frame(x, py, z, yaw, rx, rz, Math.max(s, 0.0001))
  cA.set(tint(c.id)); if (home && !her) cA.lerp(GREY, smooth((t - back0) / 0.5) * 0.88)
  cB.copy(cA).lerp(new THREE.Color('#ffffff'), 0.55)
  const put = (m, k, col) => m.setColorAt(k, col)
  loc(C.body, i, 0, 0, 0); put(C.body, i, cA); loc(C.belly, i, 0, -0.125, 0.115); put(C.belly, i, cB)
  const sq = 1 / (s || 1), ln = swims ? Math.min(c.leg, 0.35) : c.leg * sq, stride = swims ? Math.sin(t * 9 + ph) * 0.5 : dead ? 0.7 : Math.sin(t * 13 + ph) * 0.55 * clamp(speed * 0.8) / (1 + c.leg * 0.9), th = 1 + Math.min(0.9, c.leg * 0.22), dk = cA.clone().multiplyScalar(0.72)
  for (const q of [0, 1]) { const o = q ? 1 : -1, k = i * 2 + q, a = stride * o, bx = 0.12 * o, ly = -BODY * 0.78
    loc(C.leg, k, bx, ly, 0, a, 0, 0, th, ln, th); loc(C.knee, k, bx, ly - Math.cos(a) * ln * 0.5, -Math.sin(a) * ln * 0.5, 0, 0, 0, c.leg > 0.9 && !swims ? th * 1.05 : 0.0001); loc(C.foot, k, bx, ly - Math.cos(a) * ln, -Math.sin(a) * ln, a * 0.4, 0, 0, th * 0.95)
    put(C.leg, k, dk); put(C.knee, k, cA); put(C.foot, k, dk)
    const blink = (t * 0.4 + hash(c.id + 11)) % 1 < 0.03 && !panic ? 0.12 : 1, big = panic ? 1.22 : 1
    loc(C.white, k, 0.115 * o, 0.09, 0.215, 0, 0, 0, big, big * blink, 0.7 * big); loc(C.pupil, k, 0.108 * o, 0.092, 0.268, 0, 0, 0, panic ? 0.75 : 1.08, (panic ? 0.75 : 1.08) * blink, 0.5); loc(C.glint, k, 0.108 * o + 0.02, 0.115, 0.296, 0, 0, 0, blink)
    const f = clamp(c.fin * 1.7), fl = swims ? Math.sin(t * 7 + ph) * 0.55 : 0.5; loc(C.fin, k, 0.22 * o, -0.02, 0, 0, q ? 0 : Math.PI, q ? -fl : -fl, Math.max(f * 1.5, 0.28)); put(C.fin, k, cA) }
  loc(C.mouth, i, 0, -0.045, 0.262, 0, 0, 0, panic ? 1.3 : 1.25, panic ? 1.5 : 0.5, 0.4); loc(C.tail, i, 0, -0.02, -0.26, 0, swims ? Math.sin(t * 9 + ph) * 0.6 : 0, 0, clamp(c.fin * 1.8) * 1.25 || 0.0001); put(C.tail, i, cA)
  if (her) { for (let k = 0; k < 5; k++) loc(C.petal, k, 0.13, BODY * 0.98, 0.1, 0.5, k * 1.2566, -0.35); loc(C.heart, 0, 0.13, BODY * 1.03, 0.1); return { x, y: py, z } }
}

// ---------- light, camera, words ----------
const T = { w20: filmAt(20), dead: filmAt(67), gone: filmAt(74.6), rev: L[5].t + 0.1, up: said(L, 5, 'their') - 0.05, fins: L[6].t }
const LIGHT = [ // second, sky top, sky low, sun colour, strength, height, turn, fill, deep, shallow
  [0, '#3f94d6', '#d5efff', '#fff0d2', 3.7, 46, 35, 1.35, '#0b6c93', '#54d6cf'], [L[1].end, '#3f94d6', '#d5efff', '#fff0d2', 3.7, 50, 20, 1.35, '#0b6c93', '#54d6cf'],
  [L[2].t + 0.2, '#43607f', '#b9cbd8', '#dfe9f2', 2.5, 40, 10, 1.25, '#164a63', '#5fa9ad'], [L[2].end + 0.2, '#43607f', '#c5cdd2', '#e6e2d8', 2.6, 34, 10, 1.2, '#164a63', '#5fa9ad'],
  [L[3].t + 0.4, '#5a4a86', '#ff9a6c', '#ff9a58', 3.3, 15, -48, 1.05, '#23456b', '#7f9aa8'], [L[4].end, '#3a3f78', '#ff9f8a', '#ffab80', 3.0, 17, -40, 1.05, '#1d3d66', '#6f98ae'],
  [T.rev + 0.5, '#3a8bd0', '#ffe2b8', '#ffe0a8', 3.8, 32, 30, 1.35, '#0b6c93', '#58d2c8'], [back0 - 0.02, '#3a8bd0', '#d5efff', '#fff0d2', 3.8, 46, 35, 1.35, '#0a7f9c', '#58d2c8'], [back0, '#3f94d6', '#d5efff', '#fff0d2', 3.7, 46, 35, 1.35, '#0b6c93', '#54d6cf'], [DURATION, '#3f94d6', '#d5efff', '#fff0d2', 3.7, 46, 35, 1.35, '#0b6c93', '#54d6cf'],
]
const her0 = all[HER].path[0], herAt = v3(her0[1], floor(her0[1], her0[2]) + all[HER].leg + 0.34, her0[2]), out = Math.atan2(herAt.x, herAt.z)
const tall = stand.slice().sort((a, b) => Math.hypot(...a.path.at(-1).slice(1)) - Math.hypot(...b.path.at(-1).slice(1)))
const PATCH = (() => { // where many of the longest legs stand on the last day
  const p = stand.map((c) => c.path.at(-1)); let best = p[0], n = -1; for (const q of p) { const d = Math.hypot(q[1], q[2]); if (d < 3 || d > 7) continue; const m = p.filter((o) => Math.hypot(o[1] - q[1], o[2] - q[2]) < 2.6).length; if (m > n) n = m, best = q } return { x: best[1], z: best[2], a: Math.atan2(best[1], best[2]) } })()
const inWater = swim.map((c) => c.path.at(-1)).reduce((a, p) => [a[0] + p[1] / swim.length, a[1] + p[2] / swim.length], [0, 0])
const close = (k) => [orbit(herAt, mix(3.1, 2.5, k), 0.1, out + 0.12), herAt.clone().add(v3(0, -0.2, 0)), 40]
const SHOTS = [
  [0, said(L, 0, 'then') - 0.05, (k) => { const e = smooth(k) ** 1.35, a = close(1), c = v3(0, 0.6, 0), far = orbit(c, 31, 17, out - 0.35); return [a[0].clone().lerp(far, e), a[1].clone().lerp(c, smooth(k * 1.4)), 40] }],
  [said(L, 0, 'then') - 0.05, L[1].t, (k) => [orbit(v3(0, 0, 0), mix(21, 19, k), mix(2.2, 2.7, k), out + 0.5 - k * 0.15), v3(0, 0.75, 0), 40]],
  [L[1].t, said(L, 1, 'if', false) + 2.3, (k) => [orbit(v3(-5.4, 0.2, 2.2), mix(7.6, 6.8, k), 2.6, -0.75 + k * 0.25), v3(-4.9, 0.25, 1.9), 42]],
  [said(L, 1, 'if', false) + 2.3, L[2].t, (k) => [orbit(v3(1.2, 0.8, 1), mix(12.5, 11, k), mix(6.5, 5.4, k), 0.5 + k * 0.4), v3(0.6, 0.9, 0.6), 42]],
  [L[2].t, L[3].t - 0.05, (k) => [v3(mix(9.5, 8.3, k), mix(2.6, 2.9, k), mix(13.5, 12, k)), v3(mix(-1.6, 0.4, k), 0.9, 0), 44]],
  [L[3].t - 0.05, L[4].t, (k) => { const e = smooth(k * 1.2); return [orbit(v3(0, 1.6, 0), mix(27, 14.5, e), mix(15, 5.5, e), -0.4 + k * 0.7), v3(0, 1.9, 0), 40] }],
  [L[4].t, T.rev, (k) => [orbit(v3(0, 2.6, 0), mix(15, 22, smooth(k)), mix(4, 5.2, k), 0.35 + k * 0.3), v3(0, 2.7, 0), 40]],
  [T.rev, T.up, (k) => { const e = smooth(k), c = v3(PATCH.x, 0, PATCH.z), f = floor(PATCH.x, PATCH.z), p = orbit(c, 5 - e * 0.9, 0, PATCH.a - k * 0.45); return [v3(p.x, floor(p.x, p.z) + mix(0.45, 0.75, e), p.z), c.clone().setY(f + mix(1.3, 2.7, e)), 60] }],
  [T.up, T.fins, (k) => { const e = smooth(k * 1.1); return [orbit(v3(0, 3, 0), mix(12.5, 19, e), mix(3.6, 5.4, e), PATCH.a - 0.5 - k * 0.6), v3(0, mix(3.2, 2.9, e), 0), 46] }],
  [T.fins, back0, (k) => { const e = smooth(k), c = v3(inWater[0], 2.75, inWater[1]), a = Math.atan2(c.x, c.z) + 0.4; return [orbit(c, mix(6.6, 5, e), mix(-0.15, -0.45, e), a - k * 0.35), c.clone().add(v3(0, 0.15, 0)), 48] }],
  [back0, DURATION, (k) => close(smooth(k * 1.6))],
]
const $ = (id) => document.getElementById(id)
$('hud').innerHTML = '<div class="hud l"><small>YEAR</small><b id="yr"></b></div><div class="hud r"><small>ALIVE</small><b id="al"></b></div><div id="who" class="tag" style="background:#ff5470">NUMBER 81</div>'
document.documentElement.style.setProperty('--accent', '#ffd23e')
const cap = captions(L), lost = life.map((l) => l.d).filter((d) => d < DURATION).sort((a, b) => a - b)

function seek(t) {
  t = Math.min(t, DURATION - 0.001)
  const y = yearAt(t), home = t >= back0, pace = home ? 0 : (yearAt(Math.min(t + 0.05, back0 - 0.001)) - y) / 0.05, shot = SHOTS.find((s) => t < s[1]) ?? SHOTS.at(-1), S = sea(y)
    const [pos, to, fov] = shot[2]((t - shot[0]) / (shot[1] - shot[0]), t), [cx, cy] = home ? [-99, 0] : crestAt(y); flash = !home && pos.y < S - 0.12 ? 1 : 0
  U.crest.value.set(cx, cy, 1.9); U.time.value = t; U.under.value = flash; U.clear.value = home ? 0 : smooth((t - T.up + 0.05) / 0.5); water.position.y = S; farSea.position.y = S - 0.08
  st.aim(pos, to, fov, cy && Math.abs(cx) < 6 && t > L[2].t && t < L[3].t ? 0.03 : 0, t)
  const { dir, c } = st.light(LIGHT, t); st.sunAt(v3(0, 1.5, 0), dir)
  U.deep.value = c(8); U.shallow.value = c(9); U.skyc.value = c(2).lerp(c(1), 0.35); U.foam.value = c(2).lerp(new THREE.Color('#fff'), 0.75); U.fogc.value = c(2); farSea.material.color = c(8).lerp(c(2), 0.12)
  scene.fog.color = flash ? new THREE.Color('#1596a8') : c(2); scene.fog.near = flash ? 2 : 60; scene.fog.far = flash ? 24 : 260; st.sky.visible = farSea.visible = !flash; scene.background = new THREE.Color('#1596a8')
  if (flash) { st.sun.intensity = 4.2; st.hemi.intensity = 2.1; st.hemi.color.set('#aefcf0') }
  TREES.forEach((p, i) => { const k = home ? 0 : smooth((S - p.y - 0.25) / 0.7), g = p.y; frame(p.x, g, p.z, p.i, k * 1.2, k * 0.8, p.s * Math.max(0.0001, 1 - smooth((k - 0.6) / 0.4))); loc(trunk, i, 0, 0, 0); for (let q = 0; q < 3; q++) loc(crown, i * 3 + q, [0, 0.2, -0.18][q], [1.08, 0.86, 0.9][q], [0, 0.1, -0.12][q], 0, q, 0, [1, 0.72, 0.7][q]) })
  let i = 0, h = null
  for (const cr of all) { const l = life[cr.id]; if (home ? cr.mum < 0 : l.a <= t && l.d + (cr.y1 > 21 && cr.y1 < 61 ? 0 : 0.75) > t) { if (i >= N) throw new Error('too many creatures'); h = creature(i++, cr, t, y, clamp(pace * 0.09, 0, 2.2), S, pos) ?? h } }
  for (const m of Object.values(C)) if (m !== C.petal && m !== C.heart) m.count = i * (m.instanceMatrix.count / N)
  C.petal.visible = C.heart.visible = !!h
  let n = 0
  for (const cr of all) { const l = life[cr.id], k = t - l.d; if (cr.end === 'drown' && !(cr.y1 > 20 && cr.y1 < 61 && t > T.w20 + 0.9) && k > 0 && k < 0.8 && !home) { const [x, , z] = [cr.path.at(-1)[1], 0, cr.path.at(-1)[2]]; for (let q = 0; q < 10 && n < 900; q++, n++) { const a = q * 2.4 + x, v = 0.7 + hash(q + cr.id) * 0.9, u = 2.2 + hash(q * 3 + cr.id) * 1.8; frame(x + Math.cos(a) * v * k, Math.max(S - 0.1, S + u * k - 4.6 * k * k), z + Math.sin(a) * v * k, 0, 0, 0, Math.max(0.001, 1 - k)); loc(drops, n, 0, 0, 0) } } }
  drops.count = n; n = 0
  if (flash) for (const cr of swim) for (let q = 0; q < 3; q++, n++) { const [, x, z] = cr.path.at(-1), k = (t * 0.55 + hash(cr.id + q * 7)) % 1; frame(x + (hash(q + cr.id) - 0.5) * 0.7, S - 2.2 + k * 2.1, z, 0, 0, 0, 0.6 + hash(q * 3 + cr.id)); loc(bubbles, n, 0, 0, 0) }
  bubbles.count = n
  const alive = aliveAt(t), last = lost.findLast((d) => d <= t) ?? -9
  $('yr').textContent = Math.max(0, Math.floor(y + 0.001)); $('al').textContent = alive; $('al').style.color = !home && pace < 9 && t - last < 0.18 ? '#ff5d4d' : '#fff'; $('al').style.scale = !home ? 1 + 0.12 * Math.max(0, 1 - (t - last) / 0.18) : 1
  for (const e of document.querySelectorAll('.hud')) e.style.opacity = home ? 0 : clamp((t - 0.9) * 4)
  const v = herAt.clone().add(v3(0, 0.52, 0)).project(camera), w = $('who'); w.style.opacity = home ? clamp((t - back0 - 0.15) * 6) : 0; w.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px,${((1 - v.y) / 2) * innerHeight}px) translate(-50%,-100%)`
  cap(t); st.draw()
}
// ---------- what the ear gets, on the same clock ----------
const splash = []; { let p = -9; for (const d of all.filter((c) => c.end === 'drown').map((c) => [life[c.id].d, c.path.at(-1)[1]]).sort((a, b) => a[0] - b[0])) if (d[0] - p > 0.16 && d[0] < back0) { splash.push(d); p = d[0] } }
const waves = log.filter((g) => g.wave).map((g) => [filmAt(g.y - 0.1), g.wave, g.y]).filter(([a], i, w) => !i || a - w[i - 1][0] > 0.5)
window.DBG = { life, all, drops, bubbles, C, T }
play(DURATION, seek)
