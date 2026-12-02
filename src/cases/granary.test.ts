import { describe, expect, it } from 'vitest';
import { composeOpinion } from '../journal';
import { granary, resolveGranary } from './granary';

function draft(actionId: string) {
  return composeOpinion(granary, {
    motif: '宾', subject: granary.subjects[0], evidenceId: 'key', actionId, reason: '钥匙决定谁能启廒。',
  })!;
}

describe('公仓案', () => {
  it('共锁条款可保留，保留时县吏确实须添锁', () => {
    const original = draft('shared');
    const result = resolveGranary(original, 'keep');
    expect(result.opinion.text).toBe(original.text);
    expect(result.reply).toContain('两家各持一钥');
  });

  it('删条款时保留原稿并替换建议', () => {
    const original = draft('shared');
    const result = resolveGranary(original, 'remove');
    expect(result.originalOpinion).toEqual(original);
    expect(result.opinion.action.id).toBe('direct');
    expect(result.opinion.text).not.toContain('共锁');
    expect(result.reply).toContain('即日移粮');
  });

  it('缓运和直接借廒产生不同回应', () => {
    expect(resolveGranary(draft('delay')).reply).toContain('原仓加盖');
    expect(resolveGranary(draft('direct')).reply).toContain('钥匙照旧归廒主');
  });
});
