import { test } from 'node:test';
import assert from 'node:assert/strict';
import {run as exchange, N, START} from '../coin-flip-money/sim.js';
import {run as rising, CAP, YEARS, sea} from '../rising-sea/sim.js';
import FALL from '../hole-through-earth/fall.js';

test('exchange model is deterministic, nonnegative, and conserves the initial total',()=>{
  const once=exchange(7,1000), twice=exchange(7,1000);
  assert.deepEqual(once,twice); assert.equal(once.length,N);
  assert.ok(once.every(x=>x>=0));assert.ok(Math.abs(once.reduce((a,b)=>a+b,0)-N*START)<1e-7);
});
test('island model is deterministic and bounded',()=>{
  const once=rising(17), twice=rising(17); assert.deepEqual(once.log,twice.log);
  assert.ok(once.log.length<=YEARS);assert.ok(once.log.every(x=>x.alive<=CAP && x.alive>=0));
  assert.ok(once.all.every(x=>x.fin>=0&&x.fin<=1&&x.leg>0));assert.ok(sea(YEARS)>sea(0));
});
test('gravity-tunnel data crosses the centre and approaches the opposite surface',()=>{
  assert.ok(FALL.length>80); assert.ok(FALL[0][1]>6300);assert.ok(FALL.at(-1)[1]<-6300);
  assert.ok(FALL.at(-1)[0]>2200 && FALL.at(-1)[0]<2400);assert.ok(FALL.some(x=>Math.abs(x[1])<100));
  for(let i=1;i<FALL.length;i++) assert.ok(FALL[i][0]>FALL[i-1][0]);
});
