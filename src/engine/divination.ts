import { selectReading } from './selectReading';

export function splitStalks(total: number, left: number) {
  if (!Number.isInteger(total) || !Number.isInteger(left) || left < 1 || total - left < 2) {
    throw new RangeError('左堆须有蓍草，右堆挂一后仍须有蓍草。');
  }

  const right = total - left;
  const rightAfterHang = right - 1;
  const leftRemainder = left % 4 || 4;
  const rightRemainder = rightAfterHang % 4 || 4;
  const removed = 1 + leftRemainder + rightRemainder;

  return { total, left, right, rightAfterHang, leftRemainder, rightRemainder, removed, remaining: total - removed };
}

export type ChangeStep = ReturnType<typeof splitStalks>;
type LineValue = 6 | 7 | 8 | 9;

export const trigrams = ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤'] as const;
const patterns = ['111', '110', '101', '100', '011', '010', '001', '000'];

const hexagramIds = [
  [1, 10, 13, 25, 44, 6, 33, 12],
  [43, 58, 49, 17, 28, 47, 31, 45],
  [14, 38, 30, 21, 50, 64, 56, 35],
  [34, 54, 55, 51, 32, 40, 62, 16],
  [9, 61, 37, 42, 57, 59, 53, 20],
  [5, 60, 63, 3, 48, 29, 39, 8],
  [26, 41, 22, 27, 18, 4, 52, 23],
  [11, 19, 36, 24, 46, 7, 15, 2],
];
export const hexagramNames = [
  '乾', '坤', '屯', '蒙', '需', '讼', '师', '比', '小畜', '履', '泰', '否', '同人', '大有', '谦', '豫',
  '随', '蛊', '临', '观', '噬嗑', '贲', '剥', '复', '无妄', '大畜', '颐', '大过', '坎', '离', '咸', '恒',
  '遁', '大壮', '晋', '明夷', '家人', '睽', '蹇', '解', '损', '益', '夬', '姤', '萃', '升', '困', '井',
  '革', '鼎', '震', '艮', '渐', '归妹', '丰', '旅', '巽', '兑', '涣', '节', '中孚', '小过', '既济', '未济',
];
export const hexagramTable = hexagramIds.map(row => row.map(id => ({ id, name: hexagramNames[id - 1] })));

function identify(bits: number[]) {
  const upper = patterns.indexOf(bits.slice(3).join(''));
  const lower = patterns.indexOf(bits.slice(0, 3).join(''));
  return { ...hexagramTable[upper][lower], upper: trigrams[upper], lower: trigrams[lower] };
}

export const gouOracle = {
  hexagramId: 44,
  position: 2,
  title: '姤九二',
  text: '包有鱼，无咎，不利宾。',
  gloss: '包，裹藏或容纳。鱼，在包中的鱼。宾，前来的客人。无咎，没有过失。不利宾，对宾客不利。',
};

export function castTeachingRecord(splits: readonly (readonly [number, number, number])[]) {
  if (splits.length !== 6) throw new RangeError('一卦须有六爻。');

  const lines = splits.map(rounds => {
    const steps: ChangeStep[] = [];
    let total = 49;
    for (const left of rounds) {
      const step = splitStalks(total, left);
      steps.push(step);
      total = step.remaining;
    }
    return { steps, value: (total / 4) as LineValue };
  });
  const movingPositions = lines.flatMap(({ value }, index) => value === 6 || value === 9 ? [index + 1] : []);
  const base = identify(lines.map(({ value }) => value === 7 || value === 9 ? 1 : 0));
  const changed = identify(lines.map(({ value }) => value === 6 || value === 7 ? 1 : 0));

  const readings = selectReading(lines.map(line => line.value));
  if (base.id !== gouOracle.hexagramId || readings.length !== 1 || readings[0] !== `base:${gouOracle.position}`) {
    throw new RangeError('这份教学筮录应取姤九二。');
  }

  return { lines, movingPositions, base, changed, oracle: gouOracle };
}
