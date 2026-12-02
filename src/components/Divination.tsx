import { useState } from 'react';
import { castTeachingRecord, hexagramTable, splitStalks, trigrams } from '../engine/divination';
import type { ChangeStep } from '../engine/divination';
import { teachingSplits } from '../teaching-record';

export const record = castTeachingRecord(teachingSplits);
const names = ['初', '二', '三', '四', '五', '上'];

export function Hexagram({ changed = false }: { changed?: boolean }) {
  const hexagram = changed ? record.changed : record.base;
  return (
    <div className="hexagram" role="img" aria-label={`上卦${hexagram.upper}，下卦${hexagram.lower}，六爻从下往上`}>
      {[...record.lines].reverse().map(({ value }, index) => {
        const yang = changed ? value === 6 || value === 7 : value === 7 || value === 9;
        const moving = value === 6 || value === 9;
        return (
          <div className={`yao ${yang ? 'yang' : 'yin'} ${moving ? 'moving' : ''}`} key={index}>
            <span/><span/>
          </div>
        );
      })}
    </div>
  );
}

export function Steps({ steps }: { steps: readonly ChangeStep[] }) {
  return (
    <table className="record-table">
      <thead><tr><th scope="col">变</th><th scope="col">左／右</th><th scope="col">挂后右</th><th scope="col">左／右余</th><th scope="col">移走</th><th scope="col">剩余</th></tr></thead>
      <tbody>
        {steps.map((step, i) => (
          <tr key={i}><th scope="row">{i + 1}</th><td>{step.left}／{step.right}</td><td>{step.rightAfterHang}</td>
            <td>{step.leftRemainder}／{step.rightRemainder}</td><td>{step.removed}</td><td>{step.remaining}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

export function FullRecord() {
  return (
    <details className="fold">
      <summary>展开六爻的旧筮录</summary>
      {record.lines.map((line, index) => (
        <details className="fold" key={index}>
          <summary>{names[index]}爻 · {line.value} {record.movingPositions.includes(index + 1) && ' · 动'}</summary>
          <Steps steps={line.steps} />
        </details>
      ))}
    </details>
  );
}

export function Casting({ onComplete }: { onComplete: () => void }) {
  const [round, setRound] = useState(0);
  const [leftCount, setLeftCount] = useState('');
  const [phase, setPhase] = useState<'split' | 'hang' | 'count' | 'done'>('split');
  const [message, setMessage] = useState('');
  const steps = record.lines[0].steps;
  const current = steps[round];

  function split(event: React.FormEvent) {
    event.preventDefault();
    try {
      const step = splitStalks(current.total, Number(leftCount));
      if (step.left !== current.left) {
        setMessage(`这轮复摹旧录，左堆应为 ${current.left} 根。`);
        return;
      }
    } catch {
      setMessage('左堆至少一根，右堆至少两根。');
      return;
    }
    setMessage('');
    setPhase('hang');
  }

  function count() {
    setMessage(`左余 ${current.leftRemainder}、右余 ${current.rightRemainder}，连挂一共移 ${current.removed} 根，剩 ${current.remaining} 根。`);
    setPhase('done');
  }

  function advance() {
    if (round === 2) {
      onComplete();
      return;
    }
    setRound(round + 1);
    setPhase('split');
    setLeftCount('');
    setMessage('');
  }

  return (
    <>
      <div className="eyebrow">教学旧案 · 初爻第 {round + 1} 变</div>
      <h2>演策</h2>
      <p>五十根取出一根单放，余下四十九根起算。照旧筮录复演初爻三变。</p>
      <div className="stalk-display" aria-hidden="true">
        {Array.from({ length: phase === 'done' ? current.remaining : current.total - Number(phase === 'count') }, (_, index) => (
          <span key={index} className={phase !== 'split' && index >= current.left ? 'right-stalk' : ''} />
        ))}
      </div>
      {phase === 'split' && (
        <form onSubmit={split} className="split-form">
          <label>分二 · 将 {current.left} 根拨入左堆（共 {current.total} 根）
            <input aria-label="左堆根数" type="number" inputMode="numeric" value={leftCount} onChange={event => setLeftCount(event.target.value)} required />
          </label>
          <button className="primary">分二</button>
        </form>
      )}
      {phase === 'hang' && <><p>左 {current.left} 根，右 {current.right} 根。</p><button className="primary" onClick={() => setPhase('count')}>右堆挂一</button></>}
      {phase === 'count' && <><p>右堆余 {current.rightAfterHang} 根。两堆各以四根为一组，整除时留四。</p><button className="primary" onClick={count}>揲四归奇</button></>}
      <p role="status" className="feedback">{message}</p>
      {phase === 'done' && <>
        <Steps steps={steps.slice(0, round + 1)} />
        {round === 2 && <p>余三十二根，除四得八。初爻是少阴。</p>}
        <button className="primary" onClick={advance}>{round === 2 ? '画卦查名' : '收拢入下一变'}</button>
      </>}
    </>
  );
}

export function Lookup({ onComplete }: { onComplete: () => void }) {
  const [phase, setPhase] = useState<'base' | 'changed' | 'oracle'>('base');
  const [message, setMessage] = useState('');
  const hexagram = phase === 'base' ? record.base : record.changed;

  function choose(id: number) {
    if (id !== hexagram.id) {
      setMessage(`再看上卦 ${hexagram.upper} 所在的行、下卦 ${hexagram.lower} 所在的列。`);
      return;
    }
    setPhase(phase === 'base' ? 'changed' : 'oracle');
    setMessage(phase === 'base' ? '得本卦姤。将第二爻翻转，再查之卦。' : '得之卦遁。全卦仅九二动。');
  }

  return (
    <>
      <h2>查卦取辞</h2>
      <FullRecord />
      <div className="lookup-diagram">
        <Hexagram changed={phase !== 'base'} />
        <p>{phase === 'base' ? '查本卦' : '九二翻转后的之卦'}<br/>上{hexagram.upper} · 下{hexagram.lower}</p>
      </div>
      {phase !== 'oracle' ? (
        <div className="table-scroll">
          <table className="hex-table">
            <caption>从上卦所在行与下卦所在列的交点查卦名</caption>
            <thead><tr><th scope="col">上／下</th>{trigrams.map(name => <th scope="col" key={name}>{name}</th>)}</tr></thead>
            <tbody>
              {hexagramTable.map((row, index) => (
                <tr key={trigrams[index]}><th scope="row">{trigrams[index]}</th>{row.map(({ id, name }) => (
                  <td key={id}><button type="button" onClick={() => choose(id)}>{name}</button></td>
                ))}</tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="choices">
          <p>一爻动，应取本卦动爻的爻辞。</p>
          <button onClick={() => setMessage('再看朱砂所标的第二爻。')}>姤初六</button>
          <button onClick={onComplete}>姤九二</button>
          <button onClick={() => setMessage('这一条属于之卦，请回到本卦。')}>遁六二</button>
        </div>
      )}
      <p className="feedback" role="status">{message}</p>
    </>
  );
}
