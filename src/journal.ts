import { gouOracle } from './engine/divination';
import { merchant, merchantOutcome } from './cases/merchant';
import type { CaseFile, CaseAction } from './cases/merchant';

export interface Draft {
  motif: '包' | '鱼' | '宾';
  subject: string;
  evidenceId: string;
  actionId: string;
  reason: string;
}

export interface Opinion {
  motif: Draft['motif'];
  subject: string;
  evidence: { id: string; text: string };
  action: CaseAction;
  reason: string;
  text: string;
}

export interface Entry {
  id: string;
  caseId: string;
  title: string;
  date: string;
  question: string;
  oracle: string;
  opinion: Opinion;
  reply: string;
  originalOpinion?: Opinion;
  pressure?: 'keep' | 'remove';
}

export function composeOpinion(file: CaseFile, draft: Draft): Opinion | null {
  const evidence = file.facts.find(fact => fact.id === draft.evidenceId);
  const action = file.actions.find(option => option.id === draft.actionId);
  if (!evidence || !action || !file.subjects.includes(draft.subject)) return null;
  const reason = draft.reason.trim();
  const rationale = reason ? ` ${reason}` : '';
  return {
    motif: draft.motif,
    subject: draft.subject,
    evidence: { ...evidence },
    action: { ...action },
    reason,
    text: `我以“${draft.subject}”释“${draft.motif}”。卷中写道“${evidence.text}”${rationale}\n${action.wording}`,
  };
}

export function sealEntry(file: CaseFile, opinion: Opinion, reply: string): Entry {
  return {
    id: `sealed-${file.id}`,
    caseId: file.id,
    date: file.date,
    title: file.title,
    question: file.question,
    oracle: `${gouOracle.title}　${gouOracle.text}`,
    opinion,
    reply,
  };
}

export const storageKey = 'the-book-of-changes:journal:v1';

export interface Letter {
  entryId: string;
  date: string;
  action: string;
  evidence: string;
  body: string;
  opened: boolean;
}

export interface Journal {
  entries: Entry[];
  granaryStarted: boolean;
  letter: Letter | null;
}

type JournalStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export const emptyJournal: Journal = { entries: [], granaryStarted: false, letter: null };

function returnedLetter(entries: Entry[]): Letter | null {
  const first = entries.find(entry => entry.caseId === merchant.id);
  if (!first || !entries.some(entry => entry.caseId === 'granary')) return null;
  const outcome = merchantOutcome(first.opinion);
  return {
    entryId: first.id, date: '六月初七', action: outcome.action,
    evidence: outcome.evidence, body: outcome.letter, opened: false,
  };
}

export function readJournal(storage: JournalStorage): Journal {
  const saved = storage.getItem(storageKey);
  if (!saved) return emptyJournal;
  const value = JSON.parse(saved);
  if (Array.isArray(value)) {
    const letter = returnedLetter(value);
    return { entries: value, granaryStarted: Boolean(letter), letter };
  }
  if (!value || !Array.isArray(value.entries) || typeof value.granaryStarted !== 'boolean') {
    throw new Error('案簿格式有误。');
  }
  return value;
}

function writeJournal(storage: JournalStorage, journal: Journal) {
  storage.setItem(storageKey, JSON.stringify(journal));
  return journal;
}

export function appendEntry(storage: JournalStorage, entry: Entry): Journal {
  const journal = readJournal(storage);
  if (journal.entries.some(item => item.id === entry.id || item.caseId === entry.caseId)) return journal;
  if (entry.caseId === 'granary' && !journal.granaryStarted) throw new Error('须接下第二案拜帖才能封存公仓案。');
  const entries = [...journal.entries, entry];
  const letter = journal.letter ?? returnedLetter(entries);
  return writeJournal(storage, { entries, granaryStarted: journal.granaryStarted || Boolean(letter), letter });
}

export function beginGranary(storage: JournalStorage): Journal {
  const journal = readJournal(storage);
  if (journal.granaryStarted || !journal.entries.some(entry => entry.caseId === merchant.id)) return journal;
  return writeJournal(storage, { ...journal, granaryStarted: true });
}

export function openLetter(storage: JournalStorage): Journal {
  const journal = readJournal(storage);
  if (!journal.letter || journal.letter.opened) return journal;
  return writeJournal(storage, { ...journal, letter: { ...journal.letter, opened: true } });
}

export function clearJournal(storage: JournalStorage): Journal {
  storage.removeItem(storageKey);
  return emptyJournal;
}
