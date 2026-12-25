// 100 creatures, one island, and a sea that comes up a little every year. Nobody chooses the winner: eat, breed, do not drown.
// Genes: leg (length) and fin (0 none, 1 full). Long legs cost food. Fins make walking slow. A child gets its parent's genes, slightly changed.
export const YEARS = 100, CAP = 100, R0 = 11, CROWD = 1.25
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
export const ground = (x, z) => { // the island: one hill, one shoulder, a beach, then sea floor
  const r = Math.hypot(x, z), a = Math.atan2(z, x), edge = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5)
  return 3.1 * Math.exp(-((r / (4.4 * edge)) ** 2)) + 1.35 * Math.exp(-(((x - 4.6) ** 2 + (z - 2.2) ** 2) / 7)) + 1.0 * Math.exp(-(((x + 4.8) ** 2 + (z - 1.5) ** 2) / 9)) - 0.0052 * r * r - 0.25 }
export const sea = (y) => -0.35 + 4.6 * Math.max(0, (y - 2) / (YEARS - 2)) ** 1.05
export function run(seed) {
  const r = rng(seed), g = () => { let u = 0; for (let i = 0; i < 6; i++) u += r(); return (u - 3) / 0.7071 }
  let id = 0; const all = [], born = (p, y, x, z) => { const c = { id: id++, mum: p?.id ?? -1, y0: y, y1: Infinity, end: '', leg: p ? Math.max(0.05, p.leg * (1 + 0.14 * g())) : 0.4 + 0.08 * g(), fin: p ? Math.min(1, Math.max(0, p.fin + 0.09 * g())) : Math.max(0, 0.06 + 0.05 * g()), e: 1, path: [] }; c.path.push([y, x, z]); all.push(c); return c }
  while (all.length < CAP) { const a = r() * 6.283, q = Math.sqrt(r()) * 7; if (ground(Math.cos(a) * q, Math.sin(a) * q) > sea(0) + 0.1) born(null, 0, Math.cos(a) * q, Math.sin(a) * q) }
  let live = all.slice(); const log = []
  for (let y = 1; y <= YEARS; y++) {
    const wave = r() < 0.3 ? 0.25 + r() * 0.35 : 0, s = sea(y), deaths = { drown: 0, hunger: 0, age: 0 }
    // 1. walk or swim to the best spot nearby. Crowds eat each other's food
    const spots = live.map((c) => { const [, x, z] = c.path.at(-1); return [x, z] })
    for (let i = 0; i < live.length; i++) {
      const c = live[i]; let best = -9, bx, bz
      for (let k = 0; k < 9; k++) {
        const a = r() * 6.283, q = k ? 0.5 + r() * 1.7 : 0, x = spots[i][0] + Math.cos(a) * q, z = spots[i][1] + Math.sin(a) * q; if (Math.hypot(x, z) > R0) continue
        let near = 0; for (let j = 0; j < live.length; j++) if (j !== i) { const d = Math.hypot(spots[j][0] - x, spots[j][1] - z); if (d < CROWD) near += 1 - d / CROWD }
        const f = food(c, s - ground(x, z)) / (1 + near) - 2 * danger(c, s - ground(x, z)); if (f > best) best = f, bx = x, bz = z
      }
      if (bx == null) { [bx, bz] = spots[i] } spots[i] = [bx, bz]; c.gain = best > -1 ? best : 0; c.path.push([y, bx, bz])
    }
    // 2. who drowns, who starves
    live = live.filter((c, i) => {
      const depth = s + wave - ground(...spots[i]); c.e += c.gain - 0.34 - 0.10 * c.leg
      const why = r() < danger(c, depth) ? 'drown' : c.e <= 0 ? 'hunger' : y - c.y0 > 5 && r() < 0.4 ? 'age' : ''
      if (why) { c.y1 = y; c.end = why; deaths[why]++ } return !why
    })
    // 3. the best fed have children, while there is room
    const mums = live.filter((c) => c.e > 1.15).sort((a, b) => b.e - a.e)
    for (const m of mums) for (let k = 0; k < 2 && live.length < CAP && m.e > 0.9; k++) { m.e -= 0.35; const [, x, z] = m.path.at(-1); live.push(born(m, y, x + (r() - 0.5) * 0.8, z + (r() - 0.5) * 0.8)) }
    let land = 0; for (let i = -22; i <= 22; i++) for (let j = -22; j <= 22; j++) if (ground(i / 2, j / 2) > s) land++
    log.push({ y, sea: s, wave, alive: live.length, land, ...deaths, leg: live.reduce((a, c) => a + c.leg, 0) / live.length, fin: live.reduce((a, c) => a + c.fin, 0) / live.length })
    if (!live.length) break
  }
  return { all, log, live }
}
const body = 0.42
export const danger = (c, depth) => (depth > c.leg + body ? 0.85 * Math.max(0, 1 - c.fin / 0.5) : 0)   // over the head, and cannot swim
export const food = (c, depth) => depth <= 0 ? 0.95 * (1 - 0.75 * c.fin) : depth < c.leg + 0.12 ? 1.05 * (1 - 0.6 * c.fin) : 0.2 + 0.85 * c.fin * (1 - 0.5 * Math.min(1, c.leg))   // grass, weed picked while standing, weed while swimming
