// Exercise the shipped selector with the frozen blind-evaluation oracle.
import { readFileSync } from 'node:fs';
const result = readFileSync(0, 'utf8');
const groups = JSON.parse(result);
if (groups.length !== 8 || groups.some(({ passed, total }) => total === 0 || passed !== total)) {
  throw new Error(`取辞回归检查失败 ${result}`);
}
console.log(`取辞通过 ${groups.reduce((sum, group) => sum + group.total, 0)} 个输入。`);
