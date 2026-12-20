import type { Analysis } from './analysis';
import type { DataRow, Dataset } from './dataset';
import {
  formatCompact,
  formatCurrency,
  formatCurrencyCompact,
  formatDay,
  formatInteger,
  formatPercent,
  formatPp,
} from './format';
import type { Bi, Lang } from './i18n';
import { channelLabels, contentLabels, type Insight } from './sample';

/**
 * A question the reader adds by hand. Unlike the five built-in lenses these
 * are not part of AnalysisRequest: they are answered locally from the current
 * window and dataset, then live alongside the regular findings.
 */
export type ManualQuestion = {
  id: string;
  text: string;
};

export type CustomInsight = Omit<Insight, 'id'> & {
  id: string;
  manualQuestion: string;
};

export type InsightLike = Insight | CustomInsight;

export function isCustomInsight(insight: InsightLike): insight is CustomInsight {
  return 'manualQuestion' in insight;
}

type Metric =
  | 'impressions'
  | 'reads'
  | 'engagements'
  | 'followers'
  | 'leads'
  | 'spend'
  | 'read_rate'
  | 'engagement_rate'
  | 'cost_per_lead';

type Dimension = 'contentType' | 'channel' | 'topic';
type Direction = 'up' | 'down' | 'absolute';
type MetricKind = 'count' | 'money' | 'rate';

type Totals = {
  impressions: number;
  reads: number;
  engagements: number;
  followers: number;
  leads: number;
  spend: number;
};

const COUNT_FIELDS = ['impressions', 'reads', 'engagements', 'followers', 'leads', 'spend'] as const;

const METRIC_RULES: { id: Metric; pattern: RegExp }[] = [
  { id: 'cost_per_lead', pattern: /单次咨询成本|获客成本|线索成本|咨询成本|cost\s*per\s*lead|\bcpl\b/i },
  { id: 'engagement_rate', pattern: /互动率|engagement\s*rate/i },
  { id: 'read_rate', pattern: /阅读率|read[\s-]*through|read\s*rate/i },
  { id: 'spend', pattern: /投放花费|投放|花费|预算|spend|budget/i },
  { id: 'impressions', pattern: /曝光量?|impressions?/i },
  { id: 'engagements', pattern: /互动量|互动数|互动次数|engagements?\b/i },
  { id: 'followers', pattern: /涨粉|粉丝|新增关注|关注者|followers?/i },
  { id: 'leads', pattern: /引流咨询|咨询|线索|leads?/i },
  { id: 'reads', pattern: /阅读量|阅读数|阅读|reads?\b|pageviews?/i },
];

const METRIC_LABEL: Record<Metric, Bi> = {
  impressions: { en: 'Impressions', zh: '曝光量' },
  reads: { en: 'Reads', zh: '阅读量' },
  engagements: { en: 'Engagements', zh: '互动量' },
  followers: { en: 'New followers', zh: '新增关注' },
  leads: { en: 'Leads', zh: '引流咨询' },
  spend: { en: 'Spend', zh: '投放花费' },
  read_rate: { en: 'Read-through', zh: '阅读率' },
  engagement_rate: { en: 'Engagement rate', zh: '互动率' },
  cost_per_lead: { en: 'Cost per lead', zh: '单次咨询成本' },
};

const METRIC_KIND: Record<Metric, MetricKind> = {
  impressions: 'count',
  reads: 'count',
  engagements: 'count',
  followers: 'count',
  leads: 'count',
  spend: 'money',
  read_rate: 'rate',
  engagement_rate: 'rate',
  cost_per_lead: 'money',
};

const DIMENSION_LABEL: Record<Dimension, { one: Bi; many: Bi }> = {
  channel: {
    one: { en: 'channel', zh: '渠道' },
    many: { en: 'channels', zh: '渠道' },
  },
  contentType: {
    one: { en: 'content type', zh: '内容类型' },
    many: { en: 'content types', zh: '内容类型' },
  },
  topic: {
    one: { en: 'topic', zh: '主题' },
    many: { en: 'topics', zh: '主题' },
  },
};

const DIMENSION_FIELD: Record<Dimension, keyof Pick<DataRow, 'channel' | 'contentType' | 'topic'>> = {
  channel: 'channel',
  contentType: 'contentType',
  topic: 'topic',
};

const TOP_WORDS = /最多|最高|最大|最好|最常|top|highest|most|largest|best/i;
const BOTTOM_WORDS = /最少|最低|最小|最差|bottom|lowest|fewest|least|worst/i;
const CHANGE_WORDS =
  /变化|变动|趋势|增长|增加|上升|上涨|涨|提升|改善|恶化|下降|减少|下滑|降低|降幅|跌幅|跌|change|changed|trend|grow|growth|increase|decrease|rise|rising|fall|fell|drop|decline|improve|worse/i;
const UP_WORDS = /增长|增加|上升|上涨|涨|提升|growth|grow|increase|rise|rising|went up/i;
const DOWN_WORDS = /下降|减少|下滑|降低|降幅|跌幅|跌|decline|decrease|drop|fall|fell|went down/i;
const ABSOLUTE_CHANGE_WORDS =
  /变化最大|波动最大|改变最大|变动最大|biggest change|largest change|most volatile/i;

function lowerFirst(value: string) {
  return value.charAt(0).toLowerCase() + value.slice(1);
}

function labelOf(
  map: Record<string, Bi>,
  raw: string,
  lang: Lang,
) {
  if (map[raw]) return map[raw][lang];
  return Object.values(map).find((item) => item.en === raw || item.zh === raw)?.[lang] ?? raw;
}

function groupLabel(dimension: Dimension, raw: string, lang: Lang) {
  if (dimension === 'channel') return labelOf(channelLabels, raw, lang);
  if (dimension === 'contentType') return labelOf(contentLabels, raw, lang);
  return raw;
}

function detectMetric(question: string): Metric | null {
  return METRIC_RULES.find((rule) => rule.pattern.test(question))?.id ?? null;
}

function detectDimension(question: string): Dimension | null {
  if (/渠道|来源|channel|source/i.test(question)) return 'channel';
  if (/内容类型|内容形式|内容品类|哪种内容|content\s*type|content\s*format|format/i.test(question)) {
    return 'contentType';
  }
  if (/主题|话题|topic|theme/i.test(question)) return 'topic';
  return null;
}

function blankTotals(): Totals {
  return { impressions: 0, reads: 0, engagements: 0, followers: 0, leads: 0, spend: 0 };
}

function addRow(totals: Totals, row: DataRow) {
  for (const field of COUNT_FIELDS) totals[field] += row[field];
}

function totalsOf(period: {
  impressions: number;
  reads: number;
  engagements: number;
  followers: number;
  leads: number;
  spend: number;
}): Totals {
  return {
    impressions: period.impressions,
    reads: period.reads,
    engagements: period.engagements,
    followers: period.followers,
    leads: period.leads,
    spend: period.spend,
  };
}

function metricValue(totals: Totals, metric: Metric): number | null {
  switch (metric) {
    case 'impressions':
    case 'reads':
    case 'engagements':
    case 'followers':
    case 'leads':
    case 'spend':
      return totals[metric];
    case 'read_rate':
      return totals.impressions > 0 ? totals.reads / totals.impressions : null;
    case 'engagement_rate':
      return totals.reads > 0 ? totals.engagements / totals.reads : null;
    case 'cost_per_lead':
      return totals.leads > 0 ? totals.spend / totals.leads : null;
  }
}

function formatValue(metric: Metric, value: number, lang: Lang) {
  switch (metric) {
    case 'impressions':
      return formatCompact(value, lang, 1);
    case 'reads':
    case 'engagements':
    case 'followers':
    case 'leads':
      return formatInteger(value, lang);
    case 'spend':
      return formatCurrencyCompact(value, lang, 1);
    case 'read_rate':
    case 'engagement_rate':
      return formatPercent(value, lang, 1);
    case 'cost_per_lead':
      return formatCurrency(value, lang, 2);
  }
}

/** `change` is already expressed in the metric's unit: count, yuan, or percentage points. */
function formatChange(metric: Metric, change: number, lang: Lang) {
  if (Math.abs(change) < 0.0000001) return lang === 'zh' ? '持平' : 'flat';
  if (METRIC_KIND[metric] === 'rate') return formatPpText(change, lang);
  const sign = change > 0 ? '+' : '−';
  const magnitude = Math.abs(change);
  if (METRIC_KIND[metric] === 'money') return `${sign}${formatCurrency(magnitude, lang, 2)}`;
  if (metric === 'impressions') return `${sign}${formatCompact(magnitude, lang, 1)}`;
  return `${sign}${formatInteger(magnitude, lang)}`;
}

function formatPpText(value: number, lang: Lang) {
  return lang === 'zh'
    ? formatPp(value, lang, 1).replace('个百分点', ' 个百分点')
    : formatPp(value, lang, 1);
}

function changeInMetric(metric: Metric, recent: number, previous: number) {
  return METRIC_KIND[metric] === 'rate'
    ? (recent - previous) * 100
    : recent - previous;
}

function dimensionTypeLabel(dimension: Dimension, change: boolean): Bi {
  const zh = DIMENSION_LABEL[dimension].one.zh;
  const en = DIMENSION_LABEL[dimension].one.en;
  return change
    ? { en: `Manual · ${en} change`, zh: `手动 · ${zh}变化` }
    : { en: `Manual · ${en} view`, zh: `手动 · ${zh}对比` };
}

function sharedCaveat(analysis: Analysis): Bi {
  return {
    en: `This manually added question compares the latest ${analysis.window.recentCount} weeks with the prior ${analysis.window.previousCount} weeks from the current CSV. It describes an association, not a cause.`,
    zh: `这个手动添加的问题比较当前 CSV 中最近 ${analysis.window.recentCount} 周与前 ${analysis.window.previousCount} 周。它只描述差异，不证明因果关系。`,
  };
}

function sharedAction(dimension: Dimension | null): Bi {
  if (!dimension) {
    return {
      en: 'Next check: walk through the weekly numerator and denominator and verify the source rows and field definitions before using this reading.',
      zh: '下一步核对：逐周拆分该指标的分子与分母，并核对原始行与字段口径后再使用这个读数。',
    };
  }
  const one = DIMENSION_LABEL[dimension].one;
  return {
    en: `Next check: open the source rows for this ${one.en} and confirm the measure definition, missing values and sample size.`,
    zh: `下一步核对：打开该${one.zh}对应的原始行，确认指标口径、缺失值和样本量。`,
  };
}

function buildRanking({
  analysis,
  dataset,
  metric,
  dimension,
  direction,
  order,
  question,
}: {
  analysis: Analysis;
  dataset: Dataset;
  metric: Metric;
  dimension: Dimension;
  direction: 'top' | 'bottom' | Direction;
  order: number;
  question: string;
}): CustomInsight | null {
  const recentWeeks = new Set(analysis.window.recentWeeks);
  const previousWeeks = new Set(analysis.window.previousWeeks);
  const field = DIMENSION_FIELD[dimension];
  const buckets = new Map<string, { recent: Totals; previous: Totals }>();
  for (const row of dataset.rows) {
    const inRecent = recentWeeks.has(row.week);
    const inPrevious = previousWeeks.has(row.week);
    if (!inRecent && !inPrevious) continue;
    const key = String(row[field]);
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { recent: blankTotals(), previous: blankTotals() };
      buckets.set(key, bucket);
    }
    addRow(inRecent ? bucket.recent : bucket.previous, row);
  }

  const isChange = direction !== 'top' && direction !== 'bottom';
  const rows = Array.from(buckets.entries())
    .map(([key, bucket]) => {
      const recent = metricValue(bucket.recent, metric);
      const previous = metricValue(bucket.previous, metric);
      return {
        key,
        recent,
        previous,
        change:
          recent !== null && previous !== null
            ? changeInMetric(metric, recent, previous)
            : null,
      };
    })
    .filter((row) => row.recent !== null && (!isChange || row.change !== null));
  if (rows.length === 0) return null;

  rows.sort((a, b) => {
    if (isChange) {
      const aDelta = a.change ?? 0;
      const bDelta = b.change ?? 0;
      if (direction === 'absolute') return Math.abs(bDelta) - Math.abs(aDelta);
      return direction === 'down' ? aDelta - bDelta : bDelta - aDelta;
    }
    return direction === 'top'
      ? (b.recent ?? 0) - (a.recent ?? 0)
      : (a.recent ?? 0) - (b.recent ?? 0);
  });
  const winner = rows[0];
  const count = rows.length;
  const recentCount = analysis.window.recentCount;
  const previousCount = analysis.window.previousCount;
  const valueZh = formatValue(metric, winner.recent ?? 0, 'zh');
  const valueEn = formatValue(metric, winner.recent ?? 0, 'en');
  const previousZh =
    winner.previous === null ? '—' : formatValue(metric, winner.previous, 'zh');
  const previousEn =
    winner.previous === null ? '—' : formatValue(metric, winner.previous, 'en');
  const changeZh = winner.change === null ? '—' : formatChange(metric, winner.change, 'zh');
  const changeEn = winner.change === null ? '—' : formatChange(metric, winner.change, 'en');
  const groupZh = groupLabel(dimension, winner.key, 'zh');
  const groupEn = groupLabel(dimension, winner.key, 'en');
  const dim = DIMENSION_LABEL[dimension];
  const metricLabel = METRIC_LABEL[metric];
  const kind = METRIC_KIND[metric];

  let title: Bi;
  let summary: Bi;
  if (isChange) {
    const changeZhLabel =
      direction === 'up' ? '增幅最大' : direction === 'down' ? '降幅最大' : '变化最大';
    const changeEnLabel =
      direction === 'up' ? 'increase' : direction === 'down' ? 'decline' : 'change';
    title = {
      en: `${groupEn} had the largest ${changeEnLabel} in ${lowerFirst(metricLabel.en)}: ${changeEn}.`,
      zh: `${groupZh}的${metricLabel.zh}${changeZhLabel}：${changeZh}。`,
    };
    summary = {
      en: `Comparing the latest ${recentCount} weeks with the prior ${previousCount}, ${groupEn}'s ${lowerFirst(metricLabel.en)} moved from ${previousEn} to ${valueEn} (${changeEn}), the largest ${changeEnLabel} across ${count} ${dim.many.en}.`,
      zh: `比较最近 ${recentCount} 周与前 ${previousCount} 周，${groupZh}的${metricLabel.zh}从 ${previousZh} 变为 ${valueZh}（${changeZh}），在 ${count} 个${dim.many.zh}中${changeZhLabel}。`,
    };
  } else {
    const high = direction === 'top';
    const rankZh = high ? (kind === 'count' ? '最多' : '最高') : kind === 'count' ? '最少' : '最低';
    const rankEn =
      kind === 'count'
        ? high
          ? 'most'
          : 'fewest'
        : high
          ? 'highest'
          : 'lowest';
    title = {
      en: `${groupEn} has the ${rankEn} ${lowerFirst(metricLabel.en)}: ${valueEn}.`,
      zh: `${groupZh}的${metricLabel.zh}${rankZh}：${valueZh}。`,
    };
    summary = {
      en: `Over the latest ${recentCount} weeks, across ${count} ${dim.many.en}, ${groupEn} has the ${rankEn} ${lowerFirst(metricLabel.en)} at ${valueEn}; the prior ${previousCount} weeks were ${previousEn} (${changeEn}).`,
      zh: `看最近 ${recentCount} 周，在 ${count} 个${dim.many.zh}中，${groupZh}的${metricLabel.zh}${rankZh}，为 ${valueZh}；前 ${previousCount} 周是 ${previousZh}（${changeZh}）。`,
    };
  }

  // On a level comparison the change is still useful evidence; on a change
  // question it is already in the title and summary.
  const evidence = [
    { label: dim.one, value: { en: groupEn, zh: groupZh } },
    { label: metricLabel, value: { en: valueEn, zh: valueZh } },
    { label: { en: 'Prior period', zh: '前段' }, value: { en: previousEn, zh: previousZh } },
    { label: { en: 'Change', zh: '变化' }, value: { en: changeEn, zh: changeZh } },
  ];

  return {
    id: createQuestion(question).id,
    index: `M${String(order + 1).padStart(2, '0')}`,
    typeLabel: dimensionTypeLabel(dimension, isChange),
    title,
    summary,
    evidence,
    action: sharedAction(dimension),
    caveat: sharedCaveat(analysis),
    strength: { en: 'Manual', zh: '手动' },
    manualQuestion: question,
  };
}

function buildOverall({
  analysis,
  metric,
  question,
  order,
}: {
  analysis: Analysis;
  metric: Metric;
  question: string;
  order: number;
}): CustomInsight | null {
  if (
    (metric === 'engagements' || metric === 'engagement_rate') &&
    !analysis.meta.hasEngagements
  ) {
    return null;
  }
  const recentTotals = totalsOf(analysis.periods.recent);
  const previousTotals = totalsOf(analysis.periods.previous);
  const recent = metricValue(recentTotals, metric);
  const previous = metricValue(previousTotals, metric);
  if (recent === null || previous === null) return null;
  const change = changeInMetric(metric, recent, previous);
  const valueZh = formatValue(metric, recent, 'zh');
  const valueEn = formatValue(metric, recent, 'en');
  const previousZh = formatValue(metric, previous, 'zh');
  const previousEn = formatValue(metric, previous, 'en');
  const changeZh = formatChange(metric, change, 'zh');
  const changeEn = formatChange(metric, change, 'en');
  const label = METRIC_LABEL[metric];
  const recentCount = analysis.window.recentCount;
  const previousCount = analysis.window.previousCount;
  return {
    id: createQuestion(question).id,
    index: `M${String(order + 1).padStart(2, '0')}`,
    typeLabel: { en: 'Manual · Metric change', zh: '手动 · 指标变化' },
    title: {
      en: `${label.en}: ${previousEn} → ${valueEn}.`,
      zh: `${label.zh}：${previousZh} → ${valueZh}。`,
    },
    summary: {
      en: `Comparing the latest ${recentCount} weeks with the prior ${previousCount}, ${lowerFirst(label.en)} moved from ${previousEn} to ${valueEn}, a change of ${changeEn}.`,
      zh: `比较最近 ${recentCount} 周与前 ${previousCount} 周，${label.zh}从 ${previousZh} 变为 ${valueZh}，变化 ${changeZh}。`,
    },
    evidence: [
      { label: { en: 'Recent period', zh: '最近一段' }, value: { en: valueEn, zh: valueZh } },
      { label: { en: 'Prior period', zh: '前段' }, value: { en: previousEn, zh: previousZh } },
      { label: { en: 'Change', zh: '变化' }, value: { en: changeEn, zh: changeZh } },
    ],
    action: sharedAction(null),
    caveat: sharedCaveat(analysis),
    strength: { en: 'Manual', zh: '手动' },
    manualQuestion: question,
  };
}

function buildAnomaly({
  analysis,
  question,
  order,
}: {
  analysis: Analysis;
  question: string;
  order: number;
}): CustomInsight {
  const anomaly = analysis.anomaly;
  const recentCount = analysis.window.recentCount;
  const previousCount = analysis.window.previousCount;
  const contentZh = labelOf(contentLabels, anomaly.contentType, 'zh');
  const contentEn = labelOf(contentLabels, anomaly.contentType, 'en');
  const channelZh = labelOf(channelLabels, anomaly.channel, 'zh');
  const channelEn = labelOf(channelLabels, anomaly.channel, 'en');
  const dayZh = formatDay(anomaly.date, 'zh');
  const dayEn = formatDay(anomaly.date, 'en');
  const rateZh = formatPercent(anomaly.rate, 'zh');
  const rateEn = formatPercent(anomaly.rate, 'en');
  const medianZh = formatPercent(anomaly.median, 'zh');
  const medianEn = formatPercent(anomaly.median, 'en');
  const gapZh = formatPpText(anomaly.gap_pp, 'zh');
  const gapEn = formatPpText(anomaly.gap_pp, 'en');
  const title: Bi = anomaly.significant
    ? {
        en: `One week stands out: ${contentEn} × ${channelEn} fell to ${rateEn}.`,
        zh: `单周异常：${contentZh} × ${channelZh}的阅读率降到 ${rateZh}。`,
      }
    : {
        en: `No week cleared the ${anomaly.thresholdPp}-point bar; the largest gap was ${rateEn}.`,
        zh: `没有一周超过 ${anomaly.thresholdPp} 个百分点的门槛；最大偏离是 ${rateZh}。`,
      };
  return {
    id: createQuestion(question).id,
    index: `M${String(order + 1).padStart(2, '0')}`,
    typeLabel: { en: 'Manual · Anomaly check', zh: '手动 · 异常检查' },
    title,
    summary: {
      en: `${dayEn}, ${contentEn} on ${channelEn} recorded ${rateEn} read-through against a ${medianEn} median (${gapEn}), ${anomaly.significant ? 'over' : 'below'} the ${anomaly.thresholdPp}-point bar.`,
      zh: `${dayZh}当周，${contentZh} × ${channelZh}的阅读率为 ${rateZh}，历史中位数是 ${medianZh}（${gapZh}），${anomaly.significant ? '超过' : '未达到'} ${anomaly.thresholdPp} 个百分点的门槛。`,
    },
    evidence: [
      { label: { en: 'Week', zh: '当周' }, value: { en: dayEn, zh: dayZh } },
      { label: { en: 'Read-through', zh: '阅读率' }, value: { en: rateEn, zh: rateZh } },
      { label: { en: 'Median', zh: '中位数' }, value: { en: medianEn, zh: medianZh } },
      { label: { en: 'Gap', zh: '偏离' }, value: { en: gapEn, zh: gapZh } },
    ],
    action: {
      en: 'Next check: open that week’s source rows, impressions, reads and tracking notes for this segment. A single week can be noise or a data issue.',
      zh: '下一步核对：打开那一周的原始行、曝光、阅读与埋点记录；单周变化可能是噪声，也可能是数据问题。',
    },
    caveat: {
      en: `The anomaly check scans the full ${analysis.meta.weeks}-week history and compares the latest ${recentCount} weeks with the prior ${previousCount}. It is a flag for checking, not proof of cause.`,
      zh: `异常检查使用完整 ${analysis.meta.weeks} 周历史，并比较最近 ${recentCount} 周与前 ${previousCount} 周。它只是核查提示，不能证明原因。`,
    },
    strength: {
      en: anomaly.significant ? 'Moderate' : 'Weak',
      zh: anomaly.significant ? '中' : '弱',
    },
    manualQuestion: question,
  };
}

/**
 * HashMap-friendly deterministic id for a reader's question. The same text
 * always yields the same finding id, so removing/re-adding keeps its place
 * in an adopted report set.
 */
export function createQuestion(text: string): ManualQuestion {
  const clean = text.replace(/\s+/g, ' ').trim();
  let hash = 2166136261;
  for (let index = 0; index < clean.length; index += 1) {
    hash ^= clean.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return { id: `custom-${(hash >>> 0).toString(36)}`, text: clean };
}

export function manualQuestionExamples(lang: Lang): string[] {
  return lang === 'zh'
    ? [
        '哪个渠道的引流咨询最多？',
        '哪个内容类型的阅读率最高？',
        '哪个主题的投放花费最多？',
        '阅读率最近怎么变化？',
        '哪一周最异常？',
      ]
    : [
        'Which channel has the most leads?',
        'Which content type has the highest read-through?',
        'Which topic has the highest spend?',
        'How did read-through change?',
        'Which week was the most unusual?',
      ];
}

export function buildCustomInsight({
  question,
  analysis,
  dataset,
  order,
}: {
  question: ManualQuestion;
  analysis: Analysis;
  dataset: Dataset;
  order: number;
}): CustomInsight | null {
  const text = question.text.trim();
  if (!text) return null;
  if (/哪一周|哪周|异常|anomal|outlier|which week|unusual|spike|dip|break the pattern/i.test(text)) {
    return buildAnomaly({ analysis, question: text, order });
  }
  const metric = detectMetric(text);
  const dimension = detectDimension(text);
  if (dimension) {
    const resolvedMetric = metric ?? 'leads';
    const wantsChange =
      ABSOLUTE_CHANGE_WORDS.test(text) ||
      (CHANGE_WORDS.test(text) &&
        (UP_WORDS.test(text) || DOWN_WORDS.test(text) || /变化最大|趋势/.test(text)));
    let direction: 'top' | 'bottom' | Direction;
    if (ABSOLUTE_CHANGE_WORDS.test(text)) direction = 'absolute';
    else if (wantsChange) direction = UP_WORDS.test(text) && !DOWN_WORDS.test(text) ? 'up' : 'down';
    else direction = BOTTOM_WORDS.test(text) && !TOP_WORDS.test(text) ? 'bottom' : 'top';
    return buildRanking({
      analysis,
      dataset,
      metric: resolvedMetric,
      dimension,
      direction,
      order,
      question: text,
    });
  }
  if (metric) return buildOverall({ analysis, metric, question: text, order });
  if (/趋势|走势|趋势如何|overall change|how did .* change/i.test(text)) {
    return buildOverall({ analysis, metric: 'read_rate', question: text, order });
  }
  return null;
}

export { METRIC_LABEL as customMetricLabels };
