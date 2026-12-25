// 100 people, $1,000 each, fair coin flips. Every stack is a real run of sim.js (seed 7 first, then 22, 1 and 29).
import { THREE, clamp, mix, smooth, hash, v3, orbit, track, stage, matte, frame, loc, people, captions, said, play } from '../lib/kit.js'
import L from './lines.js'
import { run, N } from './sim.js'

const SAM = 67, ROUNDS = 10000, main = run(7, ROUNDS, true), again = [22, 1, 29].map((s) => run(s, ROUNDS, true)), top = (m) => m.indexOf(Math.max(...m)), FOE = main.first[main.first.indexOf(SAM) ^ 1], under = (m) => m.filter((x) => x < 100).length
{ const ok = (c, m) => { if (!c) throw new Error('the words do not match the run: ' + m) }
  ok(Math.round(main[39][SAM]) === 307, 'Sam at 39'); ok(under(main[200]) >= 45 && under(main[200]) < 50, 'almost half'); ok(main[ROUNDS][SAM] > 96000 && main[ROUNDS][SAM] < 97000 && top(main[ROUNDS]) === SAM, 'Sam wins'); ok(main[1][SAM] === 800 && main[1][FOE] === 1200, 'first flip'); ok(new Set([SAM, ...again.map((r) => top(r[ROUNDS]))]).size === 4, 'four winners') }
const DURATION = L.at(-1).end + 1.3
const T = { flip: said(L, 0, 'flip') - 0.05, duel: L[1].t - 0.12, bet: said(L, 1, 'fifth'), land: said(L, 1, 'has') - 0.12, sam: L[2].t - 0.12, wide: L[3].t - 0.12, climb: L[4].t - 0.05, tall: L[5].t - 0.1, view: said(L, 5, 'almost') - 0.1, top: L[6].t - 0.1, rerun: said(L, 7, 'run') - 0.05 }
const RUNS = [0, 1, 2].map((i) => T.rerun + 0.55 + i * 0.9)
const FLIPS = [[0, 0], [T.land, 0], [T.land + 0.05, 1], [T.sam, 1], [said(L, 2, 'in') + 0.1, 39], [T.wide, 39], [T.wide + 1.0, 200], [T.climb + 0.25, 200], [T.climb + 0.9, 700], [T.climb + 1.5, 2000], [T.tall - 0.1, ROUNDS], [T.rerun, ROUNDS]]
const state = (t) => { if (t < T.rerun) return { log: main, r: track(FLIPS, t), w: SAM, n: 0 }; if (t < RUNS[0]) return { log: main, r: ROUNDS, w: SAM, n: 0, sink: smooth((t - T.rerun) / 0.42) }
  const i = Math.min(2, Math.floor((t - RUNS[0]) / 0.9)), k = clamp((t - RUNS[i]) / 0.62); return { log: again[i], r: ROUNDS * k ** 2.2, w: top(again[i][ROUNDS]), n: i + 1, land: i < 2 ? smooth((t - RUNS[i] - 0.82) / 0.08) : 0 } }
const money = (i, t) => { const s = state(t), a = Math.min(ROUNDS, s.r), j = a | 0, m = mix(s.log[j][i], s.log[Math.min(ROUNDS, j + 1)][i], a - j); return s.sink != null ? mix(m, 1000, s.sink) : s.land ? mix(m, 1000, s.land) : m }
const smoothMoney = (i, t) => { const fast = t > T.climb && t < T.top; return fast ? (money(i, t - 0.06) + money(i, t - 0.03) + money(i, t)) / 3 : money(i, t) }

// ---------- a bright studio ----------
const st = stage({ shadow: 11, map: 3072, far: 1200 }), { scene, camera, inst } = st, H = 0.36 // height of a thousand dollars
scene.fog = new THREE.Fog(0xffe3a0, 45, 260)
const floor = new THREE.Mesh(new THREE.CircleGeometry(700, 64).rotateX(-Math.PI / 2), matte({ color: 0xffc23d })); floor.receiveShadow = true; scene.add(floor)
const cells = Array.from({ length: N }, (_, k) => [((k % 10) - 4.5) * 1.28, ((k / 10 | 0) - 4.5) * 1.28]), cell = cells.map((_, i) => i)
const swap = (a, b) => { const i = cell.indexOf(b), t = cell[a]; cell[a] = b; cell[i] = t }; swap(SAM, 74); swap(FOE, 75) // Sam in the third row from the front, his first rival next to him
const at = cell.map((c) => cells[c])
const bill = document.createElement('canvas'); bill.width = 512; bill.height = 256
{ const c = bill.getContext('2d'); c.fillStyle = '#cfe8c9'; c.fillRect(0, 0, 512, 256); c.strokeStyle = '#2f7d46'; c.lineWidth = 14; c.strokeRect(18, 18, 476, 220); c.fillStyle = '#7fbf8a'; c.beginPath(); c.ellipse(256, 128, 74, 92, 0, 0, 7); c.fill(); c.fillStyle = '#1f6b39'; c.font = '700 110px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$', 256, 134); c.font = '700 54px Georgia'; c.fillText('100', 84, 66); c.fillText('100', 428, 196) }
const billT = new THREE.CanvasTexture(bill); billT.colorSpace = THREE.SRGBColorSpace; billT.anisotropy = 8
const side = matte({ roughness: 0.9 }); side.onBeforeCompile = (s) => { // paper edges, and a white band round every hundred notes
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;')
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat y=wp.y/.36,b=fract(y*2.),l=.5+.5*sin(wp.y*260.);float near=smoothstep(26.,6.,length(cameraPosition-wp));diffuseColor.rgb=mix(vec3(.22,.55,.3),vec3(.62,.84,.62),mix(.55,l,near));diffuseColor.rgb*=mix(1.,.55,smoothstep(.08,.0,b)*1.);float m=max(abs(fract((wp.x+wp.z)*1.2)-.5),0.);') }
const paper = new THREE.MeshStandardMaterial({ map: billT, roughness: 0.9 }), stack = inst(new THREE.BoxGeometry(0.92, 1, 0.62).translate(0, 0.5, 0), [side, side, paper, side, side, side], N)
const band = inst(new THREE.BoxGeometry(0.2, 1, 0.635).translate(0, 0.5, 0), matte({ color: 0xf6f0dc }), N)
const crew = people(st, N, { [SAM]: { shirt: '#ff2e63', skin: '#e0a878', hair: '#2b1810', pants: '#1d3557', hs: [1.0, 0.9, 1.02], size: 1.06 } })
const cap0 = inst(new THREE.SphereGeometry(0.205, 24, 14, 0, 6.2832, 0, 1.45), matte({ color: 0xff2e63 }), 1), brim = inst(new THREE.CylinderGeometry(0.13, 0.13, 0.025, 20).scale(1, 1, 1.25), matte({ color: 0xd91e50 }), 1)
const coin = inst(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 32), new THREE.MeshStandardMaterial({ color: 0xffd23e, roughness: 0.25, metalness: 0.55, emissive: 0x8a5a00, emissiveIntensity: 0.5 }), N), ring = inst(new THREE.TorusGeometry(0.112, 0.014, 8, 28).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb87a08, roughness: 0.4 }), N * 2)
const notes = inst(new THREE.PlaneGeometry(0.36, 0.17), new THREE.MeshStandardMaterial({ map: billT, side: THREE.DoubleSide, roughness: 0.9 }), 240, false, false)
const clouds = inst(new THREE.IcosahedronGeometry(1, 3), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.93 }), 90, false, false)
const LIGHT = [[0, '#3fb2f5', '#ffe7a6', '#fff4dd', 3.3, 50, 28, 1.7], [99, '#3fb2f5', '#ffe7a6', '#fff4dd', 3.3, 50, 28, 1.7]]
const GREY = new THREE.Color('#8f8a86'), col = new THREE.Color(), sad = new Float32Array(N).fill(-1)

// ---------- camera ----------
const S0 = v3(at[SAM][0], 0, at[SAM][1]), F0 = v3(at[FOE][0], 0, at[FOE][1]), mid = S0.clone().lerp(F0, 0.5), high = (i, t) => Math.max(0, smoothMoney(i, t)) / 1000 * H
const SHOTS = [
  [0, T.flip, (k) => { const e = smooth(k * 1.05); return [v3(mix(S0.x + 0.75, 3.5, e), mix(1.25, 12.5, e ** 1.2), mix(S0.z + 2.9, 22, e)), v3(mix(S0.x + 0.12, 0, e), mix(1.0, 0.2, e), mix(S0.z, 0, e)), mix(46, 40, e)] }],
  [T.flip, T.duel, (k) => [v3(mix(-7, -5.6, k), mix(4.4, 4.0, k), mix(14.5, 13.4, k)), v3(0, 1.25, 0.4), 42]],
  [T.duel, T.sam, (k) => [v3(mid.x + mix(-0.25, 0.25, k), 1.55, mid.z + mix(4.6, 4.1, k)), v3(mid.x, 1.12, mid.z), 44]],
  [T.sam, T.wide, (k) => [orbit(v3(S0.x, 0.75, S0.z), mix(3.3, 2.8, k), mix(0.5, 0.35, k), 0.5 - k * 0.4), v3(S0.x, mix(1.0, 0.82, k), S0.z), 44]],
  [T.wide, T.climb, (k) => { const e = smooth(k); return [orbit(v3(0, 0, 0), mix(21, 19, e), mix(17.5, 14, e), -0.45 + k * 0.35), v3(0, 0.6, 0), 40] }],
  [T.climb, T.tall, (k, t) => { const h = high(SAM, t); return [orbit(v3(S0.x, h, S0.z), mix(8.5, 6.2, smooth(k * 1.6)), mix(1.8, 0.9, k), -0.3 + k * 1.5), v3(S0.x, h + mix(0.4, 0.75, k), S0.z), 46] }],
  [T.tall, T.view, (k) => [v3(S0.x + mix(2.4, 1.9, k), mix(0.55, 0.75, k), S0.z + mix(7.4, 6.6, k)), v3(S0.x, mix(1.4, 9.5, smooth(k * 1.5)), S0.z), 60]],
  [T.view, T.top, (k) => [orbit(v3(0, 0, 0), mix(52, 57, smooth(k)), mix(20, 23, k), 0.5 + k * 0.12), v3(0.6, 17.2, 0), 42]],
  [T.top, T.rerun, (k, t) => { const h = high(SAM, t); return [orbit(v3(S0.x, h, S0.z), mix(3.3, 2.8, k), mix(1.75, 1.35, k), 0.35 - k * 0.25), v3(S0.x, h + 0.62, S0.z - 0.1), 48] }],
  [T.rerun, DURATION, (k) => [orbit(v3(0, 0, 0), mix(54, 57, k), mix(19, 22, k), -0.25 + k * 0.45), v3(0, 17.4, 0), 42]],
]

// ---------- screen ----------
const $ = (id) => document.getElementById(id), usd = (n) => '$' + Math.round(n).toLocaleString('en-US')
$('hud').innerHTML = '<div class="hud l"><small id="l1">FLIPS</small><b id="fl"></b></div><div class="hud r"><small>UNDER $100</small><b id="un"></b></div><div id="a" class="tag" style="background:#ff2e63"></div><div id="b" class="tag"></div>'
document.documentElement.style.setProperty('--accent', '#7dff9b')
const words = captions(L), NAMES = { [SAM]: 'SAM' }; again.forEach((r, i) => { NAMES[top(r[ROUNDS])] = ['ROSA', 'DEV', 'MIA'][i] })
const pin = (id, p, text, on, lift = 0) => { const e = $(id), v = p.clone().project(camera); e.textContent = text; e.style.opacity = on; const half = e.offsetWidth / 2 + innerWidth * 0.03; e.style.transform = `translate(${clamp(((v.x + 1) / 2) * innerWidth, half, innerWidth - half)}px,${Math.max(innerWidth * 0.36, ((1 - v.y) / 2) * innerHeight - (lift * innerWidth) / 100)}px) translate(-50%,-100%)` }

function seek(t) {
  t = Math.min(t, DURATION - 0.001)
  const shot = SHOTS.find((s) => t < s[1]) ?? SHOTS.at(-1), [pos, to, fov] = shot[2]((t - shot[0]) / (shot[1] - shot[0]), t), s = state(t), climbing = t > T.climb && t < T.tall
  st.aim(pos, to, fov, climbing ? 0.012 : 0, t); const { dir } = st.light(LIGHT, t)
  st.sunAt(t > T.climb && t < T.tall || t > T.top && t < T.rerun ? v3(S0.x, high(SAM, t), S0.z) : v3(0, 0, 0), dir); scene.fog.near = t > T.view ? 70 : 45
  let poor = 0
  for (let i = 0; i < N; i++) {
    const m = smoothMoney(i, t), h = (Math.max(0, m) / 1000) * H, [x, z] = at[i], ph = hash(i + 2) * 6.28, toCam = Math.atan2(pos.x - x, pos.z - z), win = i === s.w && m > 20000, broke = m < 100; if (broke) poor++
    frame(x, 0, z, (hash(i) - 0.5) * 0.25); loc(stack, i, 0, 0, 0, 0, 0, 0, 1, Math.max(h, 0.0004), 1); loc(band, i, 0, 0, 0, 0, 0, 0, 1, Math.max(h - 0.004, 0.0003), 1)
    const down = smooth((130 - m) / 60), a = { x, y: h, z, yaw: toCam * 0.75 + Math.sin(t * 0.8 + ph) * 0.25, open: 0.5 }
    if (win) { const j = Math.abs(Math.sin(t * 6)); Object.assign(a, { y: h + j * 0.16, aL: 2.5 + Math.sin(t * 12) * 0.25, aR: -2.5 - Math.sin(t * 12) * 0.25, open: 1.5, yaw: toCam }) }
    else if (down > 0.02) Object.assign(a, { y: h - 0.0 * down, nod: 0.75 * down, aL: 0.1, aR: -0.1, gL: 0.35 * down, gR: 0.35 * down, yaw: hash(i + 4) * 6.28, open: 0.3 })
    else a.y += Math.abs(Math.sin(t * 2.2 + ph)) * 0.02
    if (t > T.top && i === SAM && t < T.rerun) { const c = t - T.top; Object.assign(a, { y: h, aL: 1.05 + Math.sin(c * 2) * 0.1, aR: -1.05 - Math.sin(c * 2) * 0.1, gL: 0.9, gR: 0.9, open: 0.9, lean: Math.sin(c * 2.4) * 0.06 }) }
    if (i === SAM && t > T.sam && t < T.wide) Object.assign(a, { yaw: toCam, nod: smooth((t - said(L, 2, 'down')) / 0.5) * 0.4, aL: 0.25, aR: -0.25 })
    if ((i === SAM || i === FOE) && t > T.duel && t < T.sam) { const won = i === FOE, k = smooth((t - T.land) / 0.25); Object.assign(a, { yaw: (won ? -0.55 : 0.55), nod: -0.28 * (1 - k) + (won ? 0 : 0.35 * k), aL: won ? 0.2 + 2.3 * k : 0.2, aR: won ? -0.2 - 2.3 * k : -0.2, open: won ? 0.6 + k : 0.6, y: h + (won ? Math.abs(Math.sin((t - T.land) * 9)) * 0.1 * k : 0) }) }
    if (t < T.flip && i !== SAM) a.s = Math.min(smooth((v3(x, 0.8, z).distanceTo(pos) - 2) / 0.9), z > S0.z + 0.2 ? smooth((t - 0.8 - hash(i + 3) * 0.45) / 0.3) : 1) || 0.0001 // the rows in front rise after Sam's close-up
    if (t > T.duel && t < T.sam && z > S0.z + 0.2) a.hide = true // nobody between the lens and the two
    if (t > T.sam && t < T.wide && i !== SAM && v3(x, 0.8, z).distanceTo(pos) < 2.2) a.hide = true
    crew.pose(i, t, a)
    if (i === SAM) { const n = a.nod ?? 0; loc(cap0, 0, 0, 1.075 + 0.045 - n * 0.02, -0.005 + n * 0.06, n - 0.12, 0, 0, a.hide ? 0.0001 : 1.07, 1.05, 1.08); loc(brim, 0, 0, 1.075 + 0.085 - n * 0.09, 0.2 + n * 0.05, n + 0.12) }
    const g = Math.round(down * 20) / 20; if (g !== sad[i]) { sad[i] = g; const l = crew.look[i], P = crew.P, q = (mesh, c, amt) => mesh.setColorAt(i, col.set(c).lerp(GREY, g * amt)); for (const mesh of [P.torso, P.armL, P.armR]) q(mesh, l.shirt, 0.86); for (const mesh of [P.hips, P.legL, P.legR]) q(mesh, l.pants, 0.7); for (const mesh of [P.head, P.handL, P.handR]) q(mesh, l.skin, 0.45); q(P.hair, l.hair, 0.4) }
    // the coin of everybody who still plays in this picture
    const cy = t < T.duel ? clamp((t - T.flip - hash(i + 8) * 0.25) / 1.0) : t < T.sam ? (i === SAM ? clamp((t - T.duel - 0.25) / (T.land - T.duel - 0.25)) : 0) : t > T.climb || broke ? (i === SAM && t > T.top && t < T.rerun ? ((t - T.top) * 0.95) % 1 : 0) : ((t * 1.7 + hash(i + 8)) % 1)
    const duel = t > T.duel && t < T.sam, on = cy > 0 && cy < 1 && !(t > T.duel && t < T.sam && i !== SAM) && !a.hide, up = Math.sin(cy * Math.PI) * (duel ? 1.15 : 0.85)
    if (duel) frame(mid.x, 1.32 + up * 0.62, mid.z + 0.5, 0, cy * 31, 0, on || (i === SAM && cy >= 1) ? 1.35 : 0.0001); else frame(x, h + (i === SAM && t > T.top ? 1.15 : 1.45) + up, z + 0.34, 0, cy * 26 + ph, 0, on ? 1 : 0.0001)
    loc(coin, i, 0, 0, 0); loc(ring, i * 2, 0, 0.016, 0); loc(ring, i * 2 + 1, 0, -0.016, 0)
  }
  const wt = high(s.w, t), rain = t > T.climb + 0.8 && t < T.rerun, w0 = v3(at[s.w][0], 0, at[s.w][1])
  for (let i = 0; i < 240; i++) { const k = (t * (0.09 + hash(i) * 0.08) + hash(i + 1)) % 1, a = hash(i + 2) * 6.28 + t * 0.6, r = (t > T.top && t < T.rerun ? 1.9 : 0.9) + hash(i + 3) * 5; frame(w0.x + Math.cos(a) * r, Math.max(0.05, wt + 4 - k * 14), w0.z + Math.sin(a) * r, a * 2, t * 3 + i, t * 2 + i, rain || t > RUNS[0] ? 1 + (t > T.view && t < T.top || t > T.rerun ? 1.4 : 0) : 0.0001); loc(notes, i, 0, 0, 0) }
  for (let i = 0; i < 90; i++) { const g = i / 6 | 0, a = hash(g) * 6.28, r = 30 + hash(g + 1) * 55; frame(Math.sin(a) * r + (hash(i + 5) - 0.5) * 9 + t * 0.25, 21 + hash(g + 2) * 16 + (hash(i + 6) - 0.5) * 1.6, Math.cos(a) * r + (hash(i + 7) - 0.5) * 4, 0, 0, 0, 1.4 + hash(i + 8) * 2.2); loc(clouds, i, 0, 0, 0, 0, 0, 0, 1.3, 0.72, 1) }
  $('l1').textContent = s.n ? 'RUN ' + (s.n + 1) : 'FLIPS'; $('fl').textContent = Math.round(s.sink != null ? ROUNDS * (1 - s.sink) : s.r).toLocaleString('en-US'); $('un').textContent = poor
  for (const e of document.querySelectorAll('.hud')) e.style.opacity = clamp((t - T.land + 0.1) * 6)
  const head = (i, dy = 1.62) => v3(at[i][0], high(i, t) + dy, at[i][1]), show = (a, b) => clamp((t - a) * 9) * (t < b ? 1 : 0), my = smoothMoney(SAM, t)
  if (t < T.flip) { pin('a', head(SAM), usd(1000), 1 - smooth((t - 1.5) / 0.4)); $('b').style.opacity = 0 }
  else if (t < T.sam) { const bet = t > T.bet && t < T.land; pin('a', head(SAM), bet ? 'bets $200' : usd(money(SAM, t)), show(T.duel, T.sam)); pin('b', head(FOE), bet ? 'bets $200' : usd(money(FOE, t)), show(T.duel, T.sam)); $('b').style.background = t > T.land ? '#12803c' : '#0a1420' }
  else { $('b').style.opacity = 0; const big = my > 20000 || s.n; pin('a', head(s.w, t > T.top && t < T.rerun ? 1.55 : 1.7), `${NAMES[s.w]} ${usd(smoothMoney(s.w, t))}`, t < T.wide ? show(T.sam, T.wide) : t < T.climb ? 0 : t < T.rerun ? show(T.climb, T.rerun) * (t > T.tall && t < T.view ? 0 : 1) : t > RUNS[0] + 0.25 ? clamp((smoothMoney(s.w, t) - 12000) / 8000) : 0, big && t > T.view ? 1.5 : 0) }
  words(t); st.draw()
}
window.DBG = { T, RUNS }
play(DURATION, seek)
