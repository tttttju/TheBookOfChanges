export interface CaseAction {
  id: string;
  label: string;
  wording: string;
  tradeoff: string;
}

export interface CaseFile {
  id: string;
  title: string;
  visitor: string;
  date: string;
  source: string;
  question: string;
  introduction: string;
  facts: readonly { id: string; text: string }[];
  subjects: readonly string[];
  actions: readonly CaseAction[];
}

export const merchant = {
  id: 'merchant',
  title: '船主入伙',
  visitor: '布商 · 沈砚',
  date: '六月初三',
  source: '教学旧案',
  question: '新来的船主，能入伙吗？',
  introduction: '沈砚掀开拜帖，露出一截写满运期的账纸。三日后要在下游交布。隔壁船主愿出船，开出的条件是做合伙人。',
  facts: [
    { id: 'ship', text: '船主有唯一能按期交货的船。' },
    { id: 'old-contract', text: '旧约只准合伙人查底价。' },
    { id: 'books', text: '入股者可以查账。' },
  ],
  subjects: ['新来的船主', '旧合伙人', '这批待运的布'],
  actions: [
    { id: 'refuse', label: '拒绝入股', wording: '请守旧约，拒绝船主入股，另寻运路。', tradeoff: '保住底价，另找船可能误期。' },
    { id: 'admit', label: '准其入股', wording: '请准船主入股，按原约给他查账权，即日装船。', tradeoff: '能及时发货，船主从此可以查底价。' },
    { id: 'freight', label: '只请承运', wording: '请船主承运，按趟付酬，账册仍由旧伙保管。', tradeoff: '可以兼顾运期和账册，须说服船主接受运费。' },
  ],
} as const satisfies CaseFile;

export type MerchantAction = (typeof merchant.actions)[number]['id'];

export interface OpinionSummary {
  motif: '包' | '鱼' | '宾';
  subject: string;
  evidence: { id: string; text: string };
  action: CaseAction;
}

const outcomes = {
  refuse: {
    reply: '沈砚收回拜帖。“我去上游再找一条船。若晚一天，罚银我来担。”',
    action: '拒绝入股，另雇上游的船。',
    evidence: '交割单上记着迟一日，扣运契银两；旧伙仍收着账册。',
    letter: '先生，我守了旧约，避开了入股。上游的船来得迟，下游照约扣了银。交割单附上，烦请与旧帖同收。',
  },
  admit: {
    reply: '沈砚当场去请船主签约。“今天装船。我也会把他能查的账写在约上。”',
    action: '签了入伙约，依约让船主查账。',
    evidence: '交割单按期签收，账房另送来一张船主签名的阅账单。',
    letter: '先生，布已按期交了。船主这两日来账房查进货底价，说是想算算下一趟的钱。账房留了他的签押，随信附来。',
  },
  freight: {
    reply: '沈砚把运契折好。“我先预付半趟钱，请他当天开船。旧柜仍由我们自己管。”',
    action: '预付半趟运钱，另签承运契，账册留在旧伙手中。',
    evidence: '交割单按期签收。经手人附条，说船主后来托他问过底价。',
    letter: '先生，船主收了运钱，照约把布送到。昨日他又托经手人问底价，我让账房把账收着。随信附承运契和那张问价的条子。',
  },
};

function merchantReplyNote(opinion: OpinionSummary): string {
  const { motif, subject, evidence, action } = opinion;
  const reading = `你以“${subject}”解“${motif}”，`;
  if (action.id === 'refuse' && evidence.id === 'ship') {
    return `${reading}明明点出只有他有按期的船，却仍劝我守约，看来是宁担误期之责，也不肯松动旧账。`;
  }
  if (action.id === 'admit' && evidence.id !== 'ship') {
    return `${reading}既知旧约与查账利害，仍劝我准他入伙，看来你是把这趟交割放在最前。`;
  }
  if (action.id === 'freight') {
    return evidence.id === 'ship'
      ? `${reading}既顾着他能按期交货，又把账册留在旧伙手里，这折中我试试去谈。`
      : `${reading}盯着旧约和账册却不绝运路，只请承运，这法子我去与他说。`;
  }
  return `${reading}又抓住了“${evidence.text.replace(/。$/, '')}”这一条，我照此去办。`;
}

function merchantLetterNote(opinion: OpinionSummary): string {
  const { motif, subject, evidence, action } = opinion;
  if (action.id === 'freight' && motif === '宾' && subject === '新来的船主') {
    return '当初先生以新来的船主解“宾”，如今他果真来探底价，这一层算是对上了。';
  }
  if (action.id === 'admit' && evidence.id !== 'ship') {
    return `当初先生既引过“${evidence.text.replace(/。$/, '')}”，如今他来阅账，倒也在意料之中。`;
  }
  if (action.id === 'refuse' && evidence.id === 'ship') {
    return '当初先生明知唯他有快船仍劝守约，这笔罚银，便算买个账册安稳。';
  }
  return `当初先生以“${subject}”释“${motif}”，并重“${evidence.text.replace(/。$/, '')}”，眼下凭据在此，请与原话对读。`;
}

export function merchantOutcome(input: MerchantAction | OpinionSummary) {
  if (typeof input === 'string') return outcomes[input];
  const base = outcomes[input.action.id as MerchantAction];
  return {
    ...base,
    reply: `${base.reply}“${merchantReplyNote(input)}”`,
    letter: `${base.letter}${merchantLetterNote(input)}`,
  };
}
