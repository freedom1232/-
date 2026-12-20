import type { Analysis } from '../lib/analysis';
import { anomalySensitivityLabel } from '../lib/configurator';
import type { Dataset } from '../lib/dataset';
import { formatInteger } from '../lib/format';
import type { Bi } from '../lib/i18n';
import { t, tx, useLanguage } from '../lib/i18n';
import { channelLabels, contentLabels, type Insight } from '../lib/sample';

type Audit = { dates: Bi; filters: Bi; definition: Bi; exact: Bi; formula: Bi; rows: Bi };

function pct(value: number) {
  return Number.isFinite(value) ? `${(value * 100).toFixed(4)}%` : '不可计算（分母为 0）';
}

function pctPoints(value: number) {
  return Number.isFinite(value) ? value.toFixed(4) : '不可计算';
}

function labelOf(
  value: string,
  labels: Record<string, Bi>,
  lang: 'en' | 'zh',
) {
  return tx(labels[value] ?? { en: value, zh: value }, lang);
}

export default function InsightAudit({
  insight,
  analysis,
  dataset,
}: {
  insight: Insight;
  analysis: Analysis;
  dataset: Dataset;
}) {
  const { lang } = useLanguage();
  const recentWeeks = new Set(analysis.window.recentWeeks);
  const previousWeeks = new Set(analysis.window.previousWeeks);
  const scopeWeeks = new Set(analysis.window.scopeWeeks);
  const recentRows = dataset.rows.filter((row) => recentWeeks.has(row.week));
  const previousRows = dataset.rows.filter((row) => previousWeeks.has(row.week));
  const scopeRows = dataset.rows.filter((row) => scopeWeeks.has(row.week));
  const weeklyDate = new Map(analysis.weekly.map((point) => [point.week, point.date]));
  const dateOf = (week: number) => weeklyDate.get(week) ?? `week-${week}`;
  const range = (weeks: number[]) =>
    weeks.length === 0
      ? '—'
      : `${dateOf(Math.min(...weeks))} → ${dateOf(Math.max(...weeks))}`;
  const recent = analysis.periods.recent;
  const previous = analysis.periods.previous;
  const source =
    dataset.source === 'sample'
      ? t(lang, 'Synthetic sample', '合成样本')
      : t(lang, 'Uploaded CSV', '上传的 CSV');
  const windowLabel = tx(analysis.window.label, lang);
  const windowDates = t(
    lang,
    `Prior ${analysis.window.previousCount} weeks: ${range(analysis.window.previousWeeks)}; latest ${analysis.window.recentCount} weeks: ${range(analysis.window.recentWeeks)}`,
    `前 ${analysis.window.previousCount} 周：${range(analysis.window.previousWeeks)}；最近 ${analysis.window.recentCount} 周：${range(analysis.window.recentWeeks)}`,
  );

  let audit: Audit;
  if (insight.id === 'trend') {
    const delta = (recent.read_rate - previous.read_rate) * 100;
    audit = {
      dates: { en: windowDates, zh: windowDates },
      filters: {
        en: `${source} · all content types and channels · ${windowLabel}`,
        zh: `${source} · 全部内容类型与渠道 · ${windowLabel}`,
      },
      definition: {
        en: 'Read-through = reads ÷ impressions. Change = recent rate − prior rate, in percentage points.',
        zh: '阅读率 = 阅读量 ÷ 曝光量。变化 = 最近周期 − 前周期，单位是百分点。',
      },
      exact: {
        en: `Prior ${pct(previous.read_rate)} (${formatInteger(previous.reads, lang)} ÷ ${formatInteger(previous.impressions, lang)}); recent ${pct(recent.read_rate)} (${formatInteger(recent.reads, lang)} ÷ ${formatInteger(recent.impressions, lang)}).`,
        zh: `前段 ${pct(previous.read_rate)}（${formatInteger(previous.reads, lang)} ÷ ${formatInteger(previous.impressions, lang)}）；最近 ${pct(recent.read_rate)}（${formatInteger(recent.reads, lang)} ÷ ${formatInteger(recent.impressions, lang)}）。`,
      },
      formula: {
        en: `${pct(previous.read_rate)} − ${pct(recent.read_rate)} = ${pctPoints(delta)} percentage points.`,
        zh: `${pct(previous.read_rate)} − ${pct(recent.read_rate)} = ${pctPoints(delta)} 个百分点。`,
      },
      rows: {
        en: `${recentRows.length + previousRows.length} rows (${previousRows.length} prior + ${recentRows.length} recent); all rows in these two windows are included.`,
        zh: `纳入 ${recentRows.length + previousRows.length} 行（前段 ${previousRows.length} + 最近 ${recentRows.length}）；两个窗口内的全部行都参与计算。`,
      },
    };
  } else if (insight.id === 'driver') {
    const target = analysis.by_content.find((row) => row.label === analysis.highlights.driverContent);
    const name = target ? labelOf(target.label, contentLabels, lang) : t(lang, 'content type', '内容类型');
    const totalChange = recent.leads - previous.leads;
    const share = target && totalChange !== 0 ? (target.change / totalChange) * 100 : null;
    audit = {
      dates: { en: windowDates, zh: windowDates },
      filters: {
        en: `${source} · content type: ${name} · all channels · ${windowLabel}`,
        zh: `${source} · 内容类型：${name} · 全部渠道 · ${windowLabel}`,
      },
      definition: {
        en: 'Contribution share = that content type’s lead change ÷ total lead change. It describes the arithmetic of the change, not a cause.',
        zh: '贡献占比 = 该内容类型的咨询变化 ÷ 全部咨询净变化。它只描述变化的算术结构，不是原因。',
      },
      exact: target
        ? {
            en: `${name} leads: ${formatInteger(target.previous, lang)} → ${formatInteger(target.recent, lang)}; all leads: ${formatInteger(previous.leads, lang)} → ${formatInteger(recent.leads, lang)}.`,
            zh: `${name}咨询：${formatInteger(target.previous, lang)} → ${formatInteger(target.recent, lang)}；全部咨询：${formatInteger(previous.leads, lang)} → ${formatInteger(recent.leads, lang)}。`,
          }
        : { en: 'No driver group could be identified for this table.', zh: '这张表无法识别拆解变化的内容类型。' },
      formula: target && share !== null
        ? {
            en: `${formatInteger(Math.abs(target.change), lang)} ÷ ${formatInteger(Math.abs(totalChange), lang)} = ${share.toFixed(4)}% (not clipped at 100%).`,
            zh: `${formatInteger(Math.abs(target.change), lang)} ÷ ${formatInteger(Math.abs(totalChange), lang)} = ${share.toFixed(4)}%（超过 100% 也不截断）。`,
          }
        : { en: 'Not calculated: there is no net lead decline, or no group is available.', zh: '不计算：没有咨询净下降，或没有可用的内容类型。' },
      rows: target
        ? {
            en: `${scopeRows.filter((row) => row.contentType === target.label).length} rows in this content type across the two windows.`,
            zh: `纳入 ${scopeRows.filter((row) => row.contentType === target.label).length} 行（这两个窗口内该内容类型的全部行）。`,
          }
        : { en: '0 matching rows.', zh: '0 行匹配。' },
    };
  } else if (insight.id === 'anomaly') {
    const anomaly = analysis.anomaly;
    const name = labelOf(anomaly.contentType, contentLabels, lang);
    const channel = labelOf(anomaly.channel, channelLabels, lang);
    const sensitivity = anomalySensitivityLabel(analysis.anomalySensitivity);
    const verdictZh = anomaly.significant ? '达到门槛' : '未达到门槛';
    const verdictEn = anomaly.significant ? 'clears the bar' : 'under the bar';
    audit = {
      dates: {
        en: `${anomaly.weekly[0]?.date ?? '—'} → ${anomaly.weekly[anomaly.weekly.length - 1]?.date ?? '—'}`,
        zh: `${anomaly.weekly[0]?.date ?? '—'} → ${anomaly.weekly[anomaly.weekly.length - 1]?.date ?? '—'}`,
      },
      filters: {
        en: `${source} · content type: ${name} · channel: ${channel} · full ${anomaly.weeks}-week history · sensitivity: ${sensitivity.en}`,
        zh: `${source} · 内容类型：${name} · 渠道：${channel} · 完整 ${anomaly.weeks} 周历史 · 灵敏度：${sensitivity.zh}`,
      },
      definition: {
        en: `The week’s read-through for this content × channel segment = reads ÷ impressions. Baseline = median of the weekly read-through across the full history. A week counts as an anomaly at ${anomaly.thresholdPp} points or more from that median (${sensitivity.en.toLowerCase()} bar).`,
        zh: `该内容 × 渠道组合的周阅读率 = 阅读量 ÷ 曝光量。基准 = 完整历史中各周阅读率的中位数。偏离中位数 ${anomaly.thresholdPp} 个百分点及以上才算异常周（当前灵敏度：${sensitivity.zh}）。`,
      },
      exact: {
        en: `${anomaly.date}: ${pct(anomaly.rate)}; median ${pct(anomaly.median)}; gap ${pctPoints(anomaly.gap_pp)} percentage points — ${verdictEn} of ${anomaly.thresholdPp} points (${sensitivity.en.toLowerCase()}).`,
        zh: `${anomaly.date}：${pct(anomaly.rate)}；中位数 ${pct(anomaly.median)}；偏离 ${pctPoints(anomaly.gap_pp)} 个百分点，对 ${anomaly.thresholdPp} 个百分点门槛${verdictZh}（灵敏度：${sensitivity.zh}）。`,
      },
      formula: {
        en: `Weekly read-through = reads ÷ impressions. Gap = week rate − median rate. Anomaly = |gap| ≥ ${anomaly.thresholdPp} percentage points.`,
        zh: `周阅读率 = 阅读量 ÷ 曝光量；偏离 = 当周阅读率 − 中位数阅读率；异常 = |偏离| ≥ ${anomaly.thresholdPp} 个百分点。`,
      },
      rows: {
        en: `${dataset.rows.filter((row) => row.contentType === anomaly.contentType && row.channel === anomaly.channel).length} rows for this content × channel segment across the full history; ${anomaly.weekly.length} weekly points are compared.`,
        zh: `纳入完整历史中该内容 × 渠道组合的 ${dataset.rows.filter((row) => row.contentType === anomaly.contentType && row.channel === anomaly.channel).length} 行；比较了 ${anomaly.weekly.length} 个周点。`,
      },
    };
  } else if (insight.id === 'structure') {
    const channel = analysis.by_channel.find((row) => row.label === analysis.highlights.structureChannel);
    const name = channel ? labelOf(channel.label, channelLabels, lang) : t(lang, 'Channel', '渠道');
    audit = {
      dates: { en: windowDates, zh: windowDates },
      filters: {
        en: `${source} · channel: ${name} · all content types · ${windowLabel}`,
        zh: `${source} · 渠道：${name} · 全部内容类型 · ${windowLabel}`,
      },
      definition: {
        en: 'Channel leads = sum of leads for that channel. Lead share = channel leads ÷ all leads.',
        zh: '渠道咨询 = 该渠道引流咨询合计。咨询占比 = 该渠道咨询 ÷ 全部咨询。',
      },
      exact: channel
        ? {
            en: `${name} leads: ${formatInteger(channel.previous, lang)} → ${formatInteger(channel.recent, lang)}; recent share of leads: ${pct(channel.recent / recent.leads)}.`,
            zh: `${name}咨询：${formatInteger(channel.previous, lang)} → ${formatInteger(channel.recent, lang)}；近期咨询占比：${pct(channel.recent / recent.leads)}。`,
          }
        : { en: 'No growing channel could be identified for this table.', zh: '这张表无法识别增长渠道。' },
      formula: {
        en: `${channel ? formatInteger(channel.recent, lang) : '—'} ÷ ${formatInteger(recent.leads, lang)} = ${channel ? pct(channel.recent / recent.leads) : '—'}.`,
        zh: `${channel ? formatInteger(channel.recent, lang) : '—'} ÷ ${formatInteger(recent.leads, lang)} = ${channel ? pct(channel.recent / recent.leads) : '—'}。`,
      },
      rows: channel
        ? {
            en: `${scopeRows.filter((row) => row.channel === channel.label).length} rows in this channel across the two windows.`,
            zh: `纳入 ${scopeRows.filter((row) => row.channel === channel.label).length} 行（这两个窗口内该渠道的全部行）。`,
          }
        : { en: '0 matching rows.', zh: '0 行匹配。' },
    };
  } else {
    const delta = (recent.cost_per_lead - previous.cost_per_lead) * 100;
    audit = {
      dates: { en: windowDates, zh: windowDates },
      filters: {
        en: `${source} · all content types and channels · ${windowLabel}`,
        zh: `${source} · 全部内容类型与渠道 · ${windowLabel}`,
      },
      definition: {
        en: 'Cost per lead = spend ÷ leads. All channels are blended together in this figure.',
        zh: '单次咨询成本 = 投放花费 ÷ 引流咨询。这个数值混合了全部渠道。',
      },
      exact: {
        en: `Prior ¥${previous.cost_per_lead.toFixed(4)} (¥${previous.spend.toFixed(4)} ÷ ${formatInteger(previous.leads, lang)}); recent ¥${recent.cost_per_lead.toFixed(4)} (¥${recent.spend.toFixed(4)} ÷ ${formatInteger(recent.leads, lang)}).`,
        zh: `前段 ¥${previous.cost_per_lead.toFixed(4)}（¥${previous.spend.toFixed(4)} ÷ ${formatInteger(previous.leads, lang)}）；最近 ¥${recent.cost_per_lead.toFixed(4)}（¥${recent.spend.toFixed(4)} ÷ ${formatInteger(recent.leads, lang)}）。`,
      },
      formula: {
        en: `Cost per lead = spend ÷ leads. Recent − prior = ${delta.toFixed(4)}%.`,
        zh: `单次咨询成本 = 投放花费 ÷ 引流咨询。最近 − 前段 = ${delta.toFixed(4)}%。`,
      },
      rows: {
        en: `${scopeRows.length} rows across both windows; all are included and no missing measure is filled with zero.`,
        zh: `纳入两个窗口的全部 ${scopeRows.length} 行；没有把缺失的度量补成 0。`,
      },
    };
  }

  const labels: [Bi, Bi][] = [
    [{ en: 'Dates', zh: '实际日期' }, audit.dates],
    [{ en: 'Filters', zh: '筛选条件' }, audit.filters],
    [{ en: 'Definition', zh: '指标定义' }, audit.definition],
    [{ en: 'Exact values', zh: '精确值' }, audit.exact],
    [{ en: 'Formula', zh: '计算公式' }, audit.formula],
    [{ en: 'Rows included', zh: '纳入行数' }, audit.rows],
  ];

  return (
    <dl className="audit-grid">
      {labels.map(([label, value]) => (
        <div key={label.en}>
          <dt>{tx(label, lang)}</dt>
          <dd>{tx(value, lang)}</dd>
        </div>
      ))}
    </dl>
  );
}
