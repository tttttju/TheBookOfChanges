import { useState } from 'react';
import { merchant, merchantOutcome } from './cases/merchant';
import type { MerchantAction } from './cases/merchant';
import { Casting, Hexagram, Lookup } from './components/Divination';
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

export function App() {
  const [phase, setPhase] = useState<'intro' | 'cast' | 'lookup' | 'oracle'>('intro');

  const [journal, setJournal] = useState(loadJournal);
  const sealed = journal.entries.find(entry => entry.caseId === merchant.id);

  function seal(opinion: Opinion) {
    const reply = merchantOutcome(opinion.action.id as MerchantAction).reply;
    try {
      const entries = appendEntry(localStorage, sealEntry(merchant, opinion, reply));
      setJournal({ entries, error: '' });
    } catch {
      setJournal(previous => ({ ...previous, error: '盖印写入失败。请检查站点存储后重试。' }));
    }
  }

  return (
    <main className="desk">
      <header className="masthead">
        <div className="brand"><span className="seal-mark" aria-hidden="true">筮</span><h1>蓍草案簿</h1></div>
        <span>{merchant.date}</span>
      </header>
      <div className="desk-grid">
        <aside className="docket paper">
          <p className="eyebrow">拜帖 · {merchant.source}</p>
          <h2>{merchant.title}</h2>
          <p className="visitor">{merchant.visitor}</p>
          <p>{merchant.introduction}</p>
          <details className="fold" open>
            <summary>查阅卷内事实</summary>
            <ul>{merchant.facts.map(fact => <li key={fact.id}>{fact.text}</li>)}</ul>
          </details>
        </aside>
        <section className="folio paper" aria-label="书案">
          {journal.error && <p role="alert">{journal.error}</p>}
          {sealed && (
            <>
              <p className="eyebrow">{sealed.date} · 已盖印</p>
              <h2>船主案已归档</h2>
              <p>{sealed.reply}</p>
              <details className="fold"><summary>翻看盖印原话</summary><p className="transcript">{sealed.opinion.text}</p></details>
            </>
          )}
          {!sealed && phase === 'intro' && (
            <div className="opening">
              <p className="eyebrow">卷一 · 所问</p>
              <h2>{merchant.question}</h2>
              <p>沈砚在案前等你的进言。先按旧筮录复演，再把卦辞落到眼前这桩事上。</p>
              <button className="primary" onClick={() => setPhase('cast')}>接帖演策</button>
            </div>
          )}
          {!sealed && phase === 'cast' && <Casting onComplete={() => setPhase('lookup')} />}
          {!sealed && phase === 'lookup' && <Lookup onComplete={() => setPhase('oracle')} />}
          {!sealed && phase === 'oracle' && <OpinionForm file={merchant} onSubmit={seal} />}
        </section>
        <aside className="reference" aria-label="筮录">
          <span>筮 录</span>
          <Hexagram />
          <p>六爻自下而上</p>
        </aside>
      </div>
    </main>
  );
}
