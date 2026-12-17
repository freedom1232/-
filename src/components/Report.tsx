import { useEffect, useMemo, useRef, useState } from 'react';
import Brand from './Brand';
import GuideNote from './GuideNote';
import LanguageToggle from './LanguageToggle';
import { InsightChart } from './Charts';
import type { Analysis } from '../lib/analysis';
import { reportOptions, type AnalysisRequest } from '../lib/configurator';
import type { InsightType } from '../lib/sample';
import {
  formatCompact,
  formatCurrency,
  formatDeltaPercent,
  formatPercent,
  formatPp,
} from '../lib/format';
import { t, tx, useLanguage } from '../lib/i18n';
import { reportGuide } from '../lib/guide';
import '../styles/report.css';

type ReportProps = {
  adopted: Set<InsightType>;
  request: AnalysisRequest;
  analysis: Analysis;
  reportCopy: Analysis['reportCopy'];
};

function downloadMarkdown(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 500);
}

export default function Report({ adopted, request, analysis, reportCopy }: ReportProps) {
  const { lang } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(() => tx(reportCopy.title, lang));
  const [draftStandfirst, setDraftStandfirst] = useState(() =>
    tx(reportCopy.standfirst, lang),
  );
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const standfirstRef = useRef<HTMLTextAreaElement>(null);

  const selected = useMemo(
    () => analysis.insights.filter((insight) => adopted.has(insight.id)),
    [adopted, analysis],
  );
  const modeOption =
    reportOptions.find((option) => option.id === request.reportMode) ??
    reportOptions[reportOptions.length - 1];
  const modeSuffix = request.reportMode === 'full' ? '' : ` · ${tx(modeOption.label, lang)}`;
  const showCharts = request.reportMode !== 'memo';
  const showMethod = request.reportMode === 'full';
  const showClosing = request.reportMode !== 'memo';

  useEffect(() => {
    setEditing(false);
    setDraftTitle(tx(reportCopy.title, lang));
    setDraftStandfirst(tx(reportCopy.standfirst, lang));
  }, [lang, reportCopy]);

  useEffect(() => {
    if (!editing) return;
    for (const element of [titleRef.current, standfirstRef.current]) {
      if (!element) continue;
      element.style.height = 'auto';
      element.style.height = `${element.scrollHeight}px`;
    }
  }, [editing, draftTitle, draftStandfirst]);

  const edited =
    draftTitle !== tx(reportCopy.title, lang) ||
    draftStandfirst !== tx(reportCopy.standfirst, lang);

  const exportMarkdown = () => {
    const lines: string[] = [];
    lines.push(`# ${draftTitle}`, '', draftStandfirst, '');
    lines.push(
      t(
        lang,
        `_Content growth review · ${analysis.meta.range} · ${tx(analysis.window.comparisonLabel, lang)}_`,
        `_内容增长复盘 · ${analysis.meta.range} · ${tx(analysis.window.comparisonLabel, lang)}_`,
      ),
      '',
    );
    for (const insight of selected) {
      lines.push(
        `## ${insight.index} · ${tx(insight.typeLabel, lang)} — ${tx(insight.title, lang)}`,
        '',
        tx(insight.summary, lang),
        '',
      );
      const evidence =
        request.evidenceMode === 'headline'
          ? insight.evidence.slice(0, 1)
          : insight.evidence;
      if (request.evidenceMode === 'caveat') {
        lines.push(`_${tx(insight.caveat, lang)}_`, '');
      }
      for (const item of evidence) {
        lines.push(`- **${tx(item.label, lang)}:** ${tx(item.value, lang)}`);
      }
      if (request.evidenceMode !== 'caveat') {
        lines.push('', `_${tx(insight.caveat, lang)}_`, '');
      } else {
        lines.push('');
      }
    }
    lines.push(t(lang, '## What to check next', '## 下一步'), '');
    selected.forEach((insight, index) => {
      lines.push(`${index + 1}. ${tx(insight.action, lang)}`);
    });
    if (showMethod) {
      lines.push('', t(lang, '## Method', '## 方法'), '', tx(reportCopy.method, lang), '');
    }
    lines.push('', tx(reportCopy.source, lang), '');
    downloadMarkdown(
      lang === 'zh' ? 'corollary-内容增长复盘.md' : 'corollary-content-growth-review.md',
      lines.join('\n'),
    );
  };

  const facts = [
    {
      label: t(lang, 'Reads', '阅读量'),
      value: formatCompact(analysis.periods.recent.reads, lang),
      delta: formatDeltaPercent(analysis.delta.reads, lang),
      bad: analysis.delta.reads < 0,
    },
    {
      label: t(lang, 'Read-through', '阅读率'),
      value: formatPercent(analysis.periods.recent.read_rate, lang),
      delta: formatPp(analysis.delta.read_rate_pp, lang),
      bad: analysis.delta.read_rate_pp < 0,
    },
    {
      label: t(lang, 'Leads', '引流咨询'),
      value: formatCompact(analysis.periods.recent.leads, lang),
      delta: formatDeltaPercent(analysis.delta.leads, lang),
      bad: analysis.delta.leads < 0,
    },
    {
      label: t(lang, 'Cost per lead', '单次咨询成本'),
      value: formatCurrency(analysis.periods.recent.cost_per_lead, lang),
      delta: formatDeltaPercent(analysis.delta.cost_per_lead, lang),
      bad: analysis.delta.cost_per_lead > 0,
    },
  ];

  return (
    <div className="report-page page-dark" data-dataset-source={analysis.meta.source}>
      <header className="report-topbar">
        <div className="report-top-left">
          <Brand lang={lang} />
          <span className="wb-slash" aria-hidden="true">/</span>
          <span className="wb-current">{t(lang, 'Report', '报告')}</span>
        </div>
        <div className="report-top-right">
          <a className="report-back" href="#/workbench">
            {t(lang, '← Workbench', '← 工作台')}
          </a>
          <a className="report-guide-link" href="#/guide">
            {t(lang, 'How to use', '怎么用')}
          </a>
          <LanguageToggle />
        </div>
      </header>

      <main className="report-stage" id="main-content" tabIndex={-1}>
        <div className="report-toolbar">
          <div className="report-toolbar-status">
            <span className="report-status-dot" aria-hidden="true" />
            <span>
              {edited
                ? t(lang, 'Edited by you', '已由你改写')
                : t(lang, 'AI draft · editable', 'AI 草稿 · 可编辑')}
            </span>
            <span className="report-toolbar-sep" aria-hidden="true">·</span>
            <span>
              {selected.length}/{analysis.insights.length}{' '}
              {t(lang, 'findings in report', '条发现写入报告')}
            </span>
          </div>
          <div className="report-actions">
            <button
              type="button"
              className={`toolbar-button${editing ? ' is-active' : ''}`}
              aria-pressed={editing}
              onClick={() => setEditing((value) => !value)}
            >
              {editing ? t(lang, 'Done', '完成') : t(lang, 'Edit', '编辑')}
            </button>
            <button type="button" className="toolbar-button" onClick={exportMarkdown}>
              {t(lang, 'Export .md', '导出 .md')}
            </button>
            <button type="button" className="toolbar-button" onClick={() => window.print()}>
              {t(lang, 'Print', '打印')}
            </button>
          </div>
        </div>

        <GuideNote
          className="report-guide-note"
          title={t(lang, 'How do I use this report?', '这份报告怎么用？')}
          items={reportGuide}
        />

        {selected.length === 0 ? (
          <section className="report-empty">
            <p className="micro">{t(lang, 'The report is waiting.', '报告还在等你的判断。')}</p>
            <h1>{t(lang, 'No findings in the report yet.', '还没有写入任何发现。')}</h1>
            <p>
              {t(
                lang,
                'Go back to the workbench, press “Add to report” on the findings you trust, then return here.',
                '回到工作台，在需要的发现上点“写入报告”，再回到这里。报告只包含你写入的内容。',
              )}
            </p>
            <a className="empty-link" href="#/workbench">
              {t(lang, 'Back to the workbench', '返回工作台')} →
            </a>
          </section>
        ) : (
          <article
            className={`report-paper paper-scope report-paper--${request.reportMode}`}
            data-report-mode={request.reportMode}
          >
            <header className="paper-masthead">
              <Brand lang={lang} />
              <span className="paper-masthead-note">
                {t(lang, 'Report', '报告')} · {tx(analysis.window.reportNote, lang)}
                {modeSuffix}
              </span>
            </header>

            <p className="paper-kicker">{tx(reportCopy.kicker, lang)}</p>
            {editing ? (
              <textarea
                ref={titleRef}
                className="paper-title-input"
                aria-label={t(lang, 'Report title', '报告标题')}
                value={draftTitle}
                rows={2}
                onChange={(event) => setDraftTitle(event.target.value)}
              />
            ) : (
              <h1 className="paper-title">{draftTitle}</h1>
            )}
            {editing ? (
              <textarea
                ref={standfirstRef}
                className="paper-standfirst-input"
                aria-label={t(lang, 'Report summary', '报告摘要')}
                value={draftStandfirst}
                rows={3}
                onChange={(event) => setDraftStandfirst(event.target.value)}
              />
            ) : (
              <p className="paper-standfirst">{draftStandfirst}</p>
            )}

            <dl className="paper-facts">
              {facts.map((fact) => (
                <div key={fact.label}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                  <span className={fact.bad ? 'fact-delta is-bad' : 'fact-delta'}>
                    {fact.delta}
                  </span>
                </div>
              ))}
            </dl>

            <div className="paper-sections">
              {selected.map((insight) => {
                const evidence =
                  request.evidenceMode === 'headline'
                    ? insight.evidence.slice(0, 1)
                    : insight.evidence;
                const caveat = (
                  <p className="paper-caveat">{tx(insight.caveat, lang)}</p>
                );
                return (
                  <section className="paper-finding" key={insight.id}>
                    <div className="paper-finding-top">
                      <span className="paper-finding-index">{insight.index}</span>
                      <span className="paper-finding-type">{tx(insight.typeLabel, lang)}</span>
                      <span className="paper-finding-strength">
              {t(lang, 'Confidence', '可信度')} · {tx(insight.strength, lang)}
                      </span>
                    </div>
                    <h2>{tx(insight.title, lang)}</h2>
                    <p className="paper-finding-summary">{tx(insight.summary, lang)}</p>
                    {request.evidenceMode === 'caveat' && caveat}
                    <div className={`paper-finding-body${showCharts ? '' : ' is-text-only'}`}>
                      <dl className="paper-evidence">
                        {evidence.map((item) => (
                          <div key={item.label.en}>
                            <dt>{tx(item.label, lang)}</dt>
                            <dd>{tx(item.value, lang)}</dd>
                          </div>
                        ))}
                      </dl>
                      {showCharts && (
                        <figure className="paper-figure">
                          <InsightChart id={insight.id} lang={lang} analysis={analysis} />
                        </figure>
                      )}
                    </div>
                    {request.evidenceMode !== 'caveat' && caveat}
                  </section>
                );
              })}
            </div>

            <section className="paper-next">
              <p className="paper-section-label">{t(lang, 'What to check next', '下一步')}</p>
              <ol>
                {selected.map((insight) => (
                  <li key={insight.id}>
                    <span className="next-type">{tx(insight.typeLabel, lang)}</span>
                    <span>{tx(insight.action, lang)}</span>
                  </li>
                ))}
              </ol>
            </section>

            {showClosing && (
              <blockquote className="paper-closing">{tx(reportCopy.closing, lang)}</blockquote>
            )}

            <footer className="paper-footer">
              {showMethod && <p>{tx(reportCopy.method, lang)}</p>}
              <p className="paper-source">{tx(reportCopy.source, lang)}</p>
              <p className="paper-prototype">
                {analysis.meta.source === 'sample'
                  ? t(
                      lang,
                      'Design draft · fixed sample · not a production analysis',
                      '设计稿 · 固定样本 · 非生产环境分析',
                    )
                  : t(
                      lang,
                      'Design draft · uploaded CSV · not a production analysis',
                      '设计稿 · 上传 CSV · 非生产环境分析',
                    )}
              </p>
            </footer>
          </article>
        )}
      </main>
    </div>
  );
}
