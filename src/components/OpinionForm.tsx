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

export function OpinionForm({ file, onSubmit }: { file: CaseFile; onSubmit: (opinion: Opinion) => void }) {
  const [draft, setDraft] = useState<Draft>({
    motif: '宾', subject: '', evidenceId: '', actionId: '', reason: '',
  });
  const opinion = composeOpinion(file, draft);
  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft(previous => ({ ...previous, [key]: value }));
  }

  return (
    <>
      <h2>立论进言</h2>
      <Oracle />
      <form className="opinion-form" onSubmit={event => {
        event.preventDefault();
        if (opinion) onSubmit(opinion);
      }}>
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
        <fieldset>
          <legend>引一条卷内事实</legend>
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
