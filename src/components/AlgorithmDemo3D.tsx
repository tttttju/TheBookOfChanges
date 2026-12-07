import { useEffect, useMemo, useState } from 'react';
import {
  buildYarrowDemo,
  generateRandomLineSplits,
  LINE_VALUE_TABLE,
  MANUAL_EXAMPLE_SPLITS,
  ORACLE_RULES,
  STAGE_LABELS,
} from '../engine/yarrowDemo';
import type { DemoStage } from '../engine/yarrowDemo';
import { YarrowScene3D } from './YarrowScene3D';
import type { CameraPreset } from './YarrowScene3D';

interface AlgorithmDemo3DProps {
  onClose?: () => void;
}

const STAGE_ORDER: readonly DemoStage[] = [
  'prepare',
  'round1',
  'round2',
  'round3',
  'lineResult',
  'hexagram',
  'oracle',
];

const SPEEDS = [
  { label: '0.75×', ms: 3800 },
  { label: '1×', ms: 2600 },
  { label: '1.5×', ms: 1700 },
] as const;

export function AlgorithmDemo3D({ onClose }: AlgorithmDemo3DProps) {
  const [splits, setSplits] = useState<readonly [number, number, number]>(MANUAL_EXAMPLE_SPLITS);
  const [isRandomMode, setIsRandomMode] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedIndex, setSpeedIndex] = useState(1);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [presetVersion, setPresetVersion] = useState(0);
  const [refTab, setRefTab] = useState<'rounds' | 'values' | 'oracle'>('rounds');

  const plan = useMemo(() => buildYarrowDemo(splits), [splits]);
  const currentStep = plan.steps[stepIndex] ?? plan.steps[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === plan.steps.length - 1;

  // Auto-play timer
  useEffect(() => {
    if (!playing) return;
    if (isLast) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex(prev => Math.min(plan.steps.length - 1, prev + 1));
    }, SPEEDS[speedIndex].ms);
    return () => window.clearTimeout(timer);
  }, [playing, stepIndex, isLast, speedIndex, plan.steps.length]);

  // Gently switch camera angle & reference tab when transitioning into major stages
  useEffect(() => {
    if (currentStep.stage === 'hexagram' || currentStep.stage === 'oracle') {
      setCameraPreset('hexagram');
      setPresetVersion(v => v + 1);
      if (currentStep.stage === 'oracle') {
        setRefTab('oracle');
      }
    } else if (currentStep.stage === 'lineResult') {
      setRefTab('values');
    } else if (currentStep.stage === 'prepare' && stepIndex === 0) {
      setCameraPreset('overview');
      setPresetVersion(v => v + 1);
      setRefTab('rounds');
    }
  }, [currentStep.stage, stepIndex]);

  function selectCamera(preset: CameraPreset) {
    setCameraPreset(preset);
    setPresetVersion(v => v + 1);
  }

  function jumpToStage(stage: DemoStage) {
    const idx = plan.steps.findIndex(s => s.stage === stage);
    if (idx >= 0) {
      setPlaying(false);
      setStepIndex(idx);
      if (stage === 'hexagram' || stage === 'oracle') {
        selectCamera('hexagram');
      } else {
        selectCamera('overview');
      }
    }
  }

  function useManualExample() {
    setPlaying(false);
    setIsRandomMode(false);
    setSplits(MANUAL_EXAMPLE_SPLITS);
    setStepIndex(0);
    selectCamera('overview');
    setRefTab('rounds');
  }

  function runRandomLine() {
    setPlaying(false);
    setIsRandomMode(true);
    setSplits(generateRandomLineSplits());
    setStepIndex(2); // Jump directly to round 1 split so user sees the new random division immediately
    selectCamera('overview');
    setRefTab('rounds');
  }

  function togglePlay() {
    if (isLast) {
      setStepIndex(0);
      setPlaying(true);
    } else {
      setPlaying(p => !p);
    }
  }

  return (
    <section className="demo3d-shell paper" aria-label="大衍筮法 3D 算法演示">
      <div className="demo3d-header">
        <div>
          <p className="eyebrow">大衍筮法 · 朱熹《易学启蒙》算法原理</p>
          <h2>3D 蓍草演策演示</h2>
        </div>
        <div className="demo3d-mode-actions">
          <button
            type="button"
            className={!isRandomMode ? 'primary' : ''}
            onClick={useManualExample}
          >
            手册示例（初爻 8 · 姤之遁）
          </button>
          <button
            type="button"
            className={isRandomMode ? 'primary' : ''}
            onClick={runRandomLine}
          >
            随机分草演一爻
          </button>
          {onClose && (
            <button type="button" onClick={onClose}>
              返回书案
            </button>
          )}
        </div>
      </div>

      <nav className="demo3d-stages" aria-label="演策阶段导航">
        {STAGE_ORDER.map(stage => (
          <button
            key={stage}
            type="button"
            aria-current={currentStep.stage === stage ? 'step' : undefined}
            className={currentStep.stage === stage ? 'active-stage' : ''}
            onClick={() => jumpToStage(stage)}
          >
            {STAGE_LABELS[stage]}
          </button>
        ))}
      </nav>

      <div className="demo3d-workspace">
        <div className="demo3d-viewport-col">
          <div className="demo3d-viewport">
            <YarrowScene3D
              step={currentStep}
              cameraPreset={cameraPreset}
              presetVersion={presetVersion}
            />
            <div className="demo3d-camera-bar">
              <button
                type="button"
                className={cameraPreset === 'overview' ? 'active' : ''}
                onClick={() => selectCamera('overview')}
              >
                全景斜视
              </button>
              <button
                type="button"
                className={cameraPreset === 'topdown' ? 'active' : ''}
                onClick={() => selectCamera('topdown')}
              >
                俯视数草
              </button>
              <button
                type="button"
                className={cameraPreset === 'hexagram' ? 'active' : ''}
                onClick={() => selectCamera('hexagram')}
              >
                六爻特写
              </button>
            </div>
            <div className="demo3d-hint" aria-hidden="true">
              拖拽旋转视角 · 滚轮缩放
            </div>
          </div>

          <div className="demo3d-legend" aria-label="蓍草颜色图例">
            <span><i className="swatch swatch-taiji" />太极单放</span>
            <span><i className="swatch swatch-left" />左堆 / 当前用草</span>
            <span><i className="swatch swatch-right" />右堆</span>
            <span><i className="swatch swatch-hung" />挂一</span>
            <span><i className="swatch swatch-rem" />揲四余数</span>
            <span><i className="swatch swatch-removed" />归奇已移走</span>
          </div>

          <div className="demo3d-controls">
            <div className="demo3d-playback">
              <button
                type="button"
                disabled={isFirst}
                onClick={() => { setPlaying(false); setStepIndex(i => Math.max(0, i - 1)); }}
              >
                上一步
              </button>
              <button type="button" className="primary" onClick={togglePlay}>
                {playing ? '暂停演示' : isLast ? '从头重播' : '自动演示'}
              </button>
              <button
                type="button"
                disabled={isLast}
                onClick={() => { setPlaying(false); setStepIndex(i => Math.min(plan.steps.length - 1, i + 1)); }}
              >
                下一步
              </button>
            </div>
            <div className="demo3d-meta">
              <span className="demo3d-progress">第 {stepIndex + 1} / {plan.steps.length} 步</span>
              <div className="demo3d-speed" role="group" aria-label="演示速度">
                {SPEEDS.map((sp, i) => (
                  <button
                    key={sp.label}
                    type="button"
                    aria-pressed={speedIndex === i}
                    className={speedIndex === i ? 'active' : ''}
                    onClick={() => setSpeedIndex(i)}
                  >
                    {sp.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="demo3d-telemetry" aria-label="当前策数统计">
            <div><span>太极单放</span><strong>{currentStep.counts.taiji}</strong></div>
            <div><span>当前用草</span><strong>{currentStep.counts.active}</strong></div>
            <div><span>左堆</span><strong>{currentStep.counts.left || '—'}</strong></div>
            <div><span>右堆</span><strong>{currentStep.counts.right || '—'}</strong></div>
            <div><span>挂一</span><strong>{currentStep.counts.hung || '—'}</strong></div>
            <div>
              <span>左余／右余</span>
              <strong>
                {currentStep.counts.leftRem ? `${currentStep.counts.leftRem}／${currentStep.counts.rightRem}` : '—'}
              </strong>
            </div>
            <div><span>归奇累计</span><strong>{currentStep.counts.removedTotal}</strong></div>
          </div>
        </div>

        <aside className="demo3d-info-col" aria-label="算法原理说明">
          <div className="demo3d-card">
            <p className="eyebrow">{currentStep.stageLabel}</p>
            <h3>{currentStep.title}</h3>
            <p className="demo3d-subtitle">{currentStep.subtitle}</p>
            <div className="demo3d-formula" role="region" aria-label="数学公式">
              <span>算式验证</span>
              <code>{currentStep.formula}</code>
            </div>
            <p className="demo3d-principle">{currentStep.principle}</p>
          </div>

          <div className="demo3d-reference">
            <div className="demo3d-tabs" role="tablist" aria-label="手册对照表">
              <button
                type="button"
                role="tab"
                aria-selected={refTab === 'rounds'}
                className={refTab === 'rounds' ? 'active' : ''}
                onClick={() => setRefTab('rounds')}
              >
                本爻三变表
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={refTab === 'values'}
                className={refTab === 'values' ? 'active' : ''}
                onClick={() => setRefTab('values')}
              >
                6/7/8/9 定爻
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={refTab === 'oracle'}
                className={refTab === 'oracle' ? 'active' : ''}
                onClick={() => setRefTab('oracle')}
              >
                动爻取辞表
              </button>
            </div>

            {refTab === 'rounds' && (
              <div className="demo3d-tab-panel">
                <p className="demo3d-note">
                  {isRandomMode
                    ? `当前随机分堆左数：[${plan.splits.join(', ')}]，最终得 ${plan.lineValue}（${plan.lineInfo.name}）。`
                    : '手册初爻示例：左堆依次分 20、17、17，三变后余 32 根，32 ÷ 4 = 8（少阴）。'}
                </p>
                <table className="record-table">
                  <thead>
                    <tr>
                      <th scope="col">变</th>
                      <th scope="col">初数</th>
                      <th scope="col">左／右</th>
                      <th scope="col">挂后右</th>
                      <th scope="col">左／右余</th>
                      <th scope="col">移走</th>
                      <th scope="col">剩余</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plan.rounds.map((r, i) => {
                      const revealed = i < currentStep.completedRounds || currentStep.round === i;
                      const activeRow = currentStep.round === i;
                      return (
                        <tr key={i} className={activeRow ? 'highlight-row' : ''}>
                          <th scope="row">{i + 1}</th>
                          <td>{revealed ? r.total : '·'}</td>
                          <td>{revealed ? `${r.left}／${r.right}` : '·'}</td>
                          <td>{revealed ? r.rightAfterHang : '·'}</td>
                          <td>{revealed ? `${r.leftRemainder}／${r.rightRemainder}` : '·'}</td>
                          <td>{i < currentStep.completedRounds ? r.removed : '·'}</td>
                          <td>{i < currentStep.completedRounds ? r.remaining : '·'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="demo3d-note">
                  <strong>不变量规律：</strong>第一变必移走 5 或 9 根；第二、三变各必移走 4 或 8 根。
                </p>
              </div>
            )}

            {refTab === 'values' && (
              <div className="demo3d-tab-panel">
                <table className="record-table">
                  <thead>
                    <tr>
                      <th scope="col">三轮剩余</th>
                      <th scope="col">爻值</th>
                      <th scope="col">名称</th>
                      <th scope="col">本卦</th>
                      <th scope="col">之卦</th>
                      <th scope="col">概率</th>
                    </tr>
                  </thead>
                  <tbody>
                    {LINE_VALUE_TABLE.map(row => (
                      <tr
                        key={row.value}
                        className={
                          currentStep.completedRounds === 3 && row.value === plan.lineValue
                            ? 'highlight-row'
                            : ''
                        }
                      >
                        <td>{row.remaining}</td>
                        <td><strong>{row.value}</strong></td>
                        <td>{row.name}</td>
                        <td>{row.baseSymbol}</td>
                        <td>{row.changedSymbol}</td>
                        <td>{row.probability}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="demo3d-note">
                  因每变“移少（5或4）”的概率为 3/4、“移多（9或8）”的概率为 1/4，大衍筮法天然呈非均匀分布：老阴 1/16、老阳 3/16、少阳 5/16、少阴 7/16。
                </p>
              </div>
            )}

            {refTab === 'oracle' && (
              <div className="demo3d-tab-panel">
                <table className="record-table oracle-rules-table">
                  <thead>
                    <tr>
                      <th scope="col">动爻数</th>
                      <th scope="col">所读位置</th>
                      <th scope="col">主次规则</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ORACLE_RULES.map(rule => (
                      <tr
                        key={rule.movingCount}
                        className={rule.movingCount === 1 ? 'highlight-row' : ''}
                      >
                        <td><strong>{rule.movingCount}</strong></td>
                        <td>{rule.target}</td>
                        <td className="text-left">{rule.priority}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
