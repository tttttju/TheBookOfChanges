import { describe, expect, it } from 'vitest';
import { teachingSplits } from '../teaching-record';
import { castTeachingRecord, hexagramTable, splitStalks, trigrams } from './divination';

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

  it('从 49 根枚举每轮所有可达草数及合法切分', () => {
    let totals = new Set([49]);
    for (const allowedRemoved of [[5, 9], [4, 8], [4, 8]]) {
      const nextTotals = new Set<number>();
      for (const total of totals) {
        for (let left = 1; left <= total - 2; left++) {
          const step = splitStalks(total, left);
          expect(step.left + step.right).toBe(total);
          expect(step.rightAfterHang).toBe(total - left - 1);
          for (const [pile, remainder] of [[left, step.leftRemainder], [step.rightAfterHang, step.rightRemainder]]) {
            expect(remainder).toBeGreaterThanOrEqual(1);
            expect(remainder).toBeLessThanOrEqual(4);
            expect((pile - remainder) % 4).toBe(0);
          }
          expect(step.removed).toBe(1 + step.leftRemainder + step.rightRemainder);
          expect(allowedRemoved).toContain(step.removed);
          expect(step.remaining + step.removed).toBe(total);
          nextTotals.add(step.remaining);
        }
      }
      totals = nextTotals;
    }
    expect(totals).toEqual(new Set([24, 28, 32, 36]));
  });

  it('上卦为行、下卦为列，64 个交点各有唯一卦序与卦名', () => {
    expect(trigrams).toEqual(['乾', '兑', '离', '震', '巽', '坎', '艮', '坤']);
    expect(hexagramTable).toHaveLength(8);
    for (const row of hexagramTable) expect(row).toHaveLength(8);
    const cells = hexagramTable.flat();
    expect(cells.map(cell => cell.id).sort((a, b) => a - b)).toEqual(Array.from({ length: 64 }, (_, i) => i + 1));
    expect(new Set(cells.map(cell => cell.name)).size).toBe(64);
    expect(cells.every(cell => Boolean(cell.name))).toBe(true);
    expect(hexagramTable[0][7]).toEqual({ id: 12, name: '否' });
    expect(hexagramTable[7][0]).toEqual({ id: 11, name: '泰' });
  });
});
