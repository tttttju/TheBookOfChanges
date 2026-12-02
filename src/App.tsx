import { useState } from 'react';
import { granary, pressureWords, resolveGranary } from './cases/granary';
import type { PressureChoice } from './cases/granary';
import { merchant, merchantOutcome } from './cases/merchant';
import type { CaseFile, MerchantAction } from './cases/merchant';
import { Casting, FullRecord, Hexagram, Lookup } from './components/Divination';
import { OpinionForm } from './components/OpinionForm';
import { appendEntry, readEntries, sealEntry } from './journal';
import type { Entry, Opinion } from './journal';

function loadJournal(): { entries: Entry[]; error: string } {
  try {
    return { entries: readEntries(localStorage), error: '' };
  } catch {
    return { entries: [], error: '案簿暂时无法读取，请检查浏览器的站点存储。' };
  }
}

function Docket({ file }: { file: CaseFile }) {
  return (
    <aside className="docket paper">
      <p className="eyebrow">拜帖 · {file.source}</p>
      <h2>{file.title}</h2>
      <p className="visitor">{file.visitor}</p>
      <p>{file.introduction}</p>
      <details className="fold" open>
        <summary>查阅卷内事实</summary>
        <ul>{file.facts.map(fact => <li key={fact.id}>{fact.text}</li>)}</ul>
      </details>
    </aside>
  );
}

function Sealed({ entry }: { entry: Entry }) {
  return (
    <>
      <p className="eyebrow">{entry.date} · 已盖印</p>
      <h2>{entry.title === merchant.title ? '船主案已归档' : '公仓案已归档'}</h2>
      <p>{entry.reply}</p>
      <details className="fold">
        <summary>翻看盖印原话</summary>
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

export function App() {
  const [phase, setPhase] = useState<'intro' | 'cast' | 'lookup' | 'oracle' | 'granary' >('intro');
  const [journal, setJournal] = useState(loadJournal);
  const [pressuredOpinion, setPressuredOpinion] = useState<Opinion | null>(null);
  const merchantEntry = journal.entries.find(entry => entry.caseId === merchant.id);
  const granaryEntry = journal.entries.find(entry => entry.caseId === granary.id);
  const file = phase === 'granary' || granaryEntry ? granary : merchant;

  function seal(entry: Entry) {
    try {
      const entries = appendEntry(localStorage, entry);
      setJournal({ entries, error: '' });
    } catch {
      setJournal(previous => ({ ...previous, error: '盖印写入失败。请检查站点存储后重试。' }));
    }
  }

  function sealMerchant(opinion: Opinion) {
    const { reply } = merchantOutcome(opinion.action.id as MerchantAction);
    seal(sealEntry(merchant, opinion, reply));
  }

  function submitGranary(opinion: Opinion, pressure?: PressureChoice) {
    if (opinion.action.id === 'shared' && !pressure) {
      setPressuredOpinion(opinion);
      return;
    }
    const result = resolveGranary(opinion, pressure);
    seal({
      ...sealEntry(granary, result.opinion, result.reply),
      originalOpinion: result.originalOpinion, pressure,
    });
  }

  return (
    <main className="desk">
      <header className="masthead">
        <div className="brand"><span className="seal-mark" aria-hidden="true">筮</span><h1>蓍草案簿</h1></div>
        <span>{file.date}</span>
      </header>
      <div className="desk-grid">
        <Docket key={file.id} file={file} />
        <section className="folio paper" aria-label="书案">
          {journal.error && <p role="alert">{journal.error}</p>}
          {granaryEntry ? <Sealed entry={granaryEntry} /> : file.id === granary.id ? (
            <>
              <p className="eyebrow">卷二 · 所问</p>
              <p className="case-question">{granary.question}</p>
              <FullRecord />
              {pressuredOpinion ? (
                <div className="pressure">
                  <h2>县吏求改</h2>
                  <p>{pressureWords}</p>
                  <p className="transcript">{pressuredOpinion.text}</p>
                  <div className="choices">
                    <button className="primary" onClick={() => submitGranary(pressuredOpinion, 'keep')}>坚持共锁，盖印</button>
                    <button onClick={() => submitGranary(pressuredOpinion, 'remove')}>删去条款，盖印</button>
                  </div>
                </div>
              ) : <OpinionForm file={granary} onSubmit={submitGranary} />}
            </>
          ) : merchantEntry ? (
            <>
              <Sealed entry={merchantEntry} />
              <button className="primary" onClick={() => setPhase('granary')}>接下一封拜帖</button>
            </>
          ) : (
            <>
              {phase === 'intro' && (
                <div className="opening">
                  <p className="eyebrow">卷一 · 所问</p>
                  <h2>{merchant.question}</h2>
                  <p>沈砚在案前等你的进言。先按旧筮录复演，再把卦辞落到眼前这桩事上。</p>
                  <button className="primary" onClick={() => setPhase('cast')}>接帖演策</button>
                </div>
              )}
              {phase === 'cast' && <Casting onComplete={() => setPhase('lookup')} />}
              {phase === 'lookup' && <Lookup onComplete={() => setPhase('oracle')} />}
              {phase === 'oracle' && <OpinionForm file={merchant} onSubmit={sealMerchant} />}
            </>
          )}
        </section>
        <aside className="reference" aria-label="筮录">
          <span>筮 录</span>
          {phase === 'lookup' || phase === 'oracle' || merchantEntry ? <Hexagram /> : <p>演策后绘六爻</p>}
          <p>六爻自下而上</p>
        </aside>
      </div>
    </main>
  );
}
