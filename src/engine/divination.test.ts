import { describe, expect, it } from 'vitest';
import { teachingSplits } from '../teaching-record';
import { castTeachingRecord, splitStalks } from './divination';

describe('教学筮录', () => {
  it('逐变复现姤之遁，并取姤九二', () => {
    const result = castTeachingRecord(teachingSplits);
    expect(result.lines.map(line => line.value)).toEqual([8, 9, 7, 7, 7, 7]);
    expect(result.lines.map(line => line.steps.map(step => step.remaining))).toEqual([
      [40, 36, 32], [44, 40, 36], [40, 32, 28], [40, 32, 28], [40, 32, 28], [40, 32, 28],
    ]);
    expect(result.base).toMatchObject({ id: 44, upper: '乾', lower: '巽' });
    expect(result.changed).toMatchObject({ id: 33, upper: '乾', lower: '艮' });
    expect(result.movingPositions).toEqual([2]);
    expect(result.oracle).toMatchObject({ hexagramId: 44, position: 2, title: '姤九二' });
  });

  it('按整除留四、从右挂一并守恒', () => {
    expect(splitStalks(49, 20)).toEqual({
      total: 49, left: 20, right: 29, rightAfterHang: 28,
      leftRemainder: 4, rightRemainder: 4, removed: 9, remaining: 40,
    });
  });

  it.each([0, -1, 48, 49, 20.5, NaN])('拒绝非法左堆数 %s', left => {
    expect(() => splitStalks(49, left)).toThrow(RangeError);
  });
});
