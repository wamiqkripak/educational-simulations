// Fall through an airless hole, with the real density inside the Earth (PREM, Dziewonski and Anderson 1981). Radii in km, density in g/cm3.
const a = 6371, L = [[1221.5, (x) => 13.0885 - 8.8381 * x * x], [3480, (x) => 12.5815 - 1.2638 * x - 3.6426 * x * x - 5.5281 * x ** 3], [3630, (x) => 7.9565 - 6.4761 * x + 5.5283 * x * x - 3.0807 * x ** 3], [5600, (x) => 7.9565 - 6.4761 * x + 5.5283 * x * x - 3.0807 * x ** 3], [5701, (x) => 7.9565 - 6.4761 * x + 5.5283 * x * x - 3.0807 * x ** 3], [5771, (x) => 5.3197 - 1.4836 * x], [5971, (x) => 11.2494 - 8.0298 * x], [6151, (x) => 7.1089 - 3.8045 * x], [6346.6, (x) => 2.691 + 0.6924 * x], [6356, () => 2.9], [6368, () => 2.6], [6371, () => 1.02]]
const rho = (r) => L.find(([R]) => r <= R)[1](r / a) * 1000
const G = 6.6743e-11, n = 6371, g = new Float64Array(n + 1); let M = 0
for (let i = 1; i <= n; i++) { for (let q = 0; q < 10; q++) { const r = (i - 1 + (q + 0.5) / 10) * 1000; M += 4 * Math.PI * r * r * rho(r / 1000) * 100 } g[i] = (G * M) / (i * 1000) ** 2 }
const at = (r) => { const k = Math.min(n - 1e-9, Math.abs(r) / 1000), i = Math.floor(k); return -Math.sign(r) * (g[i] + (g[i + 1] - g[i]) * (k - i)) }
let y = a * 1000, v = 0, t = 0; const dt = 0.05, out = []
while (y > -a * 1000 + 1 && (v <= 0) && t < 4000) { v += (at(y) * dt) / 2; y += v * dt; v += (at(y) * dt) / 2; t += dt; if (Math.round(t / dt) % 200 === 0) out.push([t, y / 1000, -v]); if (Math.abs(y) < Math.abs(v) * dt / 2) console.log('centre', (t / 60).toFixed(2), 'min', (-v / 1000).toFixed(2), 'km/s', Math.round(-v * 2.23694), 'mph') }
console.log('mass', M.toExponential(4), 'g', g[n].toFixed(3), 'one way', Math.floor(t / 60), 'min', Math.round(t % 60), 's')
import { writeFileSync } from 'fs'; writeFileSync('fall.json', JSON.stringify(out.filter((_, i) => i % 2 === 0).map(([a, b, c]) => [Math.round(a), Math.round(b), Math.round(c)])))
if (Math.abs(t - 2291) > 15) throw new Error('should be near 38 min 11 s (Klotz 2015)')
