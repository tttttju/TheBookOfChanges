import { expect, it } from 'vitest';
import { granary, resolveGranary } from './cases/granary';
import { merchant, merchantOutcome } from './cases/merchant';
import { appendEntry, beginGranary, clearJournal, composeOpinion, emptyJournal, openLetter, readJournal, sealEntry, storageKey } from './journal';

function simulateStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

it('封存第二案才生成关联来信，刷新和重复操作不改变原文或来信', () => {
  const storage = simulateStorage();
  const firstOpinion = composeOpinion(merchant, {
    motif: '宾', subject: merchant.subjects[0], evidenceId: 'ship', actionId: 'freight', reason: '',
  })!;
  const first = sealEntry(merchant, firstOpinion, merchantOutcome('freight').reply);
  appendEntry(storage, first);
  beginGranary(storage);
  expect(readJournal(storage)).toMatchObject({ entries: [first], granaryStarted: true, letter: null });

  const secondOpinion = composeOpinion(granary, {
    motif: '宾', subject: granary.subjects[0], evidenceId: 'key', actionId: 'direct', reason: '',
  })!;
  const second = sealEntry(granary, secondOpinion, resolveGranary(secondOpinion).reply);
  expect(appendEntry(storage, second).letter).toMatchObject({
    entryId: first.id, body: merchantOutcome(firstOpinion).letter, opened: false,
  });
  const opened = openLetter(storage);
  expect(opened.letter?.opened).toBe(true);
  expect(openLetter(storage)).toEqual(opened);
  expect(appendEntry(storage, second)).toEqual(opened);
  expect(readJournal(storage).entries).toEqual([first, second]);
});

it('可读取早期只有条目数组的案簿，并补出已完成两案的待开回信', () => {
  const storage = simulateStorage();
  const opinion = composeOpinion(merchant, {
    motif: '宾', subject: merchant.subjects[0], evidenceId: 'ship', actionId: 'refuse', reason: '',
  })!;
  const first = sealEntry(merchant, opinion, merchantOutcome('refuse').reply);
  const second = sealEntry(granary, opinion, '顾衡签押。');
  storage.setItem(storageKey, JSON.stringify([first, second]));
  expect(readJournal(storage)).toMatchObject({
    entries: [first, second], granaryStarted: true, letter: { entryId: first.id, opened: false },
  });
});

it('重开本轮会清空已保存的案簿', () => {
  const storage = simulateStorage();
  const opinion = composeOpinion(merchant, {
    motif: '宾', subject: merchant.subjects[0], evidenceId: 'ship', actionId: 'refuse', reason: '',
  })!;
  appendEntry(storage, sealEntry(merchant, opinion, merchantOutcome('refuse').reply));
  expect(clearJournal(storage)).toEqual(emptyJournal);
  expect(readJournal(storage)).toEqual(emptyJournal);
});
