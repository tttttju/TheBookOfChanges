import { useState } from 'react';
import type { CaseFile } from '../cases/merchant';
import { composeOpinion } from '../journal';
import type { Draft, Opinion } from '../journal';
import { record } from './Divination';

export function Oracle() {
  return (
    <div className="oracle">
      <p className="eyebrow">{record.oracle.title} · 姤之遁</p>
      <blockquote>{record.oracle.text}</blockquote>
      <details className="fold">
        <summary>查阅字义</summary>
        <p>{record.oracle.gloss}</p>
      </details>
    </div>
  );
}

export function OpinionForm({ file, onSubmit, guided = false }: { guided?: boolean; file: CaseFile; onSubmit: (opinion: Opinion) => void }) {
  const [draft, setDraft] = useState<Draft>({
    motif: '宾', subject: guided ? file.subjects[0] : '', evidenceId: '', actionId: '', reason: '',
  });
  const opinion = composeOpinion(file, draft);
  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft(previous => ({ ...previous, [key]: value }));
  }

  return (
    <>
      <h2>{guided ? '你会怎样劝沈砚？' : '立论进言'}</h2>
      <Oracle />
      <form className="opinion-form" onSubmit={event => {
        event.preventDefault();
        if (opinion) onSubmit(opinion);
      }}>
        {guided && <p>旧筮录里有个“宾”字，意思是来客。先把船主当作这位来客想一想：哪条事实最影响你的决定？</p>}
        <details className="fold" open={guided ? undefined : true}>
          <summary>{guided ? '换一种解释' : '解释经文'}</summary>
        <div className="subject-fields">
          <label>所取意象
            <select value={draft.motif} onChange={event => update('motif', event.target.value as Draft['motif'])}>
              <option>包</option><option>鱼</option><option>宾</option>
            </select>
          </label>
          <label>指的是
            <select required value={draft.subject} onChange={event => update('subject', event.target.value)}>
              <option value="">选择案中人或事</option>
              {file.subjects.map(subject => <option key={subject}>{subject}</option>)}
            </select>
          </label>
        </div>
        </details>
        <fieldset>
          <legend>选一条你看重的事实</legend>
          {file.facts.map(fact => (
            <label className="option" key={fact.id}>
              <input type="radio" name="evidence" value={fact.id} required checked={draft.evidenceId === fact.id} onChange={() => update('evidenceId', fact.id)} />
              <span>{fact.text}</span>
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>给来客的建议</legend>
          {file.actions.map(action => (
            <label className="option" key={action.id}>
              <input type="radio" name="action" value={action.id} required checked={draft.actionId === action.id} onChange={() => update('actionId', action.id)} />
              <span>{action.label}<small>{action.tradeoff}</small></span>
            </label>
          ))}
        </fieldset>
        <label>补充理由（选填）
          <textarea rows={2} maxLength={400} value={draft.reason} onChange={event => update('reason', event.target.value)} />
        </label>
        {opinion && <div className="opinion-preview"><h3>断语预览</h3><p className="transcript">{opinion.text}</p></div>}
        <button className="primary">定稿盖印</button>
      </form>
    </>
  );
}
