import { expect, it } from 'vitest';
import { granary, sealGranary } from './cases/granary';
import { merchant, merchantOutcome } from './cases/merchant';
import type { MerchantAction } from './cases/merchant';
import { appendEntry, beginGranary, clearJournal, composeOpinion, emptyJournal, openLetter, readJournal, sealEntry, storageKey } from './journal';

function simulateStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

function sealMerchant(actionId: MerchantAction) {
  const opinion = composeOpinion(merchant, {
    motif: '宾', subject: merchant.subjects[0], evidenceId: 'ship', actionId, reason: '须顾及运期。',
  })!;
  return sealEntry(merchant, opinion, merchantOutcome(opinion).reply);
}

function granaryOpinion(actionId: (typeof granary.actions)[number]['id']) {
  return composeOpinion(granary, {
    motif: '宾', subject: granary.subjects[0], evidenceId: 'key', actionId, reason: '开廒须有钥匙。',
  })!;
}

it.each([merchant, granary])('$title 只接受本卷的指代、事实与措施，原话随断语一起封存', file => {
  const fact = file.facts[0];
  const action = file.actions[0];
  expect(new Set(file.facts.map(item => item.id)).size).toBe(file.facts.length);
  expect(new Set(file.actions.map(item => item.id)).size).toBe(file.actions.length);
  const draft = { motif: '宾' as const, subject: file.subjects[0], evidenceId: fact.id, actionId: action.id, reason: ' 案中理由。 ' };
  const opinion = composeOpinion(file, draft)!;
  expect(opinion).toMatchObject({ evidence: fact, action, subject: draft.subject, motif: draft.motif, reason: '案中理由。' });
  for (const text of [draft.subject, fact.text, '案中理由。', action.wording]) expect(opinion.text).toContain(text);
  expect(composeOpinion(file, { ...draft, subject: '' })).toBeNull();
  expect(composeOpinion(file, { ...draft, evidenceId: '' })).toBeNull();
  expect(composeOpinion(file, { ...draft, actionId: '' })).toBeNull();
  const otherCase = file.id === merchant.id ? granary : merchant;
  expect(composeOpinion(file, { ...draft, evidenceId: otherCase.facts[0].id })).toBeNull();
  expect(composeOpinion(file, { ...draft, actionId: otherCase.actions[0].id })).toBeNull();
});

const granaryChoices = [
  { action: 'direct', pressure: undefined }, { action: 'delay', pressure: undefined },
  { action: 'shared', pressure: 'keep' }, { action: 'shared', pressure: 'remove' },
] as const;

it.each(merchant.actions.flatMap(({ id }) => granaryChoices.map(choice => ({ firstAction: id, ...choice }))))(
  '封存并重读 $firstAction / $action / $pressure 两案与来信', ({ firstAction, action, pressure }) => {
    const storage = simulateStorage();
    const first = sealMerchant(firstAction);
    appendEntry(storage, first);
    expect(readJournal(storage)).toEqual({ entries: [first], granaryStarted: false, letter: null });
    beginGranary(storage);
    expect(readJournal(storage)).toEqual({ entries: [first], granaryStarted: true, letter: null });

    const original = granaryOpinion(action);
    const second = sealGranary(original, pressure);
    appendEntry(storage, second);
    const sealed = readJournal(storage);
    expect(sealed.entries).toEqual([first, second]);
    for (const [index, file] of [merchant, granary].entries()) {
      expect(sealed.entries[index]).toMatchObject({
        caseId: file.id, date: file.date, question: file.question,
      });
      expect(sealed.entries[index].oracle).toContain('姤九二');
      expect(sealed.entries[index].oracle).toContain('包有鱼，无咎，不利宾。');
    }
    expect(sealed.entries[1].originalOpinion).toEqual(pressure ? original : undefined);
    expect(sealed.entries[1].opinion.action.id).toBe(pressure === 'remove' ? 'direct' : action);
    expect(sealed.entries[1].pressure).toBe(pressure);
    const outcome = merchantOutcome(firstAction);
    expect(sealed.letter).toMatchObject({
      entryId: first.id, body: outcome.letter, action: outcome.action, evidence: outcome.evidence, opened: false,
    });

    const opened = openLetter(storage);
    expect(opened.letter).toEqual({ ...sealed.letter, opened: true });
    expect(openLetter(storage)).toEqual(opened);
    expect(appendEntry(storage, { ...first, reply: '重试写入' })).toEqual(opened);
    expect(appendEntry(storage, second)).toEqual(opened);
    expect(readJournal(storage)).toEqual(opened);
  });

it('接帖与拆信须满足前置进度，抢先落印不会写入半轮结果', () => {
  const storage = simulateStorage();
  expect(beginGranary(storage)).toEqual(emptyJournal);
  expect(openLetter(storage)).toEqual(emptyJournal);
  const second = sealGranary(granaryOpinion('direct'));
  expect(() => appendEntry(storage, second)).toThrow();
  expect(storage.getItem(storageKey)).toBeNull();
  const first = sealMerchant('admit');
  appendEntry(storage, first);
  expect(() => appendEntry(storage, second)).toThrow();
  expect(openLetter(storage)).toEqual({ entries: [first], granaryStarted: false, letter: null });
});

it('可读取早期只有条目数组的案簿，并补出已完成两案的待开回信', () => {
  const storage = simulateStorage();
  const first = { ...sealMerchant('refuse'), id: '旧卷一' };
  const second = sealGranary(granaryOpinion('delay'));
  storage.setItem(storageKey, JSON.stringify([first, second]));
  const restored = readJournal(storage);
  expect(restored.entries).toEqual([first, second]);
  expect(restored.granaryStarted).toBe(true);
  expect(restored.letter).toMatchObject({ entryId: first.id, opened: false });
  expect(appendEntry(storage, sealMerchant('freight')).entries).toEqual([first, second]);
});

it('重读旧卷与已拆回信时保留封存当时的措辞', () => {
  const storage = simulateStorage();
  const first = sealMerchant('freight');
  first.opinion.evidence.text = '旧版事实卡的原话。';
  first.opinion.action.wording = '旧版承运条件。';
  first.opinion.text = '旧版已盖印的断语全文。';
  const second = sealGranary(granaryOpinion('shared'), 'remove');
  const letter = { entryId: first.id, date: '六月初七', action: '旧行动。', evidence: '旧凭据。', body: '旧信原文。', opened: true };
  const saved = { entries: [first, second], granaryStarted: true, letter };
  storage.setItem(storageKey, JSON.stringify(saved));
  expect(readJournal(storage)).toEqual(saved);
  expect(openLetter(storage)).toEqual(saved);
  expect(appendEntry(storage, sealMerchant('freight'))).toEqual(saved);
  expect(readJournal(storage)).toEqual(saved);
});

it('重开本轮会清空已保存的案簿', () => {
  const storage = simulateStorage();
  appendEntry(storage, sealMerchant('refuse'));
  expect(clearJournal(storage)).toEqual(emptyJournal);
  expect(readJournal(storage)).toEqual(emptyJournal);
});
