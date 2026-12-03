import type { CaseFile } from './merchant';
import { composeOpinion } from '../journal';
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

function granaryReplyNote(opinion: Opinion, pressure?: PressureChoice): string {
  const reading = `你以“${opinion.subject}”解“${opinion.motif}”，`;
  if (pressure === 'remove') {
    return `“${reading}先前虽要共锁，如今既肯让步，我也好立刻交差。”`;
  }
  if (pressure === 'keep') {
    return `“${reading}既执意护着这把锁，我便按你的话去与廒主重谈。”`;
  }
  if (opinion.action.id === 'direct' && opinion.evidence.id === 'key') {
    return `“${reading}明明提了钥匙在廒主手里，还是准我即日移粮，可见先避大雨要紧。”`;
  }
  if (opinion.action.id === 'delay' && opinion.evidence.id !== 'key') {
    return `“${reading}既知雨期将近、外廒干燥，仍劝我缓运，看来你是宁可先守住粮权。”`;
  }
  return `“${reading}所重在‘${opinion.evidence.text.replace(/。$/, '')}’，我照此回报上峰。”`;
}

export function resolveGranary(original: Opinion, pressure?: PressureChoice) {
  if (original.action.id === 'shared' && !pressure) throw new Error('公仓共锁须先回应施压。');

  if (pressure === 'remove') {
    const opinion = composeOpinion(granary, {
      motif: original.motif, subject: original.subject, evidenceId: original.evidence.id, actionId: 'direct', reason: original.reason,
    });
    if (!opinion) throw new Error('公仓定稿无法生成。');
    return {
      opinion, originalOpinion: original, pressure,
      reply: `顾衡收走删了条款的定稿，即日移粮。签押后的借廒契上，钥匙照旧归廒主。${granaryReplyNote(opinion, pressure)}`,
    };
  }
  if (pressure === 'keep') {
    return {
      opinion: original, originalOpinion: original, pressure,
      reply: `顾衡让车夫先歇着，遣人带改契去见廒主。契上写定两家各持一钥，添锁之前公粮留在原仓。${granaryReplyNote(original, pressure)}`,
    };
  }

  return {
    opinion: original,
    reply: (original.action.id === 'delay'
      ? '顾衡撤下借廒契，叫人连夜在原仓加盖苫布。廒主的钥匙没有交接，粮仍由公仓看管。'
      : '顾衡照原契签押，趁雨未到即日移粮。借廒契写明钥匙照旧归廒主。') + granaryReplyNote(original),
  };
}
