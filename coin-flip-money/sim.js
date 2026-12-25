// 100 people, $1,000 each, fair coin flips. Each round everyone pairs up at random and bets a fifth of what the POORER one owns.
export const N = 100, START = 1000, STAKE = 0.2
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
export function run(seed, rounds, keep = false) {
  const r = rng(seed), m = Array(N).fill(START), log = [m.slice()], order = m.map((_, i) => i)
  log.first = null // who met whom in round one
  for (let k = 0; k < rounds; k++) {
    for (let i = N - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0;[order[i], order[j]] = [order[j], order[i]] }
    if (!k) log.first = order.slice()
    for (let i = 0; i < N; i += 2) { const a = order[i], b = order[i + 1], s = STAKE * Math.min(m[a], m[b]) * (r() < 0.5 ? 1 : -1); m[a] += s; m[b] -= s }
    if (keep) log.push(m.slice())
  }
  return keep ? log : m
}
