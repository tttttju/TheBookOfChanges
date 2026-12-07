import type { CaseFile, CaseTensions } from './merchant';
import { composeOpinion, sealEntry } from '../journal';
import type { Opinion } from '../journal';

export const granary = {
  id: 'granary',
  title: '公仓借廒',
  visitor: '县吏 · 顾衡',
  date: '六月初四',
  source: '虚构演练旧案',
  question: '雨季将至，公粮要不要先移入富户的空廒？',
  introduction: '顾衡携一纸借廒契来。公仓屋瓦漏雨，城东富户愿腾出一间干燥粮廒。搬粮的人已经聚在门外，只等签押。',
  facts: [
    { id: 'rain', text: '公仓屋瓦漏雨，官报说两日后还有大雨。' },
    { id: 'dry', text: '借来的空廒干燥，今日即可收粮。' },
    { id: 'key', text: '契书写明，廒门的钥匙由廒主独持。' },
  ],
  subjects: ['廒主', '暂借外廒的县吏', '这批待移的公粮'],
  actions: [
    { id: 'direct', label: '直接借廒', wording: '请即日将公粮移入外廒，钥匙照旧归廒主。', tradeoff: '赶在雨前移粮，开廒得由廒主应允。' },
    { id: 'delay', label: '缓运护粮', wording: '请暂缓移粮，先在原仓加盖苫布。', tradeoff: '仍可支取公粮，须赶在大雨前遮好。' },
    { id: 'shared', label: '共锁后移粮', wording: '请先加一把公仓锁，两家各持一钥，共锁之后再移粮。', tradeoff: '两家都能约束开廒，先等对方同意改契。' },
  ],
} as const satisfies CaseFile;

export const pressureWords = '顾衡按住契书。“廒主等着签押。把共锁两字去了，今夜便能搬完。你若定要留，我得先让车夫散了。”';

export type PressureChoice = 'keep' | 'remove';

type GranaryOutcome = Exclude<(typeof granary.actions)[number]['id'], 'shared'> | PressureChoice;

/** 所引事实与最终措施相悖时，顾衡当面点出；其余情况不加话。 */
const tensions: CaseTensions<GranaryOutcome> = {
  direct: { key: '顾衡看了一眼契书。“钥匙在廒主手里，这条是你写在前头的。”' },
  delay: {
    rain: '顾衡皱眉。“两日后有大雨，这条是你自己引的。”',
    dry: '顾衡皱眉。“外廒是干的，你也看见了。”',
  },
  remove: { key: '顾衡收起笔。“你原先引的，正是钥匙那一条。”' },
} satisfies CaseTensions<GranaryOutcome, (typeof granary.facts)[number]['id']>;

export function granaryTension(outcome: GranaryOutcome, evidenceId: string) {
  return tensions[outcome]?.[evidenceId] ?? '';
}

export function resolveGranary(original: Opinion, pressure?: PressureChoice) {
  if (original.action.id === 'shared' && !pressure) throw new Error('公仓共锁须先回应施压。');
  if (original.action.id !== 'shared' && pressure) throw new Error('只有共锁条款可以坚持或删去。');
  const evidenceId = original.evidence.id;

  if (pressure === 'remove') {
    const opinion = composeOpinion(granary, {
      motif: original.motif, subject: original.subject, evidenceId, actionId: 'direct', reason: original.reason,
    });
    if (!opinion) throw new Error('公仓定稿无法生成。');
    return {
      opinion, originalOpinion: original, pressure,
      reply: '顾衡收走删了条款的定稿，即日移粮。签押后的借廒契上，钥匙照旧归廒主。' + granaryTension('remove', evidenceId),
    };
  }
  if (pressure === 'keep') {
    return {
      opinion: original, originalOpinion: original, pressure,
      reply: '顾衡让车夫先歇着，遣人带改契去见廒主。契上写定两家各持一钥，添锁之前公粮留在原仓。',
    };
  }

  const outcome = original.action.id === 'delay' ? 'delay' : 'direct';
  return {
    opinion: original,
    reply: (outcome === 'delay'
      ? '顾衡撤下借廒契，叫人连夜在原仓加盖苫布。廒主的钥匙没有交接，粮仍由公仓看管。'
      : '顾衡照原契签押，趁雨未到即日移粮。借廒契写明钥匙照旧归廒主。') + granaryTension(outcome, evidenceId),
  };
}

export function sealGranary(original: Opinion, pressure?: PressureChoice) {
  const result = resolveGranary(original, pressure);
  return {
    ...sealEntry(granary, result.opinion, result.reply),
    originalOpinion: result.originalOpinion,
    pressure,
  };
}
