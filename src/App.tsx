import { useState } from 'react';
import { merchant } from './cases/merchant';
import { Casting, Hexagram, Lookup, record } from './components/Divination';

export function App() {
  const [phase, setPhase] = useState<'intro' | 'cast' | 'lookup' | 'oracle'>('intro');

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
          {phase === 'oracle' && <><h2>{record.oracle.title}</h2><blockquote>{record.oracle.text}</blockquote><p>{record.oracle.gloss}</p></>}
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
