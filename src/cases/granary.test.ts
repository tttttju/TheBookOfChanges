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

  it('删条款时保留原稿与补充理由并替换建议', () => {
    const original = draft('shared');
    const result = resolveGranary(original, 'remove');
    expect(result.originalOpinion).toEqual(original);
    expect(result.opinion.action.id).toBe('direct');
    expect(result.opinion.reason).toBe(original.reason);
    expect(result.opinion.text).toContain(original.reason);
    expect(result.opinion.text).not.toContain('共锁');
    expect(result.reply).toContain('即日移粮');
  });

  it('缓运和直接借廒产生不同回应，且呼应意象指代与证据张力', () => {
    const delayByKey = resolveGranary(draft('delay'));
    const directByKey = resolveGranary(draft('direct'));
    expect(delayByKey.reply).toContain('原仓加盖');
    expect(delayByKey.reply).toContain('廒主');
    expect(directByKey.reply).toContain('钥匙照旧归廒主');
    expect(directByKey.reply).toContain('先避大雨要紧');

    const delayByRain = composeOpinion(granary, {
      motif: '鱼', subject: '这批待移的公粮', evidenceId: 'rain', actionId: 'delay', reason: '',
    })!;
    expect(resolveGranary(delayByRain).reply).toContain('这批待移的公粮');
    expect(resolveGranary(delayByRain).reply).toContain('先守住粮权');
  });
});
