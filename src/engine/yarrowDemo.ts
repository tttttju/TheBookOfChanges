import { splitStalks } from './divination';
import type { ChangeStep } from './divination';
import { teachingSplits } from '../teaching-record';

export type StalkRole =
  | 'taiji'
  | 'active'
  | 'leftGroup'
  | 'rightGroup'
  | 'hung'
  | 'leftRem'
  | 'rightRem'
  | 'removed';

export interface StalkPose {
  id: number;
  x: number;
  y: number;
  z: number;
  rotY: number;
  rotZ: number;
  role: StalkRole;
}

export type DemoStage =
  | 'prepare'
  | 'round1'
  | 'round2'
  | 'round3'
  | 'lineResult'
  | 'hexagram'
  | 'oracle';

export interface DemoCounts {
  taiji: number;
  active: number;
  left: number;
  right: number;
  hung: number;
  leftRem: number;
  rightRem: number;
  roundRemoved: number;
  removedTotal: number;
}

export interface HexagramVisualState {
  visible: boolean;
  revealCount: number;
  flipped: boolean;
  highlightMoving: boolean;
}

export interface DemoStep {
  id: string;
  stage: DemoStage;
  stageLabel: string;
  round: number | null;
  title: string;
  subtitle: string;
  principle: string;
  formula: string;
  counts: DemoCounts;
  stalks: StalkPose[];
  hexagram: HexagramVisualState;
  completedRounds: number;
}

export interface LineValueInfo {
  remaining: 24 | 28 | 32 | 36;
  value: 6 | 7 | 8 | 9;
  name: string;
  baseSymbol: string;
  changedSymbol: string;
  moving: boolean;
  probability: string;
}

export const LINE_VALUE_TABLE: readonly LineValueInfo[] = [
  { remaining: 24, value: 6, name: '老阴', baseSymbol: '阴 ⚋', changedSymbol: '阳 ⚊', moving: true, probability: '1/16' },
  { remaining: 28, value: 7, name: '少阳', baseSymbol: '阳 ⚊', changedSymbol: '阳 ⚊', moving: false, probability: '5/16' },
  { remaining: 32, value: 8, name: '少阴', baseSymbol: '阴 ⚋', changedSymbol: '阴 ⚋', moving: false, probability: '7/16' },
  { remaining: 36, value: 9, name: '老阳', baseSymbol: '阳 ⚊', changedSymbol: '阴 ⚋', moving: true, probability: '3/16' },
];

export interface OracleRule {
  movingCount: number;
  target: string;
  priority: string;
}

export const ORACLE_RULES: readonly OracleRule[] = [
  { movingCount: 0, target: '本卦卦辞', priority: '只读整卦判断。' },
  { movingCount: 1, target: '本卦动爻的爻辞', priority: '读这一条（示例姤之遁即属此类，取姤九二）。' },
  { movingCount: 2, target: '本卦两条动爻的爻辞', priority: '两条都读，以位置较高的一条为主。' },
  { movingCount: 3, target: '本卦（贞）与之卦（悔）的卦辞', priority: '依朱熹《易学启蒙》卦变图分前十（贞主）、后十（悔主）；入门可并读。' },
  { movingCount: 4, target: '之卦两条静爻位置的爻辞', priority: '两条都读，以位置较低的一条为主。' },
  { movingCount: 5, target: '之卦唯一静爻位置的爻辞', priority: '读这一条。' },
  { movingCount: 6, target: '通常读之卦卦辞', priority: '乾全动（六个9）查“用九”，坤全动（六个6）查“用六”。' },
];

export const MANUAL_EXAMPLE_SPLITS: readonly [number, number, number] = teachingSplits[0];

export const STAGE_LABELS: Record<DemoStage, string> = {
  prepare: '一、准备分堆',
  round1: '二、第一变',
  round2: '三、第二变',
  round3: '四、第三变',
  lineResult: '五、三变定爻',
  hexagram: '六、画卦变卦',
  oracle: '七、动爻取辞',
};

const ROUND_NAMES = ['一', '二', '三'] as const;

export function getLineValueInfo(value: 6 | 7 | 8 | 9): LineValueInfo {
  return LINE_VALUE_TABLE.find(item => item.value === value) ?? LINE_VALUE_TABLE[2];
}

/**
 * Generates a valid random 3-round split sequence for a single yao.
 * Keeps splits comfortably away from degenerate edges (at least 4 on each side when possible)
 * while strictly satisfying splitStalks invariants (left >= 1, right >= 2).
 */
export function generateRandomLineSplits(rng: () => number = Math.random): [number, number, number] {
  let total = 49;
  const splits: number[] = [];
  for (let round = 0; round < 3; round++) {
    const minLeft = Math.min(6, Math.max(1, Math.floor(total * 0.2)));
    const maxLeft = Math.max(minLeft, Math.min(total - 6, Math.floor(total * 0.8)));
    const left = minLeft + Math.floor(rng() * (maxLeft - minLeft + 1));
    const step = splitStalks(total, left);
    splits.push(left);
    total = step.remaining;
  }
  return splits as [number, number, number];
}

// Helper to lay out stalks neatly in a row with optional grouping of 4
function placeRow(
  ids: number[],
  role: StalkRole,
  centerX: number,
  z: number,
  spacing: number,
  groupSize = 0,
  groupGap = 0.22,
  y = 0.06,
  rotY = 0,
): StalkPose[] {
  const n = ids.length;
  if (n === 0) return [];
  const positions: number[] = [];
  let cursor = 0;
  for (let i = 0; i < n; i++) {
    if (i > 0) {
      cursor += spacing;
      if (groupSize > 0 && i % groupSize === 0) {
        cursor += groupGap;
      }
    }
    positions.push(cursor);
  }
  const width = positions[n - 1];
  const offset = centerX - width / 2;
  return ids.map((id, i) => ({
    id,
    x: offset + positions[i],
    y,
    z,
    rotY,
    rotZ: 0,
    role,
  }));
}

// Place removed stalks in the right-side "归奇区" tray, stacked by round
function placeRemovedTray(removedBatches: number[][]): StalkPose[] {
  const poses: StalkPose[] = [];
  removedBatches.forEach((batch, batchIndex) => {
    const zBase = -1.6 + batchIndex * 1.45;
    batch.forEach((id, i) => {
      const col = i % 5;
      const row = Math.floor(i / 5);
      poses.push({
        id,
        x: 4.55 + (col - 2) * 0.17,
        y: 0.09 + row * 0.09,
        z: zBase + (row - 0.5) * 0.18,
        rotY: 0.04 * ((i % 3) - 1),
        rotZ: 0,
        role: 'removed',
      });
    });
  });
  return poses;
}

// Place the single "太极" stalk horizontally on the top-center stand
function placeTaiji(id: number): StalkPose {
  return {
    id,
    x: -0.6,
    y: 0.16,
    z: -3.25,
    rotY: Math.PI / 2,
    rotZ: 0,
    role: 'taiji',
  };
}

// Assemble all 50 stalks in deterministic ID order (0..49)
function finalizeStalks(poses: StalkPose[]): StalkPose[] {
  const sorted = [...poses].sort((a, b) => a.id - b.id);
  if (sorted.length !== 50) {
    throw new Error(`Expected 50 stalks, got ${sorted.length}`);
  }
  return sorted;
}

export interface YarrowDemoPlan {
  splits: readonly [number, number, number];
  rounds: readonly ChangeStep[];
  lineValue: 6 | 7 | 8 | 9;
  lineInfo: LineValueInfo;
  steps: readonly DemoStep[];
}

export function buildYarrowDemo(splits: readonly [number, number, number] = MANUAL_EXAMPLE_SPLITS): YarrowDemoPlan {
  const rounds: ChangeStep[] = [];
  let total = 49;
  for (const left of splits) {
    const step = splitStalks(total, left);
    rounds.push(step);
    total = step.remaining;
  }
  const lineValue = (total / 4) as 6 | 7 | 8 | 9;
  const lineInfo = getLineValueInfo(lineValue);

  const steps: DemoStep[] = [];
  const allIds = Array.from({ length: 50 }, (_, i) => i);
  const taijiId = 0;
  let activeIds = allIds.slice(1); // 1..49
  const removedBatches: number[][] = [];

  const noHex: HexagramVisualState = {
    visible: false,
    revealCount: 0,
    flipped: false,
    highlightMoving: false,
  };

  // Step 0: Gather 50 stalks
  steps.push({
    id: 'prepare-50',
    stage: 'prepare',
    stageLabel: STAGE_LABELS.prepare,
    round: null,
    title: '大衍之数五十 · 准备蓍草',
    subtitle: '准备 50 根等长蓍草，桌面留三个位置：当前用草、本爻移走之草、全程单放的一根。',
    principle:
      '《系辞上传》载“大衍之数五十，其用四十有九”。演策前先在书案上备齐 50 根蓍草，并写下所问之事，以便事后核对解读。',
    formula: '总策数 N = 50（全数齐备，尚未分堆）',
    counts: {
      taiji: 0,
      active: 50,
      left: 0,
      right: 0,
      hung: 0,
      leftRem: 0,
      rightRem: 0,
      roundRemoved: 0,
      removedTotal: 0,
    },
    stalks: finalizeStalks(placeRow(allIds, 'active', -0.6, 0.2, 0.145)),
    hexagram: noHex,
    completedRounds: 0,
  });

  // Step 1: Set aside 1 stalk (太极)
  steps.push({
    id: 'prepare-49',
    stage: 'prepare',
    stageLabel: STAGE_LABELS.prepare,
    round: null,
    title: '其用四十有九 · 单放一根',
    subtitle: '从 50 根中取出 1 根置于上方太极位，全程不用；余下 49 根进入演策。',
    principle:
      '取出 1 根单放后余 49 根。一轮操作称作“一变”，三变得出一爻，重复六次共“十八变”成一卦。49 满足 49 ≡ 1 (mod 4)，正是第一变必移走 5 或 9 根的数学起点。',
    formula: '50 − 1（单放） = 49 根用于第一变',
    counts: {
      taiji: 1,
      active: 49,
      left: 0,
      right: 0,
      hung: 0,
      leftRem: 0,
      rightRem: 0,
      roundRemoved: 0,
      removedTotal: 0,
    },
    stalks: finalizeStalks([
      placeTaiji(taijiId),
      ...placeRow(activeIds, 'active', -0.6, 0.3, 0.148),
    ]),
    hexagram: noHex,
    completedRounds: 0,
  });

  // Rounds 1, 2, 3
  rounds.forEach((r, roundIdx) => {
    const stage = (['round1', 'round2', 'round3'] as const)[roundIdx];
    const roundLabel = `第${ROUND_NAMES[roundIdx]}变`;
    const leftIds = activeIds.slice(0, r.left);
    const rightIds = activeIds.slice(r.left);
    const hungId = rightIds[0];
    const rightAfterHangIds = rightIds.slice(1);

    const leftGroupCount = r.left - r.leftRemainder;
    const rightGroupCount = r.rightAfterHang - r.rightRemainder;

    const leftGroupedIds = leftIds.slice(0, leftGroupCount);
    const leftRemIds = leftIds.slice(leftGroupCount);
    const rightGroupedIds = rightAfterHangIds.slice(0, rightGroupCount);
    const rightRemIds = rightAfterHangIds.slice(rightGroupCount);

    const alreadyRemovedCount = removedBatches.reduce((sum, b) => sum + b.length, 0);
    const trayPoses = placeRemovedTray(removedBatches);

    // Substep A: 分二 (Split into Left & Right)
    steps.push({
      id: `${stage}-split`,
      stage,
      stageLabel: STAGE_LABELS[stage],
      round: roundIdx,
      title: `${roundLabel} · 分二`,
      subtitle: `将当前 ${r.total} 根随手分为左堆 ${r.left} 根、右堆 ${r.right} 根。`,
      principle:
        '“分而为二以象两”。手册要求两堆都留足草，使右堆取走 1 根后仍有草（即左堆 ≥ 1，右堆 ≥ 2）。分堆带入随机性，但后续模 4 运算会严格约束总移走根数。',
      formula: `${r.total} = 左 ${r.left} + 右 ${r.right}`,
      counts: {
        taiji: 1,
        active: r.total,
        left: r.left,
        right: r.right,
        hung: 0,
        leftRem: 0,
        rightRem: 0,
        roundRemoved: 0,
        removedTotal: alreadyRemovedCount,
      },
      stalks: finalizeStalks([
        placeTaiji(taijiId),
        ...trayPoses,
        ...placeRow(leftIds, 'leftGroup', -2.35, 0.35, 0.135),
        ...placeRow(rightIds, 'rightGroup', 1.15, 0.35, 0.135),
      ]),
      hexagram: noHex,
      completedRounds: roundIdx,
    });

    // Substep B: 挂一 (Hang 1 from Right)
    steps.push({
      id: `${stage}-hang`,
      stage,
      stageLabel: STAGE_LABELS[stage],
      round: roundIdx,
      title: `${roundLabel} · 挂一`,
      subtitle: `从右堆取 1 根单放（朱红标示），右堆变为 ${r.rightAfterHang} 根。`,
      principle:
        '“挂一以象三”。按照朱熹整理的大衍筮法，三轮都要从右堆取 1 根挂起。注意：取走这 1 根后，左右两堆合计为 ' +
        `${r.left + r.rightAfterHang} 根（${roundIdx === 0 ? '48 = 4×12，恰好是 4 的倍数' : `${r.total - 1} ≡ 3 (mod 4)`}）。`,
      formula: `右堆 ${r.right} − 1（挂一） = ${r.rightAfterHang}；左 ${r.left} + 右 ${r.rightAfterHang} = ${r.total - 1}`,
      counts: {
        taiji: 1,
        active: r.total,
        left: r.left,
        right: r.rightAfterHang,
        hung: 1,
        leftRem: 0,
        rightRem: 0,
        roundRemoved: 0,
        removedTotal: alreadyRemovedCount,
      },
      stalks: finalizeStalks([
        placeTaiji(taijiId),
        ...trayPoses,
        ...placeRow(leftIds, 'leftGroup', -2.35, 0.35, 0.135),
        { id: hungId, x: -0.6, y: 0.15, z: -1.35, rotY: Math.PI / 2, rotZ: 0, role: 'hung' },
        ...placeRow(rightAfterHangIds, 'rightGroup', 1.15, 0.35, 0.135),
      ]),
      hexagram: noHex,
      completedRounds: roundIdx,
    });

    // Substep C: 揲四 (Count by 4s, keeping 4 if divisible)
    steps.push({
      id: `${stage}-count4`,
      stage,
      stageLabel: STAGE_LABELS[stage],
      round: roundIdx,
      title: `${roundLabel} · 揲四`,
      subtitle: `左右两堆各以 4 根为一组清点，恰好整除时留最后 4 根作余数：左余 ${r.leftRemainder}，右余 ${r.rightRemainder}。`,
      principle:
        '“揲之以四以象四时”。算法采用改进取余 r = (n mod 4) || 4，使余数落在 1～4 而非 0～3。' +
        (roundIdx === 0
          ? `因左+右 = 48 为 4 的倍数，左余 + 右余必为 4 或 8，加上挂一的 1 根，第一变必移走 5 或 9 根！`
          : `因本轮左+右 = ${r.total - 1} ≡ 3 (mod 4)，左余 + 右余必为 3 或 7，加上挂一的 1 根，本轮必移走 4 或 8 根！`),
      formula: `左 ${r.left} = 4×${leftGroupCount / 4} + 余${r.leftRemainder}；右 ${r.rightAfterHang} = 4×${rightGroupCount / 4} + 余${r.rightRemainder}`,
      counts: {
        taiji: 1,
        active: r.total,
        left: r.left,
        right: r.rightAfterHang,
        hung: 1,
        leftRem: r.leftRemainder,
        rightRem: r.rightRemainder,
        roundRemoved: 0,
        removedTotal: alreadyRemovedCount,
      },
      stalks: finalizeStalks([
        placeTaiji(taijiId),
        ...trayPoses,
        ...placeRow(leftGroupedIds, 'leftGroup', -2.55, 0.4, 0.11, 4, 0.22),
        ...placeRow(leftRemIds, 'leftRem', -1.85, 2.2, 0.18, 0, 0, 0.1),
        { id: hungId, x: -0.6, y: 0.15, z: -1.35, rotY: Math.PI / 2, rotZ: 0, role: 'hung' },
        ...placeRow(rightGroupedIds, 'rightGroup', 1.35, 0.4, 0.11, 4, 0.22),
        ...placeRow(rightRemIds, 'rightRem', 0.65, 2.2, 0.18, 0, 0, 0.1),
      ]),
      hexagram: noHex,
      completedRounds: roundIdx,
    });

    // Substep D: 归奇 (Move hung + remainders to tray, regroup remaining)
    const batchRemoved = [hungId, ...leftRemIds, ...rightRemIds];
    removedBatches.push(batchRemoved);
    activeIds = [...leftGroupedIds, ...rightGroupedIds];
    const newRemovedTotal = alreadyRemovedCount + batchRemoved.length;

    steps.push({
      id: `${stage}-remove`,
      stage,
      stageLabel: STAGE_LABELS[stage],
      round: roundIdx,
      title: `${roundLabel} · 归奇合拢`,
      subtitle: `挂一（1）+ 左余（${r.leftRemainder}）+ 右余（${r.rightRemainder}）= 移走 ${r.removed} 根至右侧归奇区，桌面余 ${r.remaining} 根。`,
      principle:
        `“归奇于扐以象闰”。将移走的 ${r.removed} 根置入本爻归奇区暂存，把数好的四根组合拢为 ${r.remaining} 根。` +
        (roundIdx < 2
          ? `这 ${r.remaining} 根将直接进入第${ROUND_NAMES[roundIdx + 1]}变；算下一爻时才收回移走的草。`
          : `三变已毕！现在桌上剩余的 ${r.remaining} 根恰好是 4 的倍数，除以 4 即得本爻数值。`),
      formula: `移走 = 1 + ${r.leftRemainder} + ${r.rightRemainder} = ${r.removed}；剩余 = ${r.total} − ${r.removed} = ${r.remaining}`,
      counts: {
        taiji: 1,
        active: r.remaining,
        left: 0,
        right: 0,
        hung: 0,
        leftRem: 0,
        rightRem: 0,
        roundRemoved: r.removed,
        removedTotal: newRemovedTotal,
      },
      stalks: finalizeStalks([
        placeTaiji(taijiId),
        ...placeRemovedTray(removedBatches),
        ...placeRow(activeIds, 'active', -0.6, 0.35, 0.13, 4, 0.22),
      ]),
      hexagram: noHex,
      completedRounds: roundIdx + 1,
    });
  });

  // Stage 5: Three-round result (divide by 4 -> 6 / 7 / 8 / 9)
  const finalRemovedTotal = removedBatches.reduce((sum, b) => sum + b.length, 0);
  steps.push({
    id: 'line-result',
    stage: 'lineResult',
    stageLabel: STAGE_LABELS.lineResult,
    round: null,
    title: `三变定爻 · ${total} ÷ 4 = ${lineValue}（${lineInfo.name}）`,
    subtitle: `桌上剩余 ${total} 根按每 4 根一束排开，恰为 ${lineValue} 束，记作 ${lineValue}（${lineInfo.name}，本卦${lineInfo.baseSymbol}）。`,
    principle:
      '第一变移走 5 或 9，第二、三变各移走 4 或 8，因此三轮共移走 13、17、21 或 25 根，桌面剩余必为 36、32、28 或 24 根，除以 4 仅得 9（老阳）、8（少阴）、7（少阳）、6（老阴）。其中 6、9 为动爻，7、8 为静爻。',
    formula: `${total} ÷ 4 = ${lineValue}（${lineInfo.name}） · 理论概率 ${lineInfo.probability}`,
    counts: {
      taiji: 1,
      active: total,
      left: 0,
      right: 0,
      hung: 0,
      leftRem: 0,
      rightRem: 0,
      roundRemoved: 0,
      removedTotal: finalRemovedTotal,
    },
    stalks: finalizeStalks([
      placeTaiji(taijiId),
      ...placeRemovedTray(removedBatches),
      ...placeRow(activeIds, 'active', -0.6, 0.5, 0.11, 4, 0.34, 0.08),
    ]),
    hexagram: noHex,
    completedRounds: 3,
  });

  // Stage 6A: Build Base Hexagram (姤 8,9,7,7,7,7)
  const restingStalks = finalizeStalks([
    placeTaiji(taijiId),
    ...placeRow(allIds.slice(1), 'removed', -0.6, 2.75, 0.135, 0, 0, 0.05),
  ]);

  steps.push({
    id: 'hexagram-base',
    stage: 'hexagram',
    stageLabel: STAGE_LABELS.hexagram,
    round: null,
    title: '十八变成卦 · 自下而上绘本卦（姤）',
    subtitle: '每爻算毕收回移走之草凑齐 49 根，重复六次得 [8, 9, 7, 7, 7, 7]，自初至上垒出本卦「姤」。',
    principle:
      '手册示例：六爻自下而上依次为初 8（阴）、二 9（老阳·动）、三 7（阳）、四 7（阳）、五 7（阳）、上 7（阳）。下三爻 011 为巽（风），上三爻 111 为乾（天），查六十四卦表“乾行、巽列”得第 44 卦「姤」。',
    formula: '下卦 011（巽） + 上卦 111（乾） → 本卦：第 44 卦「姤」',
    counts: {
      taiji: 1,
      active: 49,
      left: 0,
      right: 0,
      hung: 0,
      leftRem: 0,
      rightRem: 0,
      roundRemoved: 0,
      removedTotal: 0,
    },
    stalks: restingStalks,
    hexagram: {
      visible: true,
      revealCount: 6,
      flipped: false,
      highlightMoving: true,
    },
    completedRounds: 3,
  });

  // Stage 6B: Flip Moving Lines (姤 -> 遁)
  steps.push({
    id: 'hexagram-changed',
    stage: 'hexagram',
    stageLabel: STAGE_LABELS.hexagram,
    round: null,
    title: '动爻翻转 · 本卦「姤」变为之卦「遁」',
    subtitle: '仅第二爻为老阳 9（朱红动爻），将其由阳翻阴，其余五爻不动，得之卦「遁」。',
    principle:
      '老阴（6）变阳、老阳（9）变阴，少阳（7）与少阴（8）不变。翻转九二后，下三爻由 011（巽）变为 001（艮，山），上卦仍为 111（乾，天）。查“乾行、艮列”得第 33 卦「遁」，合称“姤之遁”。',
    formula: '九二（9·老阳）翻转 → 阴爻；下卦 001（艮） + 上卦 111（乾） → 之卦：第 33 卦「遁」',
    counts: {
      taiji: 1,
      active: 49,
      left: 0,
      right: 0,
      hung: 0,
      leftRem: 0,
      rightRem: 0,
      roundRemoved: 0,
      removedTotal: 0,
    },
    stalks: restingStalks,
    hexagram: {
      visible: true,
      revealCount: 6,
      flipped: true,
      highlightMoving: true,
    },
    completedRounds: 3,
  });

  // Stage 7: Oracle selection by moving line count
  steps.push({
    id: 'oracle-select',
    stage: 'oracle',
    stageLabel: STAGE_LABELS.oracle,
    round: null,
    title: '按动爻数取辞 · 姤九二',
    subtitle: '全卦仅 1 个动爻，依朱熹《易学启蒙》取辞法，直取本卦动爻的爻辞——姤九二。',
    principle:
      '大衍筮法将“起卦计数”与“取辞解断”分离：0 动读本卦卦辞，1 动读本卦动爻辞，2 动读本卦两动爻辞（以上为主），3 动读本卦与之卦卦辞，4～5 动读之卦静爻辞，6 动读之卦卦辞（乾用九、坤用六）。示例取姤九二：“包有鱼，无咎，不利宾。”',
    formula: '动爻数 = 1（二爻为 9） → 取本卦「姤」九二爻辞：“包有鱼，无咎，不利宾。”',
    counts: {
      taiji: 1,
      active: 49,
      left: 0,
      right: 0,
      hung: 0,
      leftRem: 0,
      rightRem: 0,
      roundRemoved: 0,
      removedTotal: 0,
    },
    stalks: restingStalks,
    hexagram: {
      visible: true,
      revealCount: 6,
      flipped: false,
      highlightMoving: true,
    },
    completedRounds: 3,
  });

  return { splits, rounds, lineValue, lineInfo, steps };
}
