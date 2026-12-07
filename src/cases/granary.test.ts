import { describe, expect, it } from 'vitest';
import { composeOpinion } from '../journal';
import { granary, granaryTension, resolveGranary } from './granary';
import { quotesWellFormed } from './prose';

function draft(actionId: string, evidenceId = 'key', motif: '包' | '鱼' | '宾' = '宾', subject: string = granary.subjects[0]) {
  return composeOpinion(granary, { motif, subject, evidenceId, actionId, reason: '钥匙决定谁能启廒。' })!;
}

describe('公仓案', () => {
  it('只有原稿选择共锁时才须回应施压', () => {
    expect(() => resolveGranary(draft('shared'))).toThrow('须先回应施压');
    for (const id of ['direct', 'delay']) {
      for (const choice of ['keep', 'remove'] as const) {
        expect(() => resolveGranary(draft(id), choice)).toThrow('只有共锁条款');
      }
    }
  });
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

  it('缓运和直接借廒产生不同回应', () => {
    expect(resolveGranary(draft('delay')).reply).toContain('原仓加盖');
    expect(resolveGranary(draft('direct')).reply).toContain('钥匙照旧归廒主');
  });

  it('所引事实与最终措施相悖时当场点出，相符时不加话', () => {
    expect(granaryTension('direct', 'key')).not.toBe('');
    expect(granaryTension('direct', 'rain')).toBe('');
    expect(granaryTension('delay', 'rain')).not.toBe('');
    expect(granaryTension('delay', 'key')).toBe('');
    expect(granaryTension('remove', 'key')).not.toBe('');
    expect(granaryTension('keep', 'key')).toBe('');
    expect(resolveGranary(draft('delay', 'rain')).reply).not.toBe(resolveGranary(draft('delay', 'key')).reply);
    expect(resolveGranary(draft('shared', 'key'), 'remove').reply)
      .not.toBe(resolveGranary(draft('shared', 'rain'), 'remove').reply);
  });

  it('回应不复述意象指代，引号成对不嵌套', () => {
    const cases = [
      ...['direct', 'delay'].flatMap(action => granary.facts.map(fact => ({ action, fact: fact.id, pressure: undefined }))),
      ...(['keep', 'remove'] as const).flatMap(pressure => granary.facts.map(fact => ({ action: 'shared', fact: fact.id, pressure }))),
    ];
    for (const { action, fact, pressure } of cases) {
      const opinion = draft(action, fact, '鱼', '这批待移的公粮');
      const { reply } = resolveGranary(opinion, pressure);
      expect(reply).not.toContain('这批待移的公粮');
      expect(reply).not.toContain('解“');
      expect(quotesWellFormed(reply)).toBe(true);
    }
  });
});
