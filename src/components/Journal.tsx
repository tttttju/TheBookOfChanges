import type { Entry, Journal, Letter } from '../journal';
import { pressureWords } from '../cases/granary';

export function EntryText({ entry }: { entry: Entry }) {
  return (
    <>
      <details className="fold">
        <summary>翻看盖印原话</summary>
        <p>{entry.oracle}</p>
        <p className="transcript">{entry.opinion.text}</p>
      </details>
      {entry.originalOpinion && (
        <details className="fold">
          <summary>翻看施压前的原稿</summary>
          <p>{pressureWords}</p>
          <p className="transcript">{entry.originalOpinion.text}</p>
          <p>落印时{entry.pressure === 'keep' ? '坚持共锁' : '删去了共锁条款'}。</p>
        </details>
      )}
    </>
  );
}

export function LetterText({ letter }: { letter: Letter }) {
  return (
    <article className="letter" aria-label="沈砚的回信">
      <p className="eyebrow">{letter.date} · 沈砚来信</p>
      <p>{letter.body}</p>
      <dl>
        <dt>商人照办了什么</dt><dd>{letter.action}</dd>
        <dt>随信送来的凭据</dt><dd>{letter.evidence}</dd>
      </dl>
    </article>
  );
}

export function CaseJournal({ journal, onClose, onOpenLetter }: {
  journal: Journal; onClose: () => void; onOpenLetter: () => void;
}) {
  return (
    <>
      <h2>案簿</h2>
      {journal.entries.map(entry => (
        <article className="journal-entry" key={entry.id}>
          <p className="eyebrow">{entry.date} · 已盖印</p>
          <h3>{entry.title}</h3>
          <p>{entry.question}</p>
          <EntryText entry={entry} />
          {journal.letter?.entryId === entry.id && (journal.letter.opened ? (
            <details className="fold" open><summary>重读沈砚来信</summary><LetterText letter={journal.letter} /></details>
          ) : <button onClick={onOpenLetter}>拆阅沈砚来信</button>)}
        </article>
      ))}
      <button onClick={onClose}>返回书案</button>
    </>
  );
}
