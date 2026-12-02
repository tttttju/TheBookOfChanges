import { expect, it } from 'vitest';
import { merchant, merchantOutcome } from './merchant';

it('三种建议有不同的行动与凭据，回信未收录在公开案卷', () => {
  expect(merchant.facts).toHaveLength(3);
  const outcomes = merchant.actions.map(action => merchantOutcome(action.id));
  expect(new Set(outcomes.map(outcome => outcome.action)).size).toBe(3);
  expect(new Set(outcomes.map(outcome => outcome.evidence)).size).toBe(3);
  for (const outcome of outcomes) expect(JSON.stringify(merchant)).not.toContain(outcome.letter);
});
