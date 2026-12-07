export function selectReading(lines: readonly number[]): readonly string[] {
  if (!Array.isArray(lines) || lines.length !== 6) {
    throw new RangeError('须自下而上提供六爻。');
  }

  const moving: number[] = [];
  const still: number[] = [];

  for (let index = 0; index < 6; index++) {
    const position = index + 1;
    switch (lines[index]) {
      case 6:
      case 9:
        moving.push(position);
        break;
      case 7:
      case 8:
        still.push(position);
        break;
      default:
        throw new RangeError(`第 ${position} 爻的爻值须为 6、7、8 或 9。`);
    }
  }

  switch (moving.length) {
    case 0:
      return ['base'];
    case 1:
    case 2:
      return moving.reverse().map(position => `base:${position}`);
    case 3:
      // 未查卦变图时，依本卦、之卦的顺序并读。
      return ['base', 'changed'];
    case 4:
    case 5:
      return still.map(position => `changed:${position}`);
    default:
      // 六爻全动，乾取用九，坤取用六。
      if (lines.every(value => value === 9)) return ['use9'];
      if (lines.every(value => value === 6)) return ['use6'];
      return ['changed'];
  }
}
