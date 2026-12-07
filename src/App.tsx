import { lazy, Suspense, useState } from 'react';
import { granary, pressureWords, resolveGranary } from './cases/granary';
import type { PressureChoice } from './cases/granary';
import { merchant, merchantOutcome } from './cases/merchant';
import type { CaseFile } from './cases/merchant';
import { Casting, FullRecord, Hexagram, Lookup } from './components/Divination';

const AlgorithmDemo3D = lazy(() =>
  import('./components/AlgorithmDemo3D').then(m => ({ default: m.AlgorithmDemo3D })),
);
import { OpinionForm } from './components/OpinionForm';
import { CaseJournal, EntryText, LetterText } from './components/Journal';
import { appendEntry, beginGranary, clearJournal, emptyJournal, openLetter, readJournal, sealEntry } from './journal';
import type { Entry, Journal, Opinion } from './journal';

function loadJournal(): { data: Journal; error: string } {
  try {
    return { data: readJournal(localStorage), error: '' };
  } catch {
    return { data: emptyJournal, error: '案簿暂时无法读取，请检查浏览器的站点存储。' };
  }
}

function Docket({ file }: { file: CaseFile }) {
  return (
    <aside className="docket paper">
      <p className="eyebrow">拜帖 · {file.source}</p>
      <h2>{file.title}</h2>
      <p className="visitor">{file.visitor}</p>
      <p>{file.introduction}</p>
      <details className="fold">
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
      <h2>{entry.caseId === merchant.id ? '船主案已归档' : '公仓案已归档'}</h2>
      <p>{entry.reply}</p>
      <EntryText entry={entry} />
    </>
  );
}

export function App() {
  const [phase, setPhase] = useState<'intro' | 'cast' | 'lookup' | 'oracle' | 'guided'>('intro');
  const [{ data: journal, error }, setJournal] = useState(loadJournal);
  const [journalVisible, setJournalVisible] = useState(false);
  const [demo3dVisible, setDemo3dVisible] = useState(false);
  const [pressuredOpinion, setPressuredOpinion] = useState<Opinion | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const merchantEntry = journal.entries.find(entry => entry.caseId === merchant.id);
  const granaryEntry = journal.entries.find(entry => entry.caseId === granary.id);
  const file = journal.granaryStarted ? granary : merchant;

  function updateJournal(write: () => Journal) {
    try {
      setJournal({ data: write(), error: '' });
    } catch {
      setJournal(previous => ({ ...previous, error: '案簿写入失败。请检查站点存储后重试。' }));
    }
  }

  function seal(entry: Entry) {
    updateJournal(() => appendEntry(localStorage, entry));
  }

  function readLetter() {
    updateJournal(() => openLetter(localStorage));
  }

  function resetJournal() {
    updateJournal(() => clearJournal(localStorage));
    setPhase('intro');
    setJournalVisible(false);
    setDemo3dVisible(false);
    setPressuredOpinion(null);
    setConfirmReset(false);
  }

  function sealMerchant(opinion: Opinion) {
    const { reply } = merchantOutcome(opinion);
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
        <div className="masthead-actions">
          <span>{journal.letter?.date ?? file.date}</span>
          <button
            aria-pressed={demo3dVisible}
            onClick={() => {
              const next = !demo3dVisible;
              setDemo3dVisible(next);
              if (next) setJournalVisible(false);
            }}
          >
            3D 演策演示
          </button>
          {merchantEntry && (
            <button
              aria-pressed={journalVisible}
              onClick={() => {
                const next = !journalVisible;
                setJournalVisible(next);
                if (next) setDemo3dVisible(false);
              }}
            >
              案簿
            </button>
          )}
          {(merchantEntry || error) && (confirmReset ? (
            <>
              <button className="primary" onClick={resetJournal}>确认清空</button>
              <button onClick={() => setConfirmReset(false)}>取消</button>
            </>
          ) : (
            <button onClick={() => setConfirmReset(true)}>重开</button>
          ))}
        </div>
      </header>
      {demo3dVisible ? (
        <Suspense fallback={<section className="demo3d-shell paper"><p>正在加载 3D 演策台…</p></section>}>
          <AlgorithmDemo3D onClose={() => setDemo3dVisible(false)} />
        </Suspense>
      ) : (
      <div className="desk-grid">
        <Docket key={file.id} file={file} />
        <section className="folio paper" aria-label="书案">
          {error && <p role="alert">{error}</p>}
          {journalVisible ? (
            <CaseJournal journal={journal} onClose={() => setJournalVisible(false)} onOpenLetter={readLetter} />
          ) : granaryEntry ? (
            <>
              <Sealed entry={granaryEntry} />
              {journal.letter && (
                <div className="arrived-letter">
                  {journal.letter.opened ? (
                    <>
                      <LetterText letter={journal.letter} />
                      <button onClick={() => setJournalVisible(true)}>打开案簿</button>
                    </>
                  ) : (
                    <>
                      <p>驿使捎来一封沈砚的回信。</p>
                      <button className="primary" onClick={readLetter}>拆阅沈砚来信</button>
                    </>
                  )}
                </div>
              )}
            </>
          ) : file.id === granary.id ? (
            <>
              <p className="eyebrow">卷二 · 所问</p>
              <p className="case-question">{granary.question}</p>
              <FullRecord />
              {pressuredOpinion ? (
                <div className="pressure">
                  <h2>县吏求改</h2>
                  <p>{pressureWords}</p>
                  <p className="transcript">{pressuredOpinion.text}</p>
                  <p className="feedback">若删去条款，建议将改为：{granary.actions[0].wording}</p>
                  <div className="choices">
                    <button className="primary" onClick={() => submitGranary(pressuredOpinion, 'keep')}>坚持共锁，盖印</button>
                    <button onClick={() => submitGranary(pressuredOpinion, 'remove')}>删去条款，盖印</button>
                  </div>
                </div>
              ) : <OpinionForm key={file.id} file={granary} onSubmit={submitGranary} />}
            </>
          ) : merchantEntry ? (
            <>
              <Sealed entry={merchantEntry} />
              <button className="primary" onClick={() => updateJournal(() => beginGranary(localStorage))}>接下一封拜帖</button>
            </>
          ) : (
            <>
              {phase === 'intro' && (
                <div className="opening">
                  <p className="eyebrow">卷一 · 所问</p>
                  <h2>{merchant.question}</h2>
                  <p>货要按时送到，账本也得有人看住。读读沈砚的拜帖，帮他拿个主意。</p>
                  <div className="choices">
                    <button className="primary" onClick={() => setPhase('guided')}>用旧筮录，帮他拿主意</button>
                    <button onClick={() => setPhase('cast')}>亲手分草查卦</button>
                    <button onClick={() => setDemo3dVisible(true)}>观看 3D 演策动画</button>
                  </div>
                </div>
              )}
              {phase === 'cast' && <Casting onComplete={() => setPhase('lookup')} />}
              {phase === 'lookup' && <Lookup onComplete={() => setPhase('oracle')} />}
              {(phase === 'cast' || phase === 'lookup') && (
                <p className="skip-row"><button type="button" onClick={() => setPhase('guided')}>改用旧筮录，直接进言</button></p>
              )}
              {(phase === 'guided' || phase === 'oracle') && <OpinionForm key={file.id} guided={phase === 'guided'} file={merchant} onSubmit={sealMerchant} />}
            </>
          )}
        </section>
        <aside className="reference" aria-label="筮录">
          <span>筮 录</span>
          {phase === 'lookup' || phase === 'oracle' || phase === 'guided' || merchantEntry ? <Hexagram /> : <p>演策后绘六爻</p>}
          <p>六爻自下而上</p>
        </aside>
      </div>
      )}
    </main>
  );
}
