import { useState, type Dispatch, type SetStateAction } from 'react';
import { ArrowRight, ChatCircleDots, Check } from '@phosphor-icons/react';
import Brand from './Brand';
import GuideNote from './GuideNote';
import InsightAudit from './InsightAudit';
import LanguageToggle from './LanguageToggle';
import StorageNotice, { type StorageNoticeKind } from './StorageNotice';
import AnimatedList from './bits/AnimatedList';
import CountUp from './bits/CountUp';
import { InsightChart, Sparkline } from './Charts';
import {
  agentPlan,
  skillFilters,
  type Insight,
  type InsightType,
} from '../lib/sample';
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
  adopted: Set<InsightType>;
  setAdopted: Dispatch<SetStateAction<Set<InsightType>>>;
  request: AnalysisRequest;
  analysis: Analysis;
  reportCopy: Analysis['reportCopy'];
  dataset: Dataset;
  presetSelection: boolean;
  onSelectionTouched: () => void;
  onOpenAgent: () => void;
  storageNotice?: StorageNoticeKind | null;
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
}: {
  insight: Insight;
  lang: 'en' | 'zh';
  adopted: boolean;
  onToggle: () => void;
  evidenceMode: EvidenceId;
  analysis: Analysis;
  dataset: Dataset;
  showAuditHint: boolean;
  onAuditOpened: () => void;
}) {
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditFlash, setAuditFlash] = useState(false);
  const evidence =
    evidenceMode === 'headline' ? insight.evidence.slice(0, 1) : insight.evidence;
  const keyValue = tx(insight.evidence[0].value, lang);
  const sensitivityLabel = anomalySensitivityLabel(analysis.anomalySensitivity);
  const reliability =
    insight.id === 'anomaly'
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
    <article className={`insight insight--${insight.id}${adopted ? ' is-adopted' : ''}`}>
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
      <h3 className="insight-title">{tx(insight.title, lang)}</h3>
      <div className="insight-body">
        <div className={`insight-copy${evidenceMode === 'caveat' ? ' is-caveat-first' : ''}`}>
          <p className="insight-summary">{tx(insight.summary, lang)}</p>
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
        <figure className="insight-figure">
          <InsightChart id={insight.id} lang={lang} analysis={analysis} />
        </figure>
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
}: WorkbenchProps) {
  const { lang } = useLanguage();
  const kpis = getKpis(analysis, lang);
  const activeInsights = analysis.insights;
  const adoptedCount = activeInsights.filter((insight) => adopted.has(insight.id)).length;
  const skillCount = analysis.skills.length;
  const findingsHeading =
    activeInsights.length === 5
      ? t(lang, 'Five things worth a second look.', '五件值得再看一眼的事。')
      : activeInsights.length === 1
        ? t(lang, 'One thing worth a second look.', '一件值得再看一眼的事。')
        : t(
            lang,
            `${activeInsights.length} things worth a second look.`,
            `值得再看一眼的 ${activeInsights.length} 件事。`,
          );
  const skillsRun = skillFilters.filter((skill) => request.skills.includes(skill.id));

  const [lastChange, setLastChange] = useState<{ id: InsightType; added: boolean } | null>(null);
  const [auditHintVisible, setAuditHintVisible] = useState(() => {
    try {
      return window.localStorage.getItem('corollary:audit-hint-seen') !== '1';
    } catch {
      return true;
    }
  });
  const dismissAuditHint = () => {
    if (!auditHintVisible) return;
    setAuditHintVisible(false);
    try {
      window.localStorage.setItem('corollary:audit-hint-seen', '1');
    } catch {
      // Storage may be unavailable in private contexts; the hint just returns next visit.
    }
  };
  const toggleInsight = (id: InsightType) => {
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

  return (
    <div
      className="wb"
      data-window={request.windowId}
      data-evidence-mode={request.evidenceMode}
      data-report-mode={request.reportMode}
      data-dataset-source={analysis.meta.source}
      data-anomaly-sensitivity={analysis.anomalySensitivity}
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
            aria-label={t(lang, 'Ask the assistant', '问一句')}
            onClick={onOpenAgent}
          >
            <ChatCircleDots size={16} aria-hidden="true" />
            <span className="agent-open-label">{t(lang, 'Ask', '问一句')}</span>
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
        <aside className="wb-side" aria-label={t(lang, 'Dataset and plan', '数据集与计划')}>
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
            <ul className="skill-list">
              {skillsRun.map((skill) => (
                <li className={`skill-item skill-item--${skill.id}`} key={skill.id}>
                  <i aria-hidden="true" />
                  <span>{tx(skill.label, lang)}</span>
                  <span className="skill-count">01</span>
                </li>
              ))}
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
          />

          <section className="kpi-grid anchor-dark" aria-label={t(lang, 'Key numbers', '关键数字')}>
            {kpis.map((kpi) => {
              const parts = splitKpiValue(kpi.value);
              return (
                <div className="kpi" key={kpi.id}>
                  <p className="kpi-label">{tx(kpi.label, lang)}</p>
                  <p className="kpi-value">
                    <CountUp
                      to={parts.to}
                      decimals={parts.decimals}
                      prefix={parts.prefix}
                      suffix={parts.suffix}
                      duration={0.9}
                      easing="easeOut"
                      trigger="view"
                    />
                  </p>
                  <div className="kpi-foot">
                    <span className={`kpi-delta kpi-delta--${kpi.tone}`}>{kpi.delta}</span>
                    <Sparkline values={kpi.series} color={kpi.color} />
                  </div>
                </div>
              );
            })}
          </section>

          <section className="insights" aria-labelledby="insights-title">
            <div className="insights-head">
              <h2 id="insights-title">{t(lang, 'Findings', '发现')}</h2>
              <p className="micro">
                {activeInsights.length} {t(lang, 'questions', '个问题')} · {adoptedCount}{' '}
                {t(lang, 'in report', '条已写入报告')}
              </p>
            </div>
            <AnimatedList
              className="insight-list"
              items={activeInsights}
              getKey={(insight) => insight.id}
              animation="slide"
              animateOnce
              stagger={0.07}
              renderItem={(insight) => (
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
                />
              )}
            />
          </section>

          <div className="wb-reanalyze-bottom">
            <a className="wb-reanalyze" href="#/configure">
              {t(lang, '← Edit analysis settings', '← 修改分析配置')}
            </a>
          </div>
        </main>

        <aside className="wb-rail" aria-label={t(lang, 'Report and method', '报告与方法')}>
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
    </div>
  );
}
