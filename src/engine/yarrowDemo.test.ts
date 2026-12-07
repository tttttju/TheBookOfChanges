import { describe, expect, it } from 'vitest';
import {
  buildYarrowDemo,
  generateRandomLineSplits,
  LINE_VALUE_TABLE,
  MANUAL_EXAMPLE_SPLITS,
  ORACLE_RULES,
} from './yarrowDemo';

describe('3D yarrow algorithm demo engine', () => {
  it('reproduces the manual example (49 -> 40 -> 36 -> 32, value 8 少阴)', () => {
    const plan = buildYarrowDemo(MANUAL_EXAMPLE_SPLITS);
    expect(plan.rounds).toHaveLength(3);
    expect(plan.rounds[0]).toMatchObject({ total: 49, left: 20, right: 29, rightAfterHang: 28, leftRemainder: 4, rightRemainder: 4, removed: 9, remaining: 40 });
    expect(plan.rounds[1]).toMatchObject({ total: 40, left: 17, right: 23, rightAfterHang: 22, leftRemainder: 1, rightRemainder: 2, removed: 4, remaining: 36 });
    expect(plan.rounds[2]).toMatchObject({ total: 36, left: 17, right: 19, rightAfterHang: 18, leftRemainder: 1, rightRemainder: 2, removed: 4, remaining: 32 });
    expect(plan.lineValue).toBe(8);
    expect(plan.lineInfo.name).toBe('少阴');
  });

  it('accounts for all 50 unique stalks in every single animation step', () => {
    const plan = buildYarrowDemo(MANUAL_EXAMPLE_SPLITS);
    expect(plan.steps.length).toBeGreaterThanOrEqual(16);

    for (const step of plan.steps) {
      expect(step.stalks).toHaveLength(50);
      const ids = new Set(step.stalks.map(s => s.id));
      expect(ids.size).toBe(50);
      expect(step.counts.taiji + step.counts.active + step.counts.removedTotal).toBe(50);
    }
  });

  it('satisfies Dayanshi invariants across 100 random trials', () => {
    let seed = 42;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < 100; i++) {
      const splits = generateRandomLineSplits(rng);
      const plan = buildYarrowDemo(splits);
      expect([5, 9]).toContain(plan.rounds[0].removed);
      expect([4, 8]).toContain(plan.rounds[1].removed);
      expect([4, 8]).toContain(plan.rounds[2].removed);
      expect([24, 28, 32, 36]).toContain(plan.rounds[2].remaining);
      expect([6, 7, 8, 9]).toContain(plan.lineValue);
    }
  });

  it('includes complete line value and 0-6 moving-line oracle rules from the manual', () => {
    expect(LINE_VALUE_TABLE.map(v => v.value)).toEqual([6, 7, 8, 9]);
    expect(ORACLE_RULES.map(r => r.movingCount)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
});
