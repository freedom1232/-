import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { ArrowRight, ChatCircleDots, Check, Plus, X } from '@phosphor-icons/react';
import Brand from './Brand';
import GuideNote from './GuideNote';
import InsightAudit from './InsightAudit';
import LanguageToggle from './LanguageToggle';
import StorageNotice, { type StorageNoticeKind } from './StorageNotice';
import AnimatedList from './bits/AnimatedList';
import CountUp from './bits/CountUp';
import { prefersCoarsePointer, prefersReducedMotion } from './bits/env';
import { InsightChart, Sparkline } from './Charts';
import {
  agentPlan,
  skillFilters,
} from '../lib/sample';
import {
  buildCustomInsight,
  createQuestion,
  isCustomInsight,
  manualQuestionExamples,
  type CustomInsight,
  type InsightLike,
  type ManualQuestion,
} from '../lib/customQuestions';
import type { Analysis } from '../lib/analysis';
import {
  anomalySensitivityLabel,
  type AnalysisRequest,
  type EvidenceId,
} from '../lib/configurator';
import type { Dataset } from '../lib/dataset';
import { formatCompact, formatCurrency, formatDeltaPercent } from '../lib/format';
import { t, tx, useLanguage } from '../lib/i18n';
import type { Bi } from '../lib/i18n';
import { workbenchGuide } from '../lib/guide';
import '../styles/workbench.css';

type WorkbenchProps = {
  adopted: Set<string>;
  setAdopted: Dispatch<SetStateAction<Set<string>>>;
  request: AnalysisRequest;
  analysis: Analysis;
  reportCopy: Analysis['reportCopy'];
  dataset: Dataset;
  presetSelection: boolean;
  onSelectionTouched: () => void;
  onOpenAgent: () => void;
  storageNotice?: StorageNoticeKind | null;
  customQuestions: ManualQuestion[];
  setCustomQuestions: Dispatch<SetStateAction<ManualQuestion[]>>;
  customInsights: CustomInsight[];
};

type Kpi = {
  id: string;
  label: Bi;
  value: string;
  delta: string;
  tone: 'good' | 'bad' | 'neutral' | 'flat';
  color: string;
  series: number[];
};

type CountParts = {
  to: number;
  decimals: number;
  prefix: string;
  suffix: string;
};

// A KPI figure is already formatted by Intl (e.g. 110.6万 / 1.1M / ¥2.59).
// Split it into prefix + number + suffix so CountUp animates the number and
// lands on exactly the same characters.
function splitKpiValue(formatted: string): CountParts {
  const match = /^([^\d-]*)(-?[\d,]+(?:\.\d+)?)(.*)$/.exec(formatted);
  if (!match) return { to: 0, decimals: 0, prefix: '', suffix: formatted };
  const [, prefix, numeric, suffix] = match;
  const value = Number(numeric.replace(/,/g, ''));
  if (!Number.isFinite(value)) return { to: 0, decimals: 0, prefix: '', suffix: formatted };
  const decimals = numeric.includes('.') ? numeric.split('.')[1].length : 0;
  return { to: value, decimals, prefix, suffix };
}

function getKpis(analysis: Analysis, lang: 'en' | 'zh'): Kpi[] {
  const recent = analysis.periods.recent;
  const weekly = analysis.weekly;
  const cpl = recent.cost_per_lead;
  return [
    {
      id: 'impressions',
      label: { en: 'Impressions', zh: '曝光量' },
      value: formatCompact(recent.impressions, lang),
      delta: formatDeltaPercent(analysis.delta.impressions, lang),
      tone: Math.abs(analysis.delta.impressions) < 0.002 ? 'flat' : analysis.delta.impressions > 0 ? 'good' : 'bad',
      color: 'var(--c-structure)',
      series: weekly.map((week) => week.impressions),
    },
    {
      id: 'reads',
      label: { en: 'Reads', zh: '阅读量' },
      value: formatCompact(recent.reads, lang),
      delta: formatDeltaPercent(analysis.delta.reads, lang),
      tone: analysis.delta.reads > 0 ? 'good' : 'bad',
      color: 'var(--c-trend)',
      series: weekly.map((week) => week.reads),
    },
    {
      id: 'leads',
      label: { en: 'Leads', zh: '引流咨询' },
      value: formatCompact(recent.leads, lang),
      delta: formatDeltaPercent(analysis.delta.leads, lang),
      tone: analysis.delta.leads > 0 ? 'good' : 'bad',
      color: 'var(--c-driver)',
      series: weekly.map((week) => week.leads),
    },
    {
      id: 'cpl',
      label: { en: 'Cost / lead', zh: '单次咨询成本' },
      value: formatCurrency(cpl, lang),
      delta: formatDeltaPercent(analysis.delta.cost_per_lead, lang),
      tone: analysis.delta.cost_per_lead > 0 ? 'bad' : 'good',
      color: 'var(--c-efficiency)',
      series: weekly.map((week) => week.spend / Math.max(week.leads, 1)),
    },
  ];
}

function InsightEntry({
  insight,
  lang,
  adopted,
  onToggle,
  evidenceMode,
  analysis,
  dataset,
  showAuditHint,
  onAuditOpened,
  lead,
}: {
  insight: InsightLike;
  lang: 'en' | 'zh';
  adopted: boolean;
  onToggle: () => void;
  evidenceMode: EvidenceId;
  analysis: Analysis;
  dataset: Dataset;
  showAuditHint: boolean;
  onAuditOpened: () => void;
  lead?: boolean;
}) {
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditFlash, setAuditFlash] = useState(false);
  const custom = isCustomInsight(insight);
  const evidence =
    evidenceMode === 'headline' ? insight.evidence.slice(0, 1) : insight.evidence;
  const keyValue = tx(insight.evidence[0].value, lang);
  const sensitivityLabel = anomalySensitivityLabel(analysis.anomalySensitivity);
  const reliability =
    custom
      ? t(lang, 'Added by hand · calculated locally', '手动添加 · 本地计算')
      : insight.id === 'anomaly'
      ? analysis.anomaly.significant
        ? t(lang, 'Single-week anomaly, needs checking', '单周异常，待核查')
        : t(
            lang,
            `No week past the ${sensitivityLabel.en.toLowerCase()} bar`,
            `未达到「${sensitivityLabel.zh}」门槛`,
          )
      : t(lang, 'Recalculable from the source table', '可由原表复算');
  const toggleAudit = () => {
    if (!auditOpen) {
      onAuditOpened();
      setAuditFlash(true);
      window.setTimeout(() => setAuditFlash(false), 700);
    }
    setAuditOpen((value) => !value);
  };
  const caveat = <p className="insight-caveat">{tx(insight.caveat, lang)}</p>;
  return (
    <article
      className={`insight insight--${insight.id}${custom ? ' insight--manual' : ''}${adopted ? ' is-adopted' : ''}${lead ? ' insight--lead' : ''}`}
      data-lead={lead ? 'true' : undefined}
    >
      <header className="insight-header">
        <div className="insight-meta">
          <span className="insight-index">{insight.index}</span>
          <span className="insight-type">
            <i aria-hidden="true" />
            {tx(insight.typeLabel, lang)}
          </span>
          <span className="insight-strength">
            {reliability}
          </span>
        </div>
        <button
          type="button"
          className={`adopt-button${adopted ? ' is-adopted' : ''}`}
          aria-pressed={adopted}
          onClick={onToggle}
          aria-label={
            adopted
              ? `${t(lang, 'Remove from report', '移出报告')}：${tx(insight.title, lang)}`
              : `${t(lang, 'Add to report', '加入报告')}：${tx(insight.title, lang)}`
          }
          title={
            adopted
              ? t(lang, 'Click to remove this finding from the report', '点击把这条发现移出报告')
              : t(lang, 'Click to add this finding to the report', '点击把这条发现写入报告')
          }
        >
          <span className="adopt-box" aria-hidden="true">
            {adopted && <Check size={12} weight="bold" />}
          </span>
          {adopted
            ? t(lang, 'Added', '已加入')
            : t(lang, 'Add to report', '加入报告')}
        </button>
      </header>
      {custom && (
        <p className="insight-question">
          <span className="insight-question-label">
            {t(lang, 'Your question', '手动添加的问题')}
          </span>
          <span>{insight.manualQuestion}</span>
        </p>
      )}
      <h3 className="insight-title">{tx(insight.title, lang)}</h3>
      <div className={`insight-body${custom ? ' is-manual' : ''}`}>
        <div className={`insight-copy${evidenceMode === 'caveat' ? ' is-caveat-first' : ''}`}>
          <p className="insight-summary">{tx(insight.summary, lang)}</p>
          {!custom && (
            <>
              <div className="insight-audit-row">
                <span className="audit-key-value">
                  <span>{t(lang, 'Key number', '关键数字')}</span>
                  {keyValue}
                </span>
                <button
                  type="button"
                  className="audit-button"
                  aria-expanded={auditOpen}
                  onClick={toggleAudit}
                >
                  {auditOpen
                    ? t(lang, 'Hide evidence ↑', '收起依据 ↑')
                    : t(lang, 'Check this number →', '核对这个数字 →')}
                </button>
                {showAuditHint && !auditOpen && (
                  <p className="audit-annotation">
                    {t(lang, `How is ${keyValue} calculated?`, `这 ${keyValue} 是怎么算的？`)}
                  </p>
                )}
              </div>
              <div className={`insight-audit${auditOpen ? ' is-open' : ''}`} aria-hidden={!auditOpen}>
                <div className="insight-audit-inner">
                  <InsightAudit insight={insight} analysis={analysis} dataset={dataset} />
                </div>
              </div>
            </>
          )}
          {evidenceMode === 'caveat' && caveat}
          <dl className={`evidence-list${auditFlash ? ' is-flashing' : ''}`}>
            {evidence.map((item) => (
              <div className="evidence-item" key={item.label.en}>
                <dt>{tx(item.label, lang)}</dt>
                <dd>{tx(item.value, lang)}</dd>
              </div>
            ))}
          </dl>
          {evidenceMode !== 'caveat' && caveat}
          <p className="insight-next">
            <span className="insight-next-label">{t(lang, 'Next check', '下一步检查')}</span>
            {tx(insight.action, lang)}
          </p>
        </div>
        {!custom && (
          <figure
            className="insight-figure"
            data-reticle={tx(insight.typeLabel, lang)}
            data-reticle-tone="light"
          >
            <InsightChart id={insight.id} lang={lang} analysis={analysis} />
          </figure>
        )}
      </div>
    </article>
  );
}

export default function Workbench({
  adopted,
  setAdopted,
  request,
  analysis,
  reportCopy,
  dataset,
  presetSelection,
  onSelectionTouched,
  onOpenAgent,
  storageNotice = null,
  customQuestions,
  setCustomQuestions,
  customInsights,
}: WorkbenchProps) {
  const { lang } = useLanguage();
  const kpis = getKpis(analysis, lang);
  const kpiSignature = kpis
    .map((kpi) => `${kpi.id}:${kpi.value}:${kpi.delta}:${kpi.series.join(',')}`)
    .join('|');
  const activeInsights = analysis.insights;
  const allInsights: InsightLike[] = [...activeInsights, ...customInsights];
  const adoptedCount = allInsights.filter((insight) => adopted.has(insight.id)).length;
  const skillCount = analysis.skills.length + customInsights.length;
  const findingsHeading =
    allInsights.length === 0
      ? t(lang, 'This configuration returned no findings.', '这次配置没有生成发现。')
      : allInsights.length === 5
      ? t(lang, 'Five things worth a second look.', '五件值得再看一眼的事。')
      : allInsights.length === 1
        ? t(lang, 'One thing worth a second look.', '一件值得再看一眼的事。')
        : t(
            lang,
            `${allInsights.length} things worth a second look.`,
            `值得再看一眼的 ${allInsights.length} 件事。`,
          );
  const skillsRun = skillFilters.filter((skill) => request.skills.includes(skill.id));

  const [lastChange, setLastChange] = useState<{ id: string; added: boolean } | null>(null);
  const [manualQuestion, setManualQuestion] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [mobileContextOpen, setMobileContextOpen] = useState(false);
  const [mobileReportOpen, setMobileReportOpen] = useState(false);
  const [auditHintVisible, setAuditHintVisible] = useState(() => {
    try {
      return window.localStorage.getItem('corollary:audit-hint-seen') !== '1';
    } catch {
      return true;
    }
  });
  const wbRef = useRef<HTMLDivElement>(null);
  const reticleRef = useRef<HTMLSpanElement>(null);
  const reticleLabelRef = useRef<HTMLSpanElement>(null);
  const mobileReportToggleRef = useRef<HTMLButtonElement>(null);
  const mobileSheetCloseRef = useRef<HTMLButtonElement>(null);
  const dismissAuditHint = () => {
    if (!auditHintVisible) return;
    setAuditHintVisible(false);
    try {
      window.localStorage.setItem('corollary:audit-hint-seen', '1');
    } catch {
      // Storage may be unavailable in private contexts; the hint just returns next visit.
    }
  };
  const toggleInsight = (id: string) => {
    const wasAdopted = adopted.has(id);
    setAdopted((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setLastChange({ id, added: !wasAdopted });
    onSelectionTouched();
  };
  const undoLastChange = () => {
    if (!lastChange) return;
    setAdopted((previous) => {
      const next = new Set(previous);
      if (lastChange.added) next.delete(lastChange.id);
      else next.add(lastChange.id);
      return next;
    });
    setLastChange(null);
  };
  useEffect(() => {
    if (!lastChange) return undefined;
    const timer = window.setTimeout(() => setLastChange(null), 7000);
    return () => window.clearTimeout(timer);
  }, [lastChange]);
  const addManualQuestion = () => {
    const text = manualQuestion.replace(/\s+/g, ' ').trim();
    if (!text) {
      setManualError(t(lang, 'Type a question first.', '先写下一个问题。'));
      return;
    }
    if (text.length > 120) {
      setManualError(t(lang, 'Keep the question under 120 characters.', '问题请控制在 120 个字符以内。'));
      return;
    }
    if (customQuestions.length >= 5) {
      setManualError(t(lang, 'Five manual questions is the limit for this draft.', '这份草稿最多添加 5 个手动问题。'));
      return;
    }
    if (customQuestions.some((question) => question.text.toLowerCase() === text.toLowerCase())) {
      setManualError(t(lang, 'That question is already in the list.', '这个问题已经在回答列表里了。'));
      return;
    }
    const question = createQuestion(text);
    if (customQuestions.some((item) => item.id === question.id)) {
      setManualError(t(lang, 'That question is already in the list.', '这个问题已经在回答列表里了。'));
      return;
    }
    const candidate = buildCustomInsight({
      question,
      analysis,
      dataset,
      order: customQuestions.length,
    });
    if (!candidate) {
      const examples = manualQuestionExamples(lang).join(lang === 'zh' ? ' ' : ' ');
      setManualError(
        t(
          lang,
          `I could not match that question to the table. Try: ${examples}`,
          `这个问法还没有匹配到当前数据。可以这样问：${examples}`,
        ),
      );
      return;
    }
    setCustomQuestions((previous) => [...previous, question]);
    setAdopted((previous) => {
      const next = new Set(previous);
      next.add(question.id);
      return next;
    });
    setLastChange({ id: question.id, added: true });
    setManualQuestion('');
    setManualError(null);
    onSelectionTouched();
  };
  const removeManualQuestion = (id: string) => {
    setCustomQuestions((previous) => previous.filter((question) => question.id !== id));
    setAdopted((previous) => {
      const next = new Set(previous);
      next.delete(id);
      return next;
    });
    if (lastChange?.id === id) setLastChange(null);
    setManualError(null);
  };

  useEffect(() => {
    const root = wbRef.current;
    const reticle = reticleRef.current;
    const label = reticleLabelRef.current;
    if (!root || !reticle || !label || prefersReducedMotion() || prefersCoarsePointer()) return undefined;
    let raf = 0;
    let active: HTMLElement | null = null;
    let lastX = 0;
    let lastY = 0;
    const apply = () => {
      raf = 0;
      reticle.style.transform = `translate3d(${lastX}px, ${lastY}px, 0)`;
    };
    const hide = () => {
      active = null;
      reticle.dataset.visible = 'false';
    };
    const onMove = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) {
        hide();
        return;
      }
      const next = target.closest<HTMLElement>('[data-reticle]');
      if (!next) {
        hide();
        return;
      }
      if (next !== active) {
        active = next;
        label.textContent = next.dataset.reticle ?? '';
        reticle.dataset.tone = next.dataset.reticleTone ?? 'light';
        reticle.dataset.visible = 'true';
      }
      lastX = event.clientX;
      lastY = event.clientY;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    root.addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('pointerleave', hide);
    window.addEventListener('scroll', hide, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', hide);
      window.removeEventListener('scroll', hide);
    };
  }, []);

  const closeMobileReport = () => {
    setMobileReportOpen(false);
    window.requestAnimationFrame(() => mobileReportToggleRef.current?.focus());
  };

  useEffect(() => {
    if (!mobileReportOpen) return undefined;
    const frame = window.requestAnimationFrame(() =>
      mobileSheetCloseRef.current?.focus({ preventScroll: true }),
    );
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      closeMobileReport();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown);
    };
    // closeMobileReport is intentionally read from this open state only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mobileReportOpen]);

  useEffect(() => {
    if (!mobileReportOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const media = window.matchMedia('(min-width: 1121px)');
    const onViewportChange = (event: MediaQueryListEvent) => {
      if (!event.matches) return;
      setMobileReportOpen(false);
      window.requestAnimationFrame(() =>
        mobileReportToggleRef.current?.focus({ preventScroll: true }),
      );
    };
    if (media.matches) setMobileReportOpen(false);
    else media.addEventListener('change', onViewportChange);
    return () => {
      document.body.style.overflow = previousOverflow;
      media.removeEventListener('change', onViewportChange);
    };
  }, [mobileReportOpen]);

  return (
    <div
      className="wb"
      ref={wbRef}
      data-window={request.windowId}
      data-evidence-mode={request.evidenceMode}
      data-report-mode={request.reportMode}
      data-dataset-source={analysis.meta.source}
      data-anomaly-sensitivity={analysis.anomalySensitivity}
      data-mobile-context-open={mobileContextOpen ? 'true' : 'false'}
      data-mobile-report-open={mobileReportOpen ? 'true' : 'false'}
    >
      <header className="wb-top glass-nav">
        <div className="wb-top-left">
          <Brand lang={lang} />
          <span className="wb-slash" aria-hidden="true">/</span>
          <span className="wb-current">{t(lang, 'Workbench', '工作台')}</span>
        </div>
        <div className="wb-top-right">
          <span className="wb-chip">
            {analysis.meta.source === 'sample'
              ? t(lang, 'Prototype · fixed sample', '原型 · 固定样本')
              : t(lang, 'Prototype · uploaded CSV', '原型 · 上传文件')}
          </span>
          <button
            type="button"
            className="agent-open"
            data-agent-open
            aria-haspopup="dialog"
            aria-label={t(lang, 'Open the assistant', '打开助手')}
            onClick={() => {
              setMobileReportOpen(false);
              onOpenAgent();
            }}
          >
            <ChatCircleDots size={16} aria-hidden="true" />
            <span className="agent-open-label">{t(lang, 'Assistant', '问助手')}</span>
          </button>
          <a className="wb-top-config" href="#/configure">
            {t(lang, 'Configure', '配置')}
          </a>
          <a className="wb-top-help" href="#/guide">
            {t(lang, 'How to use', '怎么用')}
          </a>
          <a className="wb-top-report" href="#/report">
            {t(lang, 'Report', '报告')}
            <span className="wb-report-count">{adoptedCount}</span>
          </a>
          <LanguageToggle />
        </div>
      </header>

      <StorageNotice kind={storageNotice} />

      {lastChange && (
        <div className="wb-undo" role="status" aria-live="polite">
          <span>
            {lastChange.added
              ? t(lang, 'Added to the report', '已加入报告')
              : t(lang, 'Removed from the report', '已移出报告')}
          </span>
          <button type="button" onClick={undoLastChange}>
            {t(lang, 'Undo', '撤销')}
          </button>
        </div>
      )}

      <div className="wb-layout">
        <button
          type="button"
          className="wb-mobile-context-toggle"
          data-wb-context-toggle
          aria-expanded={mobileContextOpen}
          aria-controls="wb-side"
          onClick={() => setMobileContextOpen((value) => !value)}
        >
          <span className="wb-mobile-context-title">
            {t(lang, 'Data & plan', '数据与计划')}
          </span>
          <span className="wb-mobile-context-state">
            {mobileContextOpen
              ? t(lang, 'Collapse', '收起')
              : t(lang, 'Open', '展开')}
          </span>
          <span className="wb-mobile-context-meta">
            {t(
              lang,
              `${analysis.meta.weeks} weeks · ${allInsights.length} findings · ${adoptedCount} in report`,
              `${analysis.meta.weeks} 周 · ${allInsights.length} 条发现 · ${adoptedCount} 条已写入`,
            )}
          </span>
        </button>
        <aside
          id="wb-side"
          className={`wb-side${mobileContextOpen ? ' is-mobile-open' : ''}`}
          aria-label={t(lang, 'Dataset and plan', '数据集与计划')}
        >
          <div className="wb-side-block">
            <p className="micro">{t(lang, 'Data table', '数据表')}</p>
            <p className="wb-dataset-title">{tx(analysis.meta.title, lang)}</p>
            <p className="wb-dataset-meta">
              {t(
                lang,
                `${analysis.meta.weeks} weeks · ${analysis.meta.rows} rows`,
                `${analysis.meta.weeks} 周 · ${analysis.meta.rows} 行`,
              )}
            </p>
            <p className="wb-dataset-range">{analysis.meta.range}</p>
            <p className="wb-dataset-file" title={analysis.meta.file}>
              {analysis.meta.file}
            </p>
            <div className="wb-tags">
              <span>
                {analysis.meta.source === 'sample'
                  ? t(lang, 'Synthetic sample', '合成样本')
                  : t(lang, 'Uploaded CSV', '上传的 CSV')}
              </span>
              <span>
                {analysis.meta.source === 'sample'
                  ? t(lang, 'Fixed for draft', '设计稿固定样本')
                  : t(lang, 'Local file', '本地文件')}
              </span>
            </div>
          </div>

          <div className="wb-side-block">
            <p className="micro">{t(lang, 'Analysis process', '分析过程')}</p>
            <ol className="agent-plan">
              {agentPlan.map((step, index) => (
                <li key={step.label.en}>
                  <span className="agent-step" aria-hidden="true">
                    <Check size={10} weight="bold" />
                  </span>
                  <span className="agent-copy">
                    <span className="agent-label">{tx(step.label, lang)}</span>
                    <span className="agent-detail">
                      {index + 1}.{' '}
                      {index === 0
                        ? t(
                            lang,
                            `${analysis.meta.rows} rows · ${analysis.meta.fieldCount} fields`,
                            `${analysis.meta.rows} 行 · ${analysis.meta.fieldCount} 个字段`,
                          )
                        : index === 1
                          ? t(
                              lang,
                              `${analysis.meta.dimensions} dimensions · ${analysis.meta.measures} measures`,
                              `${analysis.meta.dimensions} 个维度 · ${analysis.meta.measures} 个度量`,
                            )
                          : index === 2
                          ? t(
                              lang,
                              `${skillCount} lenses · ${tx(analysis.window.planDetail, 'en')}`,
                              `${skillCount} 个视角 · ${tx(analysis.window.planDetail, 'zh')}`,
                            )
                          : tx(step.detail, lang)}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="wb-side-block">
            <p className="micro">{t(lang, 'Questions answered', '回答的问题')}</p>
            <form
              className="skill-manual"
              onSubmit={(event) => {
                event.preventDefault();
                addManualQuestion();
              }}
            >
              <label className="skill-manual-label" htmlFor="wb-manual-question">
                {t(lang, 'Add your own question', '手动添加一个问题')}
              </label>
              <div className="skill-manual-row">
                <input
                  id="wb-manual-question"
                  className="skill-manual-input"
                  type="text"
                  value={manualQuestion}
                  maxLength={120}
                  autoComplete="off"
                  placeholder={manualQuestionExamples(lang)[0]}
                  title={manualQuestionExamples(lang).join(lang === 'zh' ? '；' : '; ')}
                  aria-invalid={manualError ? true : undefined}
                  aria-describedby={manualError ? 'wb-manual-error' : undefined}
                  onChange={(event) => {
                    setManualQuestion(event.target.value);
                    if (manualError) setManualError(null);
                  }}
                />
                <button type="submit" className="skill-manual-add">
                  <Plus size={13} weight="bold" aria-hidden="true" />
                  <span>{t(lang, 'Add', '添加')}</span>
                </button>
              </div>
              {manualError && (
                <p id="wb-manual-error" className="skill-manual-error" role="alert">
                  {manualError}
                </p>
              )}
            </form>
            <p className="skill-manual-hint">
              {t(lang, 'Click a question to add or remove its finding in the report.', '点击问题文字，可把对应发现加入或移出报告。')}
            </p>
            <ul className="skill-list">
              {skillsRun.map((skill) => (
                <li className={`skill-item skill-item--${skill.id}`} key={skill.id}>
                  <button
                    type="button"
                    className="skill-toggle"
                    aria-pressed={adopted.has(skill.id)}
                    onClick={() => toggleInsight(skill.id)}
                    title={
                      adopted.has(skill.id)
                        ? t(lang, 'Click to remove this question from the report', '点击这个问题，把它移出报告')
                        : t(lang, 'Click this question to add its finding to the report', '点击这个问题，把对应发现加入报告')
                    }
                  >
                    <i aria-hidden="true" />
                    <span className="skill-label">{tx(skill.label, lang)}</span>
                    <span className="skill-state" aria-hidden="true">
                      {adopted.has(skill.id) ? (
                        <Check size={11} weight="bold" />
                      ) : (
                        <Plus size={11} weight="bold" />
                      )}
                    </span>
                  </button>
                </li>
              ))}
              {customQuestions.map((question) => {
                const on = adopted.has(question.id);
                return (
                  <li className="skill-item skill-item--manual" key={question.id}>
                    <button
                      type="button"
                      className="skill-toggle"
                      aria-pressed={on}
                      onClick={() => toggleInsight(question.id)}
                      title={
                        on
                          ? t(lang, 'Click to remove this question from the report', '点击这个问题，把它移出报告')
                          : t(lang, 'Click this question to add its finding to the report', '点击这个问题，把对应发现加入报告')
                      }
                    >
                      <i aria-hidden="true" />
                      <span className="skill-label skill-label--manual">{question.text}</span>
                      <span className="skill-state" aria-hidden="true">
                        {on ? <Check size={11} weight="bold" /> : <Plus size={11} weight="bold" />}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="skill-remove"
                      aria-label={t(lang, `Remove manual question: ${question.text}`, `删除手动问题：${question.text}`)}
                      onClick={() => removeManualQuestion(question.id)}
                    >
                      <X size={12} weight="bold" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <p className="wb-side-note">
            {t(
              lang,
              analysis.meta.source === 'sample'
                ? 'No rows leave this tab. This design draft uses a fixed, synthetic sample.'
                : 'This uploaded table is stored in this browser. Choose Use sample in Configure, then Enter workbench, to remove it.',
              analysis.meta.source === 'sample'
                ? '数据不会离开这个标签页。设计稿使用固定的合成样本。'
                : '这张上传表会保存在这个浏览器里。在配置器中选“使用样本”并进入工作台即可移除。',
            )}
          </p>
        </aside>

        <main className="wb-main" id="main-content" tabIndex={-1}>
          <div className="wb-mobile-meta">
            <span>{tx(analysis.meta.title, lang)}</span>
            <span>
              {t(
                lang,
                `${analysis.meta.weeks} weeks · ${analysis.meta.rows} rows`,
                `${analysis.meta.weeks} 周 · ${analysis.meta.rows} 行`,
              )}
            </span>
          </div>

          <a className="wb-reanalyze wb-reanalyze--top" href="#/configure">
            {t(lang, '← Edit analysis settings', '← 修改分析配置')}
          </a>

          <section className="wb-lead">
            <p className="micro">{tx(analysis.window.heading, lang)}</p>
            <h1>{findingsHeading}</h1>
            <p className="wb-lede">{tx(analysis.synthesis, lang)}</p>
            {presetSelection && adoptedCount > 0 && (
              <p className="wb-preset-note">
                {t(
                  lang,
                  'Sample findings are preselected — these are not your choices. Remove or add any finding to make the report yours.',
                  '示例已预选 · 这些不是你选的。移出或加入任意发现，改成你的报告。',
                )}
              </p>
            )}
          </section>

          <GuideNote
            className="wb-guide-note"
            title={t(lang, 'How do I use this page?', '这一页怎么用？')}
            items={workbenchGuide}
            collapsible
          />

          <nav className="wb-lab-links" aria-label={t(lang, 'AI product tools', 'AI 产品工具')}>
            <a href="#/prd">
              <span>{t(lang, 'Write an AI feature PRD', '写 AI 功能 PRD')}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </a>
            <a href="#/eval">
              <span>{t(lang, 'Agent evaluation & feedback', 'Agent 评测与反馈')}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </a>
          </nav>

          <section className="kpi-grid anchor-dark" aria-label={t(lang, 'Key numbers', '关键数字')}>
              {kpis.map((kpi, index) => {
                const parts = splitKpiValue(kpi.value);
                return (
                <div
                  className="kpi"
                  key={kpi.id}
                  data-reticle={tx(kpi.label, lang)}
                  data-reticle-tone="dark"
                >
                  <p className="kpi-label">{tx(kpi.label, lang)}</p>
                  <p className="kpi-value">
                    <CountUp
                      key={`${kpiSignature}-${kpi.id}`}
                      to={parts.to}
                      decimals={parts.decimals}
                      prefix={parts.prefix}
                      suffix={parts.suffix}
                      duration={0.85}
                      delay={index * 60}
                      easing="expo"
                      trigger="view"
                    />
                  </p>
                  <div className="kpi-foot">
                    <span className={`kpi-delta kpi-delta--${kpi.tone}`}>{kpi.delta}</span>
                    <Sparkline
                      key={`${kpiSignature}-${kpi.id}`}
                      values={kpi.series}
                      color={kpi.color}
                      delay={index * 60}
                    />
                  </div>
                </div>
              );
            })}
          </section>

          <section className="insights" aria-labelledby="insights-title">
            <div className="insights-head">
              <h2 id="insights-title">{t(lang, 'Findings', '发现')}</h2>
              {allInsights.length > 0 && (
                <p className="micro">
                  {allInsights.length} {t(lang, 'questions', '个问题')} · {adoptedCount}{' '}
                  {t(lang, 'in report', '条已写入报告')}
                </p>
              )}
            </div>
            {allInsights.length === 0 ? (
              <div className="wb-findings-empty" role="status" data-wb-findings-empty>
                <p className="wb-empty-title">
                  {t(lang, 'No findings came back from this configuration.', '这次配置没有生成发现。')}
                </p>
                <p className="wb-empty-copy">
                  {t(
                    lang,
                    'There is nothing to read or add to the report here, and no placeholder findings were invented to fill the page. Go back to Configure and adjust the questions, window or anomaly threshold.',
                    '这里没有可阅读或加入报告的发现，也没有用占位内容凑数。回配置调整分析问题、时间窗口或异常门槛。',
                  )}
                </p>
                <a className="wb-empty-action" href="#/configure">
                  {t(lang, 'Adjust the analysis', '调整分析配置')}
                </a>
              </div>
            ) : (
              <>
                {adoptedCount === 0 && (
                  <p className="wb-selection-empty" role="status" data-wb-selection-empty>
                    {t(
                      lang,
                      'Nothing is in the report yet. Use “Add to report” on any finding below to start.',
                      '报告里还没有写入发现。点任意一条的「加入报告」，从下面开始选。',
                    )}
                  </p>
                )}
                <AnimatedList
                  className="insight-list"
                  items={allInsights}
                  getKey={(insight) => insight.id}
                  animation="slide"
                  animateOnce
                  stagger={0.07}
                  renderItem={(insight, index) => (
                    <InsightEntry
                      insight={insight}
                      lang={lang}
                      adopted={adopted.has(insight.id)}
                      onToggle={() => toggleInsight(insight.id)}
                      evidenceMode={request.evidenceMode}
                      analysis={analysis}
                      dataset={dataset}
                      showAuditHint={auditHintVisible && insight.id === activeInsights[0]?.id}
                      onAuditOpened={dismissAuditHint}
                      lead={index === 0}
                    />
                  )}
                />
              </>
            )}
          </section>

        </main>

        <aside
          id="wb-report-rail"
          className={`wb-rail${mobileReportOpen ? ' is-mobile-open' : ''}`}
          data-wb-report-rail
          role={mobileReportOpen ? 'dialog' : undefined}
          aria-modal={mobileReportOpen ? 'false' : undefined}
          aria-label={t(lang, 'Report and method', '报告与方法')}
        >
          <div className="wb-mobile-sheet-head">
            <span>{t(lang, 'Report preview & method', '报告预览与方法')}</span>
            <button
              type="button"
              className="wb-mobile-sheet-close"
              data-wb-report-close
              ref={mobileSheetCloseRef}
              aria-label={t(lang, 'Close report preview', '关闭报告预览')}
              onClick={closeMobileReport}
            >
              <X size={16} weight="bold" aria-hidden="true" />
            </button>
          </div>
          {adoptedCount === 0 ? (
            <div className="report-peek report-peek--empty" data-wb-report-empty>
              <div className="report-peek-top">
                <span className="micro">{t(lang, 'Auto-generated draft', '自动生成的草稿')}</span>
                <span className="report-peek-count">0 {t(lang, 'in report', '条已写入')}</span>
              </div>
              <p className="report-peek-title">
                {t(lang, 'Nothing in the report yet.', '报告里还没有发现。')}
              </p>
              <p className="report-peek-deck">
                {t(
                  lang,
                  'Use “Add to report” on a finding above. The title, standfirst and count update with your choices.',
                  '在发现旁点「加入报告」。右侧的标题、导语和计数会跟着你的选择更新。',
                )}
              </p>
            </div>
          ) : (
          <a className="report-peek glass" href="#/report">
            <div className="report-peek-top">
              <span className="micro">{t(lang, 'Auto-generated draft', '自动生成的草稿')}</span>
              <span className="report-peek-count">
                {adoptedCount} {t(lang, 'in report', '条已写入')}
              </span>
            </div>
            <h2 className="report-peek-title">{tx(reportCopy.title, lang)}</h2>
            <p className="report-peek-deck">{tx(reportCopy.standfirst, lang)}</p>
            <div className="report-peek-foot">
              <span>{t(lang, 'Open the report', '打开报告')}</span>
              <ArrowRight size={18} weight="light" />
            </div>
          </a>
          )}

          <div className="wb-rail-block">
            <p className="micro">{t(lang, 'Method', '方法')}</p>
            <dl className="formula-list">
              <div>
                <dt>{t(lang, 'Read-through', '阅读率')}</dt>
                <dd>{t(lang, 'reads ÷ impressions', '阅读量 ÷ 曝光量')}</dd>
              </div>
              {analysis.meta.hasEngagements && (
                <div>
                  <dt>{t(lang, 'Engagement rate', '互动率')}</dt>
                  <dd>{t(lang, 'engagements ÷ reads', '互动量 ÷ 阅读量')}</dd>
                </div>
              )}
              <div>
                <dt>{t(lang, 'Cost per lead', '单次咨询成本')}</dt>
                <dd>{t(lang, 'spend ÷ leads', '投放花费 ÷ 引流咨询')}</dd>
              </div>
            </dl>
            <p className="wb-rail-note">
              {t(
                lang,
                `${tx(analysis.window.comparisonLabel, 'en')}. Other weeks are context only for this comparison; the anomaly check uses the full ${analysis.meta.weeks}-week history and calls a week a break at ${analysis.anomaly.thresholdPp} points or more from its median (${anomalySensitivityLabel(analysis.anomalySensitivity).en.toLowerCase()} bar).`,
                `${tx(analysis.window.comparisonLabel, 'zh')}。其余周只作为这次对比的背景；异常检查使用完整 ${analysis.meta.weeks} 周历史，当前门槛「${anomalySensitivityLabel(analysis.anomalySensitivity).zh}」：偏离中位数 ${analysis.anomaly.thresholdPp} 个百分点及以上才算异常周。`,
              )}
            </p>
          </div>

          <div className="wb-local">
            <span className="wb-local-dot" aria-hidden="true" />
            <span>
              {t(
                lang,
                'Everything here stays in the browser.',
                '这里的一切都留在浏览器里。',
              )}
            </span>
          </div>
        </aside>
      </div>
      <div className="wb-mobile-report-dock" data-wb-mobile-report>
        <a className="wb-mobile-report-link" href="#/report">
          <span>{t(lang, 'Report', '报告')}</span>
          <span className="wb-mobile-report-count">
            {adoptedCount} {t(lang, 'in report', '条已写入')}
          </span>
          <ArrowRight size={16} weight="light" aria-hidden="true" />
        </a>
        <button
          type="button"
          className="wb-mobile-report-toggle"
          data-wb-report-toggle
          ref={mobileReportToggleRef}
          aria-expanded={mobileReportOpen}
          aria-controls="wb-report-rail"
          onClick={() => setMobileReportOpen((value) => !value)}
        >
          {mobileReportOpen
            ? t(lang, 'Hide preview', '收起预览')
            : t(lang, 'Preview & method', '预览与方法')}
        </button>
      </div>
      {mobileReportOpen && (
        <button
          type="button"
          className="wb-mobile-sheet-scrim"
          aria-hidden="true"
          tabIndex={-1}
          onClick={closeMobileReport}
        />
      )}
      <span className="wb-reticle" ref={reticleRef} aria-hidden="true" data-visible="false">
        <span className="wb-reticle__label" ref={reticleLabelRef} />
      </span>
    </div>
  );
}
