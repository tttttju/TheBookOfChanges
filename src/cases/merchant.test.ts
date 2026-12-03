import { describe, expect, it } from 'vitest';
import { composeOpinion } from '../journal';
import { merchant, merchantOutcome } from './merchant';
import { quotesWellFormed } from './prose';

const draft = (actionId: string, evidenceId: string, motif: '包' | '鱼' | '宾' = '宾', subject: string = merchant.subjects[0]) =>
  composeOpinion(merchant, { motif, subject, evidenceId, actionId, reason: '' })!;

const allOpinions = merchant.actions.flatMap(action =>
  merchant.facts.flatMap(fact => (['包', '鱼', '宾'] as const).flatMap(motif =>
    merchant.subjects.map(subject => draft(action.id, fact.id, motif, subject)))));

describe('船主案', () => {
  it('三种建议有不同的行动与凭据，回信未收录在公开案卷', () => {
    expect(merchant.facts).toHaveLength(3);
    const outcomes = merchant.actions.map(action => merchantOutcome(action.id));
    expect(new Set(outcomes.map(outcome => outcome.action)).size).toBe(3);
    expect(new Set(outcomes.map(outcome => outcome.evidence)).size).toBe(3);
    for (const outcome of outcomes) expect(JSON.stringify(merchant)).not.toContain(outcome.letter);
  });

  it('所引事实与建议相悖时当场点出，相符时不加话', () => {
    expect(merchantOutcome(draft('refuse', 'ship')).tension).not.toBe('');
    expect(merchantOutcome(draft('admit', 'books')).tension).not.toBe('');
    expect(merchantOutcome(draft('admit', 'old-contract')).tension).not.toBe('');
    expect(merchantOutcome(draft('refuse', 'books')).tension).toBe('');
    expect(merchantOutcome(draft('admit', 'ship')).tension).toBe('');
    for (const fact of merchant.facts) expect(merchantOutcome(draft('freight', fact.id)).tension).toBe('');
    expect(merchantOutcome(draft('refuse', 'ship')).reply).not.toBe(merchantOutcome(draft('refuse', 'books')).reply);
  });

  it('回应与回信不复述意象指代，回信只随建议变化、不提示对读', () => {
    for (const opinion of allOpinions) {
      const outcome = merchantOutcome(opinion);
      expect(outcome.reply).not.toContain(opinion.subject);
      expect(outcome.letter).toBe(merchantOutcome(opinion.action.id as never).letter);
      expect(outcome.letter).not.toMatch(/对读|对上了|原话/);
      expect(quotesWellFormed(outcome.reply)).toBe(true);
      expect(quotesWellFormed(outcome.letter)).toBe(true);
    }
  });
});
