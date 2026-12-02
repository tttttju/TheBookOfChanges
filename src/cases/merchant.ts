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

export function merchantOutcome(action: MerchantAction) {
  return outcomes[action];
}
