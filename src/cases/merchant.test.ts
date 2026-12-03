import { expect, it } from 'vitest';
import { composeOpinion } from '../journal';
import { merchant, merchantOutcome } from './merchant';

it('三种建议有不同的行动与凭据，回信未收录在公开案卷', () => {
  expect(merchant.facts).toHaveLength(3);
  const outcomes = merchant.actions.map(action => merchantOutcome(action.id));
  expect(new Set(outcomes.map(outcome => outcome.action)).size).toBe(3);
  expect(new Set(outcomes.map(outcome => outcome.evidence)).size).toBe(3);
  for (const outcome of outcomes) expect(JSON.stringify(merchant)).not.toContain(outcome.letter);
});

it('同一建议下，不同意象指代与所引证据会改变当场回应与回信', () => {
  const guestFreight = composeOpinion(merchant, {
    motif: '宾', subject: '新来的船主', evidenceId: 'ship', actionId: 'freight', reason: '',
  })!;
  const fishFreight = composeOpinion(merchant, {
    motif: '鱼', subject: '这批待运的布', evidenceId: 'books', actionId: 'freight', reason: '',
  })!;
  const guestOutcome = merchantOutcome(guestFreight);
  const fishOutcome = merchantOutcome(fishFreight);

  expect(guestOutcome.reply).toContain('新来的船主');
  expect(fishOutcome.reply).toContain('这批待运的布');
  expect(guestOutcome.letter).toContain('解“宾”');
  expect(fishOutcome.letter).toContain('释“鱼”');
  expect(guestOutcome.letter).not.toBe(fishOutcome.letter);

  const tensionRefuse = composeOpinion(merchant, {
    motif: '宾', subject: '新来的船主', evidenceId: 'ship', actionId: 'refuse', reason: '',
  })!;
  expect(merchantOutcome(tensionRefuse).reply).toContain('宁担误期之责');
});
