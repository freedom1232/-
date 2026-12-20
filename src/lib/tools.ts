import {
  buildBreakdown,
  type Analysis,
  type Dimension,
  type GroupRow,
} from './analysis';
import {
  anomalySensitivityIds,
  anomalySensitivityLabel,
  configSkillOrder,
  type AnalysisRequest,
  type AnomalySensitivity,
  type WindowId,
} from './configurator';
import type { Dataset } from './dataset';
import {
  formatCurrency,
  formatDeltaPercent,
  formatInteger,
  formatNumber,
  formatPercent,
  formatPp,
} from './format';
import { t, tx, type Bi, type Lang } from './i18n';
import {
  channelLabels,
  contentLabels,
  skillFilters,
  type Insight,
  type InsightType,
} from './sample';

export type ToolName =
  | 'get_dataset_summary'
  | 'get_period_totals'
  | 'breakdown_by'
  | 'find_anomaly'
  | 'list_findings'
  | 'explain_metric';

export type ToolReceipt = {
  tool: ToolName;
  args: Record<string, unknown>;
  summary: string;
};

export type ToolResult =
  | { ok: true; data: unknown; text: string; receipt: ToolReceipt }
  | { ok: false; error: string; receipt: ToolReceipt };

export type ToolContext = {
  dataset: Dataset;
  request: AnalysisRequest;
  analysis: Analysis;
  lang: Lang;
  /** Recompute the analysis for another window or anomaly bar. `build` resolves window ids internally. */
  build: (overrides: { windowId?: WindowId; sensitivity?: AnomalySensitivity }) => Analysis;
};

export type ToolDefinition = {
  name: ToolName;
  description: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, { type: 'string'; enum?: string[]; description: string }>;
    required?: string[];
    additionalProperties: false;
  };
};

/**
 * The tool surface is read-only and mirrors the numbers already shown on the
 * page: every value comes from `Analysis` (or, for the two extra measures, from
 * the same `groupTotals` pass in analysis.ts). Schemas are a plain JSON Schema
 * subset so they can be sent to OpenAI-compatible function calling as-is.
 */
export const toolDefinitions: ToolDefinition[] = [
  {
    name: 'get_dataset_summary',
    description:
      'Read-only summary of the loaded table: source, file, rows, weeks, date range and the dimension values.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'get_period_totals',
    description:
      'Totals and change for the compared windows: impressions, reads, engagement, leads, spend, read rate and cost per lead.',
    inputSchema: {
      type: 'object',
      properties: {
        windowId: {
          type: 'string',
          enum: ['review', 'full', 'latest'],
          description: 'Compare window. Omit to use the window the reader configured.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'breakdown_by',
    description:
      'Break one measure down by content type, channel or topic, comparing the recent window against the prior one.',
    inputSchema: {
      type: 'object',
      properties: {
        dimension: {
          type: 'string',
          enum: ['content', 'channel', 'topic'],
          description: 'Grouping dimension.',
        },
        metric: {
          type: 'string',
          enum: ['leads', 'reads', 'impressions'],
          description: 'Measure to group. Defaults to leads.',
        },
      },
      required: ['dimension'],
      additionalProperties: false,
    },
  },
  {
    name: 'find_anomaly',
    description:
      'Unusual-week check: which week, which content type and channel, the read-through gap against the full-history median, and whether it clears the threshold.',
    inputSchema: {
      type: 'object',
      properties: {
        sensitivity: {
          type: 'string',
          enum: ['standard', 'strict', 'major'],
          description: 'Threshold in percentage points off the median: standard 5, strict 10, major 20. Omit to use the current setting.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'list_findings',
    description:
      'The findings the analysis produced for the enabled questions (trend, driver, anomaly, structure, efficiency), with title, summary and strength.',
    inputSchema: {
      type: 'object',
      properties: {
        skill: {
          type: 'string',
          enum: [...configSkillOrder],
          description: 'Only list the finding of this question.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'explain_metric',
    description:
      'Definition, formula, unit and recent vs prior values of one metric used on the page.',
    inputSchema: {
      type: 'object',
      properties: {
        metric: {
          type: 'string',
          enum: [
            'impressions',
            'reads',
            'engagements',
            'leads',
            'spend',
            'read_rate',
            'engagement_rate',
            'cost_per_lead',
            'followers_per_1k_reads',
          ],
          description: 'Metric to explain.',
        },
      },
      required: ['metric'],
      additionalProperties: false,
    },
  },
];

class ToolInputError extends Error {}

type ToolOutput = { data: unknown; text: string; summary: string };
type ToolHandler = (args: Record<string, unknown>, ctx: ToolContext) => ToolOutput;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function expectObject(args: unknown): Record<string, unknown> {
  if (args === undefined || args === null) return {};
  if (!isRecord(args)) throw new ToolInputError('Arguments must be a JSON object.');
  return args;
}

function rejectUnknown(args: Record<string, unknown>, allowed: string[]) {
  for (const key of Object.keys(args)) {
    if (!allowed.includes(key)) throw new ToolInputError(`Unknown argument "${key}".`);
  }
}

function optionalEnum<T extends string>(
  args: Record<string, unknown>,
  key: string,
  allowed: readonly T[],
): T | undefined {
  const raw = args[key];
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw !== 'string' || !allowed.includes(raw as T)) {
    throw new ToolInputError(`Invalid "${key}": expected one of ${allowed.join(', ')}.`);
  }
  return raw as T;
}

function requiredEnum<T extends string>(
  args: Record<string, unknown>,
  key: string,
  allowed: readonly T[],
): T {
  const value = optionalEnum(args, key, allowed);
  if (value === undefined) throw new ToolInputError(`Missing required argument "${key}".`);
  return value;
}

function fixedLabel(label: Bi, raw: string, lang: Lang): string {
  return label[lang] ?? raw;
}

function lookupName(labels: Record<string, Bi>, raw: string, lang: Lang): string {
  const direct = labels[raw];
  if (direct) return fixedLabel(direct, raw, lang);
  const found = Object.values(labels).find((item) => item.en === raw || item.zh === raw);
  return found ? fixedLabel(found, raw, lang) : raw;
}

function contentName(raw: string, lang: Lang): string {
  return lookupName(contentLabels, raw, lang);
}

function channelName(raw: string, lang: Lang): string {
  return lookupName(channelLabels, raw, lang);
}

function groupName(dimension: Dimension, raw: string, lang: Lang): string {
  if (dimension === 'contentType') return contentName(raw, lang);
  if (dimension === 'channel') return channelName(raw, lang);
  return raw;
}

function signedCount(value: number, lang: Lang): string {
  const sign = value < 0 ? '−' : value > 0 ? '+' : '';
  return `${sign}${formatInteger(Math.abs(value), lang)}`;
}

function getDatasetSummary(args: Record<string, unknown>, ctx: ToolContext): ToolOutput {
  rejectUnknown(args, []);
  const { meta } = ctx.analysis;
  const { lang } = ctx;
  const data = {
    source: meta.source,
    file: meta.file,
    rows: meta.rows,
    weeks: meta.weeks,
    range: meta.range,
    startDate: meta.startDate,
    endDate: meta.endDate,
    contentTypes: meta.content_types,
    channels: meta.channels,
    topics: meta.topics,
    hasEngagements: meta.hasEngagements,
  };
  const dimensions = t(
    lang,
    `${meta.content_types.length} content types, ${meta.channels.length} channels and ${meta.topics.length} topics`,
    `${meta.content_types.length} 种内容类型、${meta.channels.length} 个渠道、${meta.topics.length} 个话题`,
  );
  const text = t(
    lang,
    `The table covers ${meta.weeks} weeks (${meta.range}) with ${formatInteger(meta.rows, lang)} rows, broken down by ${dimensions}.`,
    `这张表覆盖 ${meta.weeks} 周（${meta.range}），共 ${formatInteger(meta.rows, lang)} 行，按${dimensions}拆分。`,
  );
  return {
    data,
    text,
    summary: t(
      lang,
      `Data range: ${meta.weeks} weeks, ${meta.rows} rows, ${meta.channels.length} channels`,
      `数据范围：${meta.weeks} 周、${meta.rows} 行、${meta.channels.length} 个渠道`,
    ),
  };
}

function getPeriodTotals(args: Record<string, unknown>, ctx: ToolContext): ToolOutput {
  rejectUnknown(args, ['windowId']);
  const windowId = optionalEnum<WindowId>(args, 'windowId', ['review', 'full', 'latest']);
  const current = ctx.analysis;
  const analysis: Analysis =
    windowId && windowId !== current.window.id ? ctx.build({ windowId }) : current;
  const recent = analysis.periods.recent;
  const previous = analysis.periods.previous;
  const delta = analysis.delta;
  const { lang } = ctx;
  const label = tx(analysis.window.label, lang);
  const data = { windowId: analysis.window.id, recent, previous, delta };
  const text = t(
    lang,
    `Window "${label}": impressions ${formatInteger(recent.impressions, lang)} (${formatDeltaPercent(delta.impressions, lang)}), reads ${formatInteger(recent.reads, lang)} (${formatDeltaPercent(delta.reads, lang)}), read-through ${formatPercent(recent.read_rate, lang)} (${formatPp(delta.read_rate_pp, lang, 1)}), leads ${formatInteger(recent.leads, lang)} (${formatDeltaPercent(delta.leads, lang)}), cost per lead ${formatCurrency(recent.cost_per_lead, lang)} (${formatDeltaPercent(delta.cost_per_lead, lang)}).`,
    `口径「${label}」：曝光量 ${formatInteger(recent.impressions, lang)}（${formatDeltaPercent(delta.impressions, lang)}），阅读量 ${formatInteger(recent.reads, lang)}（${formatDeltaPercent(delta.reads, lang)}），阅读率 ${formatPercent(recent.read_rate, lang)}（${formatPp(delta.read_rate_pp, lang, 1)}），引流咨询 ${formatInteger(recent.leads, lang)}（${formatDeltaPercent(delta.leads, lang)}），单次咨询成本 ${formatCurrency(recent.cost_per_lead, lang)}（${formatDeltaPercent(delta.cost_per_lead, lang)}）。`,
  );
  return {
    data,
    text,
    summary: t(
      lang,
      `Window ${label}: impressions, reads, read-through, leads, cost per lead`,
      `口径「${label}」：曝光、阅读、阅读率、引流咨询、单次咨询成本`,
    ),
  };
}

function breakdownBy(args: Record<string, unknown>, ctx: ToolContext): ToolOutput {
  rejectUnknown(args, ['dimension', 'metric']);
  const dimension = requiredEnum(args, 'dimension', ['content', 'channel', 'topic'] as const);
  const metric =
    optionalEnum(args, 'metric', ['leads', 'reads', 'impressions'] as const) ?? 'leads';
  const { analysis, dataset, lang } = ctx;
  const dimensionKey: Dimension =
    dimension === 'content' ? 'contentType' : dimension === 'channel' ? 'channel' : 'topic';
  const fromAnalysis: Record<typeof dimension, GroupRow[]> = {
    content: analysis.by_content,
    channel: analysis.by_channel,
    topic: analysis.by_topic,
  };
  const source =
    metric === 'leads'
      ? fromAnalysis[dimension]
      : buildBreakdown(
          dataset.rows,
          analysis.window.recentWeeks,
          analysis.window.previousWeeks,
          dimensionKey,
          metric,
        );
  const rows = [...source].sort((left, right) => Math.abs(right.change) - Math.abs(left.change));
  const metricLabel =
    metric === 'leads'
      ? t(lang, 'leads', '引流咨询')
      : metric === 'reads'
        ? t(lang, 'reads', '阅读量')
        : t(lang, 'impressions', '曝光量');
  const dimensionLabel =
    dimension === 'content'
      ? t(lang, 'content type', '内容类型')
      : dimension === 'channel'
        ? t(lang, 'channel', '渠道')
        : t(lang, 'topic', '话题');
  const data = { dimension, metric, windowId: analysis.window.id, rows };
  const top = rows[0];
  if (!top) {
    return {
      data,
      text: t(
        lang,
        `No ${dimensionLabel} values are available in this window.`,
        `这个窗口里没有可拆分的${dimensionLabel}数据。`,
      ),
      summary: t(lang, `Breakdown by ${dimensionLabel}: no rows`, `按${dimensionLabel}拆分：没有可用数据`),
    };
  }
  const name = groupName(dimensionKey, top.label, lang);
  const share = formatPercent(top.share_of_change, lang);
  const text = t(
    lang,
    `By ${dimensionLabel}, the largest move in ${metricLabel} is ${name}: ${formatInteger(top.previous, lang)} → ${formatInteger(top.recent, lang)} (${signedCount(top.change, lang)}), ${share} of the total change.`,
    `按${dimensionLabel}拆分${metricLabel}：变化最大的是${name}，前段 ${formatInteger(top.previous, lang)} → 近期 ${formatInteger(top.recent, lang)}（${signedCount(top.change, lang)}），占总变化的 ${share}。`,
  );
  return {
    data,
    text,
    summary: t(
      lang,
      `Breakdown by ${dimensionLabel} (${metricLabel}): ${rows.length} rows, largest move ${name} ${signedCount(top.change, lang)}`,
      `按${dimensionLabel}拆分${metricLabel}：${rows.length} 行，变化最大 ${name} ${signedCount(top.change, lang)}`,
    ),
  };
}

function findAnomaly(args: Record<string, unknown>, ctx: ToolContext): ToolOutput {
  rejectUnknown(args, ['sensitivity']);
  const requested = optionalEnum<AnomalySensitivity>(args, 'sensitivity', anomalySensitivityIds);
  const current = ctx.analysis;
  const sensitivity = requested ?? current.anomalySensitivity;
  const analysis: Analysis =
    sensitivity !== current.anomalySensitivity ? ctx.build({ sensitivity }) : current;
  const anomaly = analysis.anomaly;
  const { lang } = ctx;
  const bar = anomalySensitivityLabel(sensitivity);
  const content = contentName(anomaly.contentType, lang);
  const channel = channelName(anomaly.channel, lang);
  const gap = formatNumber(Math.abs(anomaly.gap_pp), lang, 1);
  const below = anomaly.rate < anomaly.median;
  const rate = formatPercent(anomaly.rate, lang);
  const median = formatPercent(anomaly.median, lang);
  const data = {
    sensitivity,
    thresholdPp: anomaly.thresholdPp,
    significant: anomaly.significant,
    date: anomaly.date,
    rate: anomaly.rate,
    median: anomaly.median,
    gap_pp: anomaly.gap_pp,
    contentType: anomaly.contentType,
    channel: anomaly.channel,
    weeks: anomaly.weeks,
  };
  const text = anomaly.significant
    ? t(
        lang,
        `The week of ${anomaly.date} is the most unusual one: ${content} read-through on ${channel} was ${rate}, ${gap} points ${below ? 'below' : 'above'} its ${anomaly.weeks}-week median of ${median} — past the ${bar.en} bar of ${anomaly.thresholdPp} points.`,
        `${anomaly.date} 当周最异常：${channel}渠道里${content}的阅读率为 ${rate}，比 ${anomaly.weeks} 周中位数 ${median} ${below ? '低' : '高'} ${gap} 个百分点，超过「${bar.zh}」门槛 ${anomaly.thresholdPp} 个百分点。`,
      )
    : t(
        lang,
        `At the ${bar.en} bar of ${anomaly.thresholdPp} points, no week clears the threshold: the largest gap is the week of ${anomaly.date}, ${content} read-through on ${channel} ${gap} points ${below ? 'below' : 'above'} its ${anomaly.weeks}-week median of ${median}.`,
        `按「${bar.zh}」门槛（偏离中位数 ${anomaly.thresholdPp} 个百分点），没有一周超过 ${anomaly.thresholdPp} 个百分点的门槛：偏离最大的是 ${anomaly.date} 当周，${channel}渠道里${content}的阅读率比 ${anomaly.weeks} 周中位数${below ? '低' : '高'} ${gap} 个百分点。`,
      );
  return {
    data,
    text,
    summary: t(
      lang,
      `Anomaly check (${bar.en}, ${anomaly.thresholdPp} pp): ${anomaly.date}, gap ${gap} pp, ${anomaly.significant ? 'over the bar' : 'under the bar'}`,
      `异常检查（${bar.zh}，${anomaly.thresholdPp} 个百分点）：${anomaly.date} 偏离 ${gap} 个百分点，${anomaly.significant ? '达标' : '未达门槛'}`,
    ),
  };
}

function listFindings(args: Record<string, unknown>, ctx: ToolContext): ToolOutput {
  rejectUnknown(args, ['skill']);
  const skill = optionalEnum<InsightType>(args, 'skill', configSkillOrder);
  const { analysis, lang } = ctx;
  const enabled: Insight[] = analysis.insights;
  const selected = skill ? enabled.filter((insight) => insight.id === skill) : enabled;
  const data = {
    skill: skill ?? null,
    findings: selected.map((insight) => ({
      id: insight.id,
      index: insight.index,
      typeLabel: tx(insight.typeLabel, lang),
      title: tx(insight.title, lang),
      summary: tx(insight.summary, lang),
      strength: tx(insight.strength, lang),
    })),
  };
  const skillLabel = skill
    ? tx(skillFilters.find((item) => item.id === skill)?.label ?? { en: skill, zh: skill }, lang)
    : '';
  let text: string;
  if (selected.length === 0) {
    text = skill
      ? t(
          lang,
          `The "${skillLabel}" question is not enabled in this run, so there is no finding for it.`,
          `「${skillLabel}」这个问题当前没有启用，所以没有对应的发现。`,
        )
      : t(lang, 'No findings were produced for the enabled questions.', '当前启用的分析问题没有生成任何发现。');
  } else {
    const lines = selected.map((insight, index) => `${index + 1}. ${tx(insight.title, lang)}`);
    const head = skill
      ? t(lang, `Findings for "${skillLabel}":`, `「${skillLabel}」的发现：`)
      : t(lang, `There are ${selected.length} findings:`, `当前有 ${selected.length} 条发现：`);
    text = `${head}\n${lines.join('\n')}`;
  }
  return {
    data,
    text,
    summary: t(
      lang,
      `Findings: ${selected.length} listed${skill ? ` (${skillLabel} only)` : ''}`,
      `发现列表：${selected.length} 条${skill ? `（只看「${skillLabel}」）` : ''}`,
    ),
  };
}

type MetricId =
  | 'impressions'
  | 'reads'
  | 'engagements'
  | 'leads'
  | 'spend'
  | 'read_rate'
  | 'engagement_rate'
  | 'cost_per_lead'
  | 'followers_per_1k_reads';

const metricIds: MetricId[] = [
  'impressions',
  'reads',
  'engagements',
  'leads',
  'spend',
  'read_rate',
  'engagement_rate',
  'cost_per_lead',
  'followers_per_1k_reads',
];

const metricDefinitions: Record<MetricId, { label: Bi; unit: string; definition: Bi }> = {
  impressions: {
    label: { en: 'Impressions', zh: '曝光量' },
    unit: 'count',
    definition: {
      en: 'Impressions = number of times content was shown, summed over every row in the window.',
      zh: '曝光量 = 内容被展示的次数，按窗口内每一行加总。',
    },
  },
  reads: {
    label: { en: 'Reads', zh: '阅读量' },
    unit: 'count',
    definition: {
      en: 'Reads = number of times content was read, summed over every row in the window.',
      zh: '阅读量 = 内容被阅读的次数，按窗口内每一行加总。',
    },
  },
  engagements: {
    label: { en: 'Engagements', zh: '互动量' },
    unit: 'count',
    definition: {
      en: 'Engagements = likes, comments and shares combined, summed over every row in the window.',
      zh: '互动量 = 点赞、评论、转发等互动合计，按窗口内每一行加总。',
    },
  },
  leads: {
    label: { en: 'Leads', zh: '引流咨询' },
    unit: 'count',
    definition: {
      en: 'Leads = enquiries attributed to the content, summed over every row in the window.',
      zh: '引流咨询 = 归因到内容的咨询数，按窗口内每一行加总。',
    },
  },
  spend: {
    label: { en: 'Spend', zh: '投放花费' },
    unit: 'CNY',
    definition: {
      en: 'Spend = media spend, summed over every row in the window.',
      zh: '投放花费 = 投放花费合计，按窗口内每一行加总。',
    },
  },
  read_rate: {
    label: { en: 'Read-through', zh: '阅读率' },
    unit: 'ratio (0–1), reported as a percent',
    definition: {
      en: 'Read-through = reads ÷ impressions. Change = recent rate − prior rate, in percentage points.',
      zh: '阅读率 = 阅读量 ÷ 曝光量。变化 = 最近周期 − 前周期，单位是百分点。',
    },
  },
  engagement_rate: {
    label: { en: 'Engagement rate', zh: '互动率' },
    unit: 'ratio (0–1), reported as a percent',
    definition: {
      en: 'Engagement rate = engagements ÷ reads. Change is reported in percentage points.',
      zh: '互动率 = 互动量 ÷ 阅读量。变化以百分点计。',
    },
  },
  cost_per_lead: {
    label: { en: 'Cost per lead', zh: '单次咨询成本' },
    unit: 'CNY per lead',
    definition: {
      en: 'Cost per lead = spend ÷ leads. All channels are blended together in this figure.',
      zh: '单次咨询成本 = 投放花费 ÷ 引流咨询。这个数值混合了全部渠道。',
    },
  },
  followers_per_1k_reads: {
    label: { en: 'New follows per 1,000 reads', zh: '每千次阅读新增关注' },
    unit: 'follows per 1,000 reads',
    definition: {
      en: 'New follows per 1,000 reads = followers ÷ reads × 1,000.',
      zh: '每千次阅读新增关注 = 新增关注 ÷ 阅读量 × 1,000。',
    },
  },
};

function metricValueText(metric: MetricId, value: number, lang: Lang): string {
  if (metric === 'spend' || metric === 'cost_per_lead') return formatCurrency(value, lang);
  if (metric === 'read_rate' || metric === 'engagement_rate') return formatPercent(value, lang);
  if (metric === 'followers_per_1k_reads') return formatNumber(value, lang, 1);
  return formatInteger(value, lang);
}

function explainMetric(args: Record<string, unknown>, ctx: ToolContext): ToolOutput {
  rejectUnknown(args, ['metric']);
  const metric = requiredEnum<MetricId>(args, 'metric', metricIds);
  const { analysis, lang } = ctx;
  const recent = analysis.periods.recent;
  const previous = analysis.periods.previous;
  const delta = analysis.delta;
  const definition = metricDefinitions[metric];
  const recentValue = recent[metric];
  const previousValue = previous[metric];
  let change: number;
  let deltaUnit: 'relative' | 'pp';
  if (metric === 'read_rate') {
    change = delta.read_rate_pp;
    deltaUnit = 'pp';
  } else if (metric === 'engagement_rate') {
    change = delta.engagement_rate_pp;
    deltaUnit = 'pp';
  } else if (metric === 'followers_per_1k_reads') {
    change = previousValue === 0 ? 0 : recentValue / previousValue - 1;
    deltaUnit = 'relative';
  } else {
    change = delta[metric];
    deltaUnit = 'relative';
  }
  const label = definition.label[lang];
  const text = definition.definition[lang];
  const data = {
    metric,
    label,
    unit: definition.unit,
    definition: text,
    recentValue,
    previousValue,
    delta: change,
    deltaUnit,
  };
  const changeText = deltaUnit === 'pp' ? formatPp(change, lang, 1) : formatDeltaPercent(change, lang);
  const body = t(
    lang,
    `${label}: ${text} Recent ${metricValueText(metric, recentValue, lang)}, prior ${metricValueText(metric, previousValue, lang)}, change ${changeText}.`,
    `${label}：${text}近期 ${metricValueText(metric, recentValue, lang)}，前段 ${metricValueText(metric, previousValue, lang)}，变化 ${changeText}。`,
  );
  return {
    data,
    text: body,
    summary: t(
      lang,
      `Metric ${label}: definition, formula and recent vs prior values`,
      `指标「${label}」：定义、公式与前段/近期值`,
    ),
  };
}

const handlers: Record<ToolName, ToolHandler> = {
  get_dataset_summary: getDatasetSummary,
  get_period_totals: getPeriodTotals,
  breakdown_by: breakdownBy,
  find_anomaly: findAnomaly,
  list_findings: listFindings,
  explain_metric: explainMetric,
};

export function runTool(name: string, args: unknown, ctx: ToolContext): ToolResult {
  const { lang } = ctx;
  const definition = toolDefinitions.find((item) => item.name === name);
  const record = isRecord(args) ? args : {};
  if (!definition) {
    return {
      ok: false,
      error: `Unknown tool "${name}".`,
      receipt: {
        tool: name as ToolName,
        args: record,
        summary: t(lang, `Unknown tool ${name}`, `未知工具 ${name}`),
      },
    };
  }
  try {
    const parsed = expectObject(args);
    const output = handlers[definition.name](parsed, ctx);
    return {
      ok: true,
      data: output.data,
      text: output.text,
      receipt: { tool: definition.name, args: parsed, summary: output.summary },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid arguments.';
    return {
      ok: false,
      error: message,
      receipt: {
        tool: definition.name,
        args: record,
        summary: t(lang, `Tool failed: ${message}`, `工具调用失败：${message}`),
      },
    };
  }
}
