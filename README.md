# Educational Simulations

Three original, silent WebGL storytelling experiments exploring different scientific and mathematical models. The visual scenes were developed as private animated Short concepts, presented here as standalone browser demonstrations with the original model and rendering code. No music, sound cues, recordings, personal configuration, logs, external calls or monetized content are included.

## Demos

- **Fair coin, unequal outcomes (`coin-flip-money`)**: 100 hypothetical people start with equal balances, pair up randomly, and transfer a fraction of the smaller balance according to a fair coin flip. The deterministic seeded model conserves the total balance. This is a mathematical illustration, not a wagering service or financial advice.
- **A hole through Earth (`hole-through-earth`)**: an idealized airless pole-to-pole fall, using radial density from the Preliminary Reference Earth Model (PREM). It omits air, heat, material limits and other real-world complications. The numerical experiment is illustrative, not a proposed engineering project. The geometry of Earth's land masses is derived from the public-domain Natural Earth 1:110m data.
- **Rising sea (`rising-sea`)**: a seeded artificial ecosystem with evolving traits, terrain and a changing water level. The depicted seed was deliberately selected for a divergent outcome, not a statistically representative sample or climate prediction.

## Run locally

No install or build step is required. From this repository, run an existing Python interpreter:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8000/`. The demos are portrait-oriented silent animations and run in a modern WebGL-capable browser. Use the browser's back button to return to the index.

With an existing modern Node.js, run `npm test` for deterministic model checks.

## Sources and notices

- Three.js 0.187.0 is vendored under the MIT license (see `vendor/three/LICENSE.txt`).
- Natural Earth land data, 1:110m, public domain, https://www.naturalearthdata.com/about/terms-of-use/ (transformed into land.js using World Atlas).
- Earth density equations: Dziewonski and Anderson (1981), Preliminary reference Earth model; approximate travel time compared to A. R. Klotz (2015), The gravity tunnel in a non-uniform Earth, arXiv:1308.1342.
- System typefaces replace earlier font files to avoid bundling assets. No audio assets or third-party music are included.
- Original source illustrations, simulation logic, captions, and shared rendering code are distinct from third-party library/data notices.

## License

The root MIT license for original source applies only to the original simulation, presentation and rendering code. Three.js and Natural Earth are governed by their separate notices above.

