import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
const { selectReading } = await import(pathToFileURL(process.argv[2]));
const groups = Array.from({length: 8}, () => ({passed: 0, total: 0}));
function check(group, fn) {
  groups[group].total++;
  try { fn(); groups[group].passed++; } catch {}
}
for (let bits = 0; bits < 4096; bits++) {
  const lines = Object.freeze(Array.from({length: 6}, (_, i) => 6 + ((bits >> (2*i)) & 3)));
  const positions = [1,2,3,4,5,6];
  const moving = positions.filter(i => [6,9].includes(lines[i-1]));
  const fixed = positions.filter(i => !moving.includes(i));
  const answers = [
    ['base'], moving.map(i => 'base:'+i), moving.toReversed().map(i => 'base:'+i),
    ['base','changed'], fixed.map(i => 'changed:'+i), fixed.map(i => 'changed:'+i),
    [lines.every(v => v===9) ? 'use9' : lines.every(v => v===6) ? 'use6' : 'changed']
  ];
  check(moving.length, () => assert.deepEqual(selectReading(lines), answers[moving.length]));
}
for (const invalid of [[], [7,7,7,7,7], Array(7).fill(8), ...[5,10,7.5,NaN,Infinity,'7',undefined].map(v=>[7,v,8,9,6,7]), Array(6)]) {
  check(7, () => assert.throws(()=>selectReading(invalid), RangeError));
}
console.log(JSON.stringify(groups));
