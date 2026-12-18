import { useMemo, useState } from 'react';
import { buildAnalysis } from '../lib/analysis';
import { defaultRequest } from '../lib/configurator';
import { sampleDataset } from '../lib/dataset';
import { formatInteger } from '../lib/format';
import { contentLabels } from '../lib/sample';
import { t, tx, useLanguage } from '../lib/i18n';
import '../styles/example-finding.css';

export default function ExampleFindingPreview({ onStartSample }: { onStartSample: () => void }) {
  const { lang } = useLanguage();
  const [explainOpen, setExplainOpen] = useState(false);
  const analysis = useMemo(
    () =>
      buildAnalysis({
        windowId: defaultRequest.windowId,
        skills: defaultRequest.skills,
        dataset: sampleDataset,
      }),
    [],
  );
  const driver = analysis.by_content.find(
    (row) => row.label === analysis.highlights.driverContent,
  );
  const totalChange = analysis.periods.recent.leads - analysis.periods.previous.leads;
  const isDecline = totalChange < 0 && driver !== undefined && driver.change < 0;
  const share = isDecline ? (driver.change / totalChange) * 100 : null;
  const shareText = share === null ? '' : `${share.toFixed(1)}%`;
  const driverName = driver
    ? tx(contentLabels[driver.label] ?? { en: driver.label, zh: driver.label }, lang)
    : '';
  const reduction = driver ? formatInteger(Math.abs(driver.change), lang) : '';
  const previousValue = driver ? formatInteger(driver.previous, lang) : '';
  const recentValue = driver ? formatInteger(driver.recent, lang) : '';
  const total = formatInteger(Math.abs(totalChange), lang);
  const recentCount = analysis.window.recentCount;
  const previousCount = analysis.window.previousCount;
  const hasDecline = isDecline && share !== null;
  const inlineSpace = lang === 'zh' ? '' : ' ';

  const sortedRows = [...analysis.by_content].sort(
    (a, b) => Math.abs(b.change) - Math.abs(a.change),
  );
  const maxAbs = Math.max(1, ...sortedRows.map((row) => Math.abs(row.change)));
  const maxDecline = Math.max(0, ...sortedRows.map((row) => Math.max(0, -row.change)));
  const maxGrowth = Math.max(0, ...sortedRows.map((row) => Math.max(0, row.change)));
  const mixed = maxDecline > 0 && maxGrowth > 0;
  const zeroPercent = mixed ? 50 : maxDecline > 0 ? 100 : 0;
  const spanPercent = mixed ? 50 : 100;
  const anyGrowth = maxGrowth > 0;

  let shareWord = '';
  if (share !== null) {
    if (Math.abs(share - 200 / 3) < 0.8) shareWord = t(lang, 'two-thirds', '三分之二');
    else if (Math.abs(share - 50) < 0.8) shareWord = t(lang, 'half', '一半');
    else if (Math.abs(share - 100 / 3) < 0.8) shareWord = t(lang, 'one-third', '三分之一');
    else shareWord = `${share.toFixed(1)}%`;
  }

  const breakdownQuestion = anyGrowth
    ? t(
        lang,
        `How did lead volume for each content type change from the prior ${previousCount} weeks?`,
        `各类内容的咨询量比前 ${previousCount} 周变化了多少？`,
      )
    : t(
        lang,
        `How many fewer leads did each content type get than in the prior ${previousCount} weeks?`,
        `各类内容的咨询量比前 ${previousCount} 周少了多少？`,
      );

  return (
    <section className="finding-preview" id="example-finding-preview" aria-labelledby="example-finding-title">
      <div className="finding-card">
        <div className="finding-card-top">
          <p className="finding-eyebrow">
            {t(lang, 'Weekly report analysis example · built-in simulated data', '周报分析示例 · 内置模拟数据')}
          </p>
          <p className="finding-period">
            {t(
              lang,
              `Recent ${recentCount} weeks vs prior ${previousCount} weeks`,
              `最近 ${recentCount} 周 vs 前 ${previousCount} 周`,
            )}
          </p>
        </div>

        {hasDecline ? (
          <>
            <h2 id="example-finding-title">
              {t(lang, 'Lead volume is down. Which content type should we look at first?', '咨询量少了，先查哪类内容？')}
            </h2>
            <p className="finding-answer">
              <strong>{t(lang, `Start with ${driverName}.`, `先查${driverName}。`)}</strong>{inlineSpace}
              {t(
                lang,
                `In the latest ${recentCount} weeks, all content types together lost ${total} leads. ${driverName} accounted for ${reduction}, about ${shareWord} of the total decline.`,
                `最近 ${recentCount} 周，所有内容合计少了 ${total} 条咨询，其中${driverName}少了 ${reduction} 条，约占总降幅的${shareWord}。`,
              )}
            </p>
          </>
        ) : (
          <>
            <h2 id="example-finding-title">
              {t(lang, 'This sample has no net lead decline.', '这份样本没有咨询净下降。')}
            </h2>
            <p className="finding-answer">
              {t(
                lang,
                'Compare the actual direction of change for each content type below, then open the workbench to inspect the period.',
                '下面按实际方向比较各内容类型的变化；完整数值可在工作台查看。',
              )}
            </p>
          </>
        )}

        <figure className="finding-breakdown" aria-labelledby="finding-breakdown-question">
          <figcaption className="finding-breakdown-head">
            <span id="finding-breakdown-question">{breakdownQuestion}</span>
            <span className="finding-breakdown-scale">
              {t(lang, 'Shared scale · leads', '同一刻度 · 单位：条')}
            </span>
          </figcaption>
          <ul className="finding-bars">
            {sortedRows.map((row) => {
              const amount = formatInteger(Math.abs(row.change), lang);
              const label = tx(contentLabels[row.label] ?? { en: row.label, zh: row.label }, lang);
              const kind = row.change < 0 ? 'down' : row.change > 0 ? 'up' : 'flat';
              const width = (Math.abs(row.change) / maxAbs) * spanPercent;
              const left = row.change < 0 ? zeroPercent - width : zeroPercent;
              const valueText =
                row.change < 0
                  ? t(lang, `Down ${amount} leads`, `减少 ${amount} 条`)
                  : row.change > 0
                    ? t(lang, `Up ${amount} leads`, `增加 ${amount} 条`)
                    : t(lang, '0 leads · no change', '0 条 · 持平');
              return (
                <li className={`finding-bar-row finding-bar-row--${kind}`} key={row.label}>
                  <span className="finding-bar-label">{label}</span>
                  <span className="finding-bar-track" aria-hidden="true">
                    {row.change !== 0 && (
                      <span
                        className={`finding-bar finding-bar--${kind}`}
                        style={{ left: `${left}%`, width: `${width}%` }}
                      />
                    )}
                    <span className="finding-bar-zero" style={{ left: `${zeroPercent}%` }} />
                  </span>
                  <span className="finding-bar-value">{valueText}</span>
                </li>
              );
            })}
          </ul>
        </figure>

        {hasDecline && (
          <>
            <p className="finding-next">
              <strong>{t(lang, 'Next step:', '下一步：')}</strong>{inlineSpace}
              {t(
                lang,
                `Split ${driverName} by channel to see where the lost leads came from. For now this only locates the decline; it cannot show that ${driverName} content itself caused it.`,
                `把${driverName}按渠道拆开，看减少的咨询主要来自哪里。现在只能定位降幅，不能断定是${driverName}内容本身出了问题。`,
              )}
            </p>

            <div className="finding-disclosure">
              <button
                type="button"
                className="finding-check"
                aria-expanded={explainOpen}
                aria-controls="finding-share-formula"
                onClick={() => setExplainOpen((value) => !value)}
              >
                {explainOpen
                  ? t(lang, 'Hide the calculation ↑', '收起计算过程 ↑')
                  : t(lang, `See how ${driverName}’s decline share is calculated`, `查看${driverName}降幅占比怎么算`)}
              </button>
              <div className="finding-formula-panel" id="finding-share-formula" hidden={!explainOpen}>
                <p className="finding-formula-line">
                  {t(
                    lang,
                    `Prior ${previousCount} weeks · ${driverName} leads: ${previousValue} − recent ${recentCount} weeks: ${recentValue} = ${reduction} fewer;`,
                    `前 ${previousCount} 周${driverName}咨询 ${previousValue} 条 − 最近 ${recentCount} 周 ${recentValue} 条 = 少了 ${reduction} 条；`,
                  )}
                </p>
                <p className="finding-formula-line">
                  {t(
                    lang,
                    `${driverName} lost ${reduction} leads ÷ all content net decrease ${total} leads ≈ ${shareText}.`,
                    `${driverName}少了 ${reduction} 条 ÷ 全部内容净减少 ${total} 条 ≈ ${shareText}。`,
                  )}
                </p>
                <button type="button" className="finding-workbench-link" onClick={onStartSample}>
                  {t(lang, 'Open the workbench to analyse this sample yourself →', '进入工作台，用这份示例自己分析 →')}
                </button>
              </div>
            </div>
          </>
        )}

        <p className="finding-source">
          {t(
            lang,
            'Data source: built-in simulated data (synthetic sample; recalculable in the workbench).',
            '数据来源：内置模拟数据（合成样本，可在工作台复算）。',
          )}
        </p>
      </div>
    </section>
  );
}
