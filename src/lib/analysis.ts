import type { Bi } from './i18n';
import {
  channelLabels,
  contentLabels,
  insights as presetInsights,
  report as presetReport,
  synthesis as presetSynthesis,
  type Insight,
  type InsightType,
} from './sample';
import {
  anomalySensitivityLabel,
  anomalyThresholdPp,
  getWindowOptions,
  type AnomalySensitivity,
  type WindowId,
} from './configurator';
import type { DataRow, Dataset, DatasetSource } from './dataset';
import {
  formatCompact,
  formatCurrency,
  formatCurrencyCompact,
  formatDay,
  formatDeltaPercent,
  formatInteger,
  formatNumber,
  formatPercent,
  formatPp,
  formatSignedPercent,
} from './format';
export type { DataRow } from './dataset';

export type PeriodTotals = {
  impressions: number;
  reads: number;
  engagements: number;
  followers: number;
  leads: number;
  spend: number;
  read_rate: number;
  engagement_rate: number;
  cost_per_lead: number;
  followers_per_1k_reads: number;
};

export type AnalysisDelta = {
  impressions: number;
  reads: number;
  engagements: number;
  leads: number;
  spend: number;
  read_rate_pp: number;
  engagement_rate_pp: number;
  cost_per_lead: number;
  followers: number;
};

export type AnalysisWeeklyPoint = {
  date: string;
  week: number;
  impressions: number;
  reads: number;
  engagements: number;
  leads: number;
  spend: number;
  read_rate: number;
  cost_per_lead: number;
};

export type GroupRow = {
  label: string;
  previous: number;
  recent: number;
  change: number;
  share_of_change: number;
};

export type AnomalyPoint = {
  date: string;
  read_rate: number;
  reads: number;
  impressions: number;
};

export type AnalysisAnomaly = {
  date: string;
  rate: number;
  median: number;
  gap_pp: number;
  contentType: string;
  channel: string;
  weekly: AnomalyPoint[];
  weeks: number;
  /** Whether the largest gap clears the bar of the chosen sensitivity. */
  significant: boolean;
  /** The bar itself, in percentage points off the median. */
  thresholdPp: number;
};

export type AnalysisMeta = {
  rows: number;
  weeks: number;
  rowsPerWeek: number;
  range: string;
  startDate: string;
  endDate: string;
  content_types: string[];
  channels: string[];
  topics: string[];
  file: string;
  title: Bi;
  source: DatasetSource;
  fieldCount: number;
  dimensions: number;
  measures: number;
  hasEngagements: boolean;
};

export type AnalysisWindow = {
  id: WindowId;
  label: Bi;
  heading: Bi;
  reportNote: Bi;
  kicker: Bi;
  planDetail: Bi;
  comparisonLabel: Bi;
  scopeWeeks: number[];
  recentWeeks: number[];
  previousWeeks: number[];
  recentStart: number;
  recentCount: number;
  previousCount: number;
};

export type AnalysisHighlights = {
  driverContent: string | null;
  structureChannel: string | null;
};

export type AnalysisReportCopy = {
  title: Bi;
  standfirst: Bi;
  kicker: Bi;
  method: Bi;
  source: Bi;
  closing: Bi;
};

export type Analysis = {
  meta: AnalysisMeta;
  window: AnalysisWindow;
  periods: { recent: PeriodTotals; previous: PeriodTotals };
  delta: AnalysisDelta;
  weekly: AnalysisWeeklyPoint[];
  by_content: GroupRow[];
  by_channel: GroupRow[];
  by_topic: GroupRow[];
  anomaly: AnalysisAnomaly;
  anomalySensitivity: AnomalySensitivity;
  highlights: AnalysisHighlights;
  insights: Insight[];
  synthesis: Bi;
  reportCopy: AnalysisReportCopy;
  skills: InsightType[];
};

export type MetricKey = 'impressions' | 'reads' | 'engagements' | 'followers' | 'leads' | 'spend';
export type Dimension = 'contentType' | 'channel' | 'topic';

function addDays(date: string, days: number) {
  const parsed = new Date(`${date}T00:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

function dottedDate(date: string) {
  return date.replaceAll('-', '.');
}

function emptySums() {
  return {
    impressions: 0,
    reads: 0,
    engagements: 0,
    followers: 0,
    leads: 0,
    spend: 0,
  };
}

function rowsInWeeks(rows: DataRow[], weeks: number[]) {
  const set = new Set(weeks);
  return rows.filter((row) => set.has(row.week));
}

function sumRows(rows: DataRow[]) {
  const sums = emptySums();
  for (const row of rows) {
    sums.impressions += row.impressions;
    sums.reads += row.reads;
    sums.engagements += row.engagements;
    sums.followers += row.followers;
    sums.leads += row.leads;
    sums.spend += row.spend;
  }
  return sums;
}

function totalsFromSums(sums: ReturnType<typeof emptySums>): PeriodTotals {
  return {
    ...sums,
    read_rate: sums.impressions === 0 ? 0 : sums.reads / sums.impressions,
    engagement_rate: sums.reads === 0 ? 0 : sums.engagements / sums.reads,
    cost_per_lead: sums.leads === 0 ? 0 : sums.spend / sums.leads,
    followers_per_1k_reads: sums.reads === 0 ? 0 : (sums.followers / sums.reads) * 1000,
  };
}

function relativeChange(current: number, previous: number) {
  return previous === 0 ? 0 : current / previous - 1;
}

function weekTotals(rows: DataRow[], dates: string[]) {
  const weekly: AnalysisWeeklyPoint[] = [];
  const byWeek = new Map<number, DataRow[]>();
  for (const row of rows) {
    const bucket = byWeek.get(row.week);
    if (bucket) bucket.push(row);
    else byWeek.set(row.week, [row]);
  }
  for (let week = 0; week < dates.length; week += 1) {
    const totals = totalsFromSums(sumRows(byWeek.get(week) ?? []));
    weekly.push({
      date: dates[week],
      week,
      impressions: totals.impressions,
      reads: totals.reads,
      engagements: totals.engagements,
      leads: totals.leads,
      spend: totals.spend,
      read_rate: totals.read_rate,
      cost_per_lead: totals.cost_per_lead,
    });
  }
  return weekly;
}

function groupTotals(
  rows: DataRow[],
  weeks: number[],
  dimension: Dimension,
  metric: MetricKey,
) {
  const selected = rowsInWeeks(rows, weeks);
  const totals = new Map<string, number>();
  for (const row of selected) {
    const label = row[dimension];
    totals.set(label, (totals.get(label) ?? 0) + row[metric]);
  }
  return totals;
}

function groupLeadChanges(
  rows: DataRow[],
  recentWeeks: number[],
  previousWeeks: number[],
  dimension: Dimension,
  totalLeadChange: number,
): GroupRow[] {
  const previous = groupTotals(rows, previousWeeks, dimension, 'leads');
  const recent = groupTotals(rows, recentWeeks, dimension, 'leads');
  const labels = new Set([...previous.keys(), ...recent.keys()]);
  return [...labels]
    .map((label) => {
      const previousLeads = previous.get(label) ?? 0;
      const recentLeads = recent.get(label) ?? 0;
      const change = recentLeads - previousLeads;
      return {
        label,
        previous: previousLeads,
        recent: recentLeads,
        change,
        share_of_change: totalLeadChange === 0 ? 0 : change / totalLeadChange,
      };
    })
    .sort((left, right) => left.change - right.change);
}

/**
 * Same grouping, same GroupRow shape and same ordering as by_content /
 * by_channel / by_topic, but for any additive measure. Used by the read-only
 * tool layer so breakdowns for reads / impressions reuse the existing
 * groupTotals pass instead of reintroducing the arithmetic.
 */
export function buildBreakdown(
  rows: DataRow[],
  recentWeeks: number[],
  previousWeeks: number[],
  dimension: Dimension,
  metric: MetricKey,
): GroupRow[] {
  const previous = groupTotals(rows, previousWeeks, dimension, metric);
  const recent = groupTotals(rows, recentWeeks, dimension, metric);
  const total = (map: Map<string, number>) => {
    let sum = 0;
    for (const value of map.values()) sum += value;
    return sum;
  };
  const totalChange = total(recent) - total(previous);
  const labels = new Set([...previous.keys(), ...recent.keys()]);
  return [...labels]
    .map((label) => {
      const previousValue = previous.get(label) ?? 0;
      const recentValue = recent.get(label) ?? 0;
      const change = recentValue - previousValue;
      return {
        label,
        previous: previousValue,
        recent: recentValue,
        change,
        share_of_change: totalChange === 0 ? 0 : change / totalChange,
      };
    })
    .sort((left, right) => left.change - right.change);
}

function buildAnomaly(
  rows: DataRow[],
  dates: string[],
  sensitivity: AnomalySensitivity,
): AnalysisAnomaly {
  type SegmentBucket = {
    contentType: string;
    channel: string;
    weeks: Map<number, { impressions: number; reads: number }>;
  };
  const segments = new Map<string, SegmentBucket>();
  for (const row of rows) {
    const key = `${row.contentType}\u0000${row.channel}`;
    let segment = segments.get(key);
    if (!segment) {
      segment = { contentType: row.contentType, channel: row.channel, weeks: new Map() };
      segments.set(key, segment);
    }
    const bucket = segment.weeks.get(row.week) ?? { impressions: 0, reads: 0 };
    bucket.impressions += row.impressions;
    bucket.reads += row.reads;
    segment.weeks.set(row.week, bucket);
  }

  let best:
    | {
        segment: SegmentBucket;
        week: number;
        rate: number;
        median: number;
        deviation: number;
        weekly: AnomalyPoint[];
      }
    | null = null;

  for (const segment of segments.values()) {
    const weekly: AnomalyPoint[] = dates.map((date, week) => {
      const bucket = segment.weeks.get(week) ?? { impressions: 0, reads: 0 };
      return {
        date,
        read_rate: bucket.impressions === 0 ? 0 : bucket.reads / bucket.impressions,
        reads: bucket.reads,
        impressions: bucket.impressions,
      };
    });
    const sorted = weekly.map((point) => point.read_rate).sort((left, right) => left - right);
    const median = sorted[Math.floor(sorted.length / 2)] ?? 0;
    for (let week = 0; week < weekly.length; week += 1) {
      const point = weekly[week];
      const deviation = point.read_rate - median;
      if (!best || Math.abs(deviation) > Math.abs(best.deviation)) {
        best = {
          segment,
          week,
          rate: point.read_rate,
          median,
          deviation,
          weekly,
        };
      }
    }
  }

  if (!best) {
    throw new Error('The sample table has no segments to scan for anomalies.');
  }

  const thresholdPp = anomalyThresholdPp(sensitivity);
  return {
    date: dates[best.week],
    rate: best.rate,
    median: best.median,
    gap_pp: best.deviation * 100,
    contentType: best.segment.contentType,
    channel: best.segment.channel,
    weekly: best.weekly,
    weeks: dates.length,
    significant: Math.abs(best.deviation * 100) >= thresholdPp - 1e-9,
    thresholdPp,
  };
}

function windowCopy(
  id: WindowId,
): Pick<AnalysisWindow, 'heading' | 'reportNote' | 'kicker' | 'planDetail' | 'comparisonLabel'> {
  if (id === 'review') {
    return {
      heading: { en: 'Four-week review', zh: '四周复盘' },
      reportNote: { en: '4-week review', zh: '四周复盘' },
      kicker: presetReport.kicker,
      planDetail: { en: '4-week window', zh: '四周窗口' },
      comparisonLabel: { en: 'Recent 4 weeks vs prior 4', zh: '最近 4 周对比前 4 周' },
    };
  }
  if (id === 'full') {
    return {
      heading: { en: 'Six-week review', zh: '六周复盘' },
      reportNote: { en: '6-week review', zh: '六周复盘' },
      kicker: {
        en: 'Content growth · 6 weeks vs prior 6',
        zh: '内容增长 · 最近 6 周对比前 6 周',
      },
      planDetail: { en: '6-week window', zh: '六周窗口' },
      comparisonLabel: { en: 'Recent 6 weeks vs prior 6', zh: '最近 6 周对比前 6 周' },
    };
  }
  return {
    heading: { en: 'Two-week review', zh: '两周复盘' },
    reportNote: { en: '2-week review', zh: '两周复盘' },
    kicker: {
      en: 'Content growth · 2 weeks vs prior 2',
      zh: '内容增长 · 最近 2 周对比前 2 周',
    },
    planDetail: { en: '2-week window', zh: '两周窗口' },
    comparisonLabel: { en: 'Recent 2 weeks vs prior 2', zh: '最近 2 周对比前 2 周' },
  };
}

function labelContent(raw: string, lang: 'en' | 'zh') {
  if (contentLabels[raw]) return contentLabels[raw][lang];
  return Object.values(contentLabels).find((label) => label.en === raw || label.zh === raw)?.[lang] ?? raw;
}

function labelChannel(raw: string, lang: 'en' | 'zh') {
  if (channelLabels[raw]) return channelLabels[raw][lang];
  return Object.values(channelLabels).find((label) => label.en === raw || label.zh === raw)?.[lang] ?? raw;
}

function signedInteger(value: number, lang: 'en' | 'zh') {
  const sign = value < 0 ? '−' : value > 0 ? '+' : '';
  return `${sign}${formatInteger(Math.abs(value), lang)}`;
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function chooseDriver(rows: GroupRow[], totalChange: number) {
  if (rows.length === 0) return null;
  if (totalChange < 0) {
    return rows.reduce((best, row) => (row.change < best.change ? row : best));
  }
  if (totalChange > 0) {
    return rows.reduce((best, row) => (row.change > best.change ? row : best));
  }
  return rows.reduce((best, row) =>
    Math.abs(row.change) > Math.abs(best.change) ? row : best,
  );
}

function chooseGrowingChannel(rows: GroupRow[]) {
  const growing = rows.filter((row) => row.change > 0);
  if (growing.length > 0) {
    return growing.reduce((best, row) => (row.change > best.change ? row : best));
  }
  return rows.reduce((best, row) =>
    row.recent > best.recent ? row : best,
  );
}

function monthDay(date: string, lang: 'en' | 'zh') {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (lang === 'en') {
    const months = [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ];
    return `${parsed.getUTCDate()} ${months[parsed.getUTCMonth()]}`;
  }
  return `${parsed.getUTCMonth() + 1} 月 ${parsed.getUTCDate()} 日`;
}

type BaseAnalysis = Omit<Analysis, 'insights' | 'synthesis' | 'reportCopy' | 'skills'>;

function insightMeta(id: InsightType) {
  const meta = presetInsights.find((insight) => insight.id === id);
  if (!meta) throw new Error(`Missing insight preset for ${id}.`);
  return meta;
}

function buildBase(
  windowId: WindowId,
  dataset: Dataset,
  anomalySensitivity: AnomalySensitivity = 'standard',
): BaseAnalysis {
  const options = getWindowOptions(dataset.weeks.length);
  const option = options.find((item) => item.id === windowId) ?? options[0];
  if (!option) throw new Error('The dataset does not have enough weeks to compare.');
  const rows = dataset.rows;
  const recentWeeks = option.recentWeeks;
  const previousWeeks = option.previousWeeks;
  const recentTotals = totalsFromSums(sumRows(rowsInWeeks(rows, recentWeeks)));
  const previousTotals = totalsFromSums(sumRows(rowsInWeeks(rows, previousWeeks)));
  const totalLeadChange = recentTotals.leads - previousTotals.leads;
  const by_content = groupLeadChanges(
    rows,
    recentWeeks,
    previousWeeks,
    'contentType',
    totalLeadChange,
  );
  const by_channel = groupLeadChanges(
    rows,
    recentWeeks,
    previousWeeks,
    'channel',
    totalLeadChange,
  );
  const by_topic = groupLeadChanges(
    rows,
    recentWeeks,
    previousWeeks,
    'topic',
    totalLeadChange,
  );
  const anomaly = buildAnomaly(rows, dataset.weeks, anomalySensitivity);
  const labels = (
    rows: DataRow[],
    key: keyof Pick<DataRow, 'contentType' | 'channel' | 'topic'>,
  ) => [...new Set(rows.map((row) => row[key]))].sort((left, right) => left.localeCompare(right, 'zh-CN'));
  const meta: AnalysisMeta = {
    rows: rows.length,
    weeks: dataset.weeks.length,
    rowsPerWeek: Math.round(rows.length / dataset.weeks.length),
    startDate: dataset.weeks[0],
    endDate: addDays(dataset.weeks[dataset.weeks.length - 1], 6),
    range: `${dottedDate(dataset.weeks[0])} — ${dottedDate(
      addDays(dataset.weeks[dataset.weeks.length - 1], 6),
    )}`,
    content_types: labels(rows, 'contentType'),
    channels: labels(rows, 'channel'),
    topics: labels(rows, 'topic'),
    file: dataset.name,
    title: dataset.title,
    source: dataset.source,
    fieldCount: dataset.fieldCount,
    dimensions: dataset.dimensions,
    measures: dataset.measures,
    hasEngagements: dataset.hasEngagements,
  };
  const copy = windowCopy(option.id);
  return {
    meta,
    window: {
      id: option.id,
      label: option.label,
      heading: copy.heading,
      reportNote: copy.reportNote,
      kicker: copy.kicker,
      planDetail: copy.planDetail,
      comparisonLabel: copy.comparisonLabel,
      scopeWeeks: option.weeks,
      recentWeeks,
      previousWeeks,
      recentStart: Math.min(...recentWeeks),
      recentCount: recentWeeks.length,
      previousCount: previousWeeks.length,
    },
    periods: { recent: recentTotals, previous: previousTotals },
    delta: {
      impressions: relativeChange(recentTotals.impressions, previousTotals.impressions),
      reads: relativeChange(recentTotals.reads, previousTotals.reads),
      engagements: relativeChange(recentTotals.engagements, previousTotals.engagements),
      leads: relativeChange(recentTotals.leads, previousTotals.leads),
      spend: relativeChange(recentTotals.spend, previousTotals.spend),
      read_rate_pp: (recentTotals.read_rate - previousTotals.read_rate) * 100,
      engagement_rate_pp:
        (recentTotals.engagement_rate - previousTotals.engagement_rate) * 100,
      cost_per_lead: relativeChange(recentTotals.cost_per_lead, previousTotals.cost_per_lead),
      followers: relativeChange(recentTotals.followers, previousTotals.followers),
    },
    weekly: weekTotals(rows, dataset.weeks),
    by_content,
    by_channel,
    by_topic,
    anomaly,
    anomalySensitivity,
    highlights: {
      driverContent:
        chooseDriver(by_content, totalLeadChange)?.label ?? null,
      structureChannel: chooseGrowingChannel(by_channel)?.label ?? null,
    },
  };
}

type SegmentTotals = {
  contentType: string;
  channel: string;
  impressions: number;
  reads: number;
  leads: number;
  spend: number;
};

type RateMover = {
  contentType: string;
  channel: string;
  previousRate: number;
  recentRate: number;
  deltaPp: number;
  previousImpressions: number;
  recentImpressions: number;
};

type CostSegment = {
  contentType: string;
  channel: string;
  costPerLead: number;
  spend: number;
  leads: number;
  spendShare: number;
};

function segmentTotals(rows: DataRow[], weeks: number[]): Map<string, SegmentTotals> {
  const selectedWeeks = new Set(weeks);
  const segments = new Map<string, SegmentTotals>();
  for (const row of rows) {
    if (!selectedWeeks.has(row.week)) continue;
    const key = `${row.contentType}\u0000${row.channel}`;
    let segment = segments.get(key);
    if (!segment) {
      segment = {
        contentType: row.contentType,
        channel: row.channel,
        impressions: 0,
        reads: 0,
        leads: 0,
        spend: 0,
      };
      segments.set(key, segment);
    }
    segment.impressions += row.impressions;
    segment.reads += row.reads;
    segment.leads += row.leads;
    segment.spend += row.spend;
  }
  return segments;
}

function readRateMovers(rows: DataRow[], base: BaseAnalysis): RateMover[] {
  const previous = segmentTotals(rows, base.window.previousWeeks);
  const recent = segmentTotals(rows, base.window.recentWeeks);
  const all: RateMover[] = [];
  for (const [key, current] of recent) {
    const prior = previous.get(key);
    if (!prior || prior.impressions <= 0 || current.impressions <= 0) continue;
    const previousRate = prior.reads / prior.impressions;
    const recentRate = current.reads / current.impressions;
    all.push({
      contentType: current.contentType,
      channel: current.channel,
      previousRate,
      recentRate,
      deltaPp: (recentRate - previousRate) * 100,
      previousImpressions: prior.impressions,
      recentImpressions: current.impressions,
    });
  }
  const previousFloor = Math.max(1, base.periods.previous.impressions * 0.005);
  const recentFloor = Math.max(1, base.periods.recent.impressions * 0.005);
  const material = all.filter(
    (mover) =>
      mover.previousImpressions >= previousFloor && mover.recentImpressions >= recentFloor,
  );
  return material.length > 0 ? material : all;
}

function costliestSegment(rows: DataRow[], base: BaseAnalysis): CostSegment | null {
  const segments = [...segmentTotals(rows, base.window.recentWeeks).values()].filter(
    (segment) => segment.leads > 0 && segment.spend > 0,
  );
  if (segments.length === 0) return null;
  const leadFloor = Math.max(1, base.periods.recent.leads * 0.01);
  const material = segments.filter((segment) => segment.leads >= leadFloor);
  const candidates = material.length > 0 ? material : segments;
  const top = candidates.reduce((best, segment) =>
    segment.spend / segment.leads > best.spend / best.leads ? segment : best,
  );
  const costPerLead = top.spend / top.leads;
  return {
    contentType: top.contentType,
    channel: top.channel,
    costPerLead,
    spend: top.spend,
    leads: top.leads,
    spendShare: base.periods.recent.spend === 0 ? 0 : top.spend / base.periods.recent.spend,
  };
}

function ppMagnitude(value: number, lang: 'en' | 'zh') {
  return `${formatNumber(Math.abs(value), lang)} ${lang === 'en' ? 'pp' : '个百分点'}`;
}

function rateMoverName(mover: RateMover, lang: 'en' | 'zh') {
  return lang === 'en'
    ? `${labelContent(mover.contentType, 'en')} on ${labelChannel(mover.channel, 'en')}`
    : `${labelChannel(mover.channel, 'zh')}渠道里的${labelContent(mover.contentType, 'zh')}`;
}

function generateTrend(base: BaseAnalysis, rows: DataRow[]): Insight {
  const meta = insightMeta('trend');
  const previous = base.periods.previous;
  const recent = base.periods.recent;
  const impressionsDelta = base.delta.impressions;
  const readsDelta = base.delta.reads;
  const readRateDelta = base.delta.read_rate_pp;
  const flatImpression = Math.abs(impressionsDelta) < 0.005;
  const direction =
    readRateDelta < -0.75 ? 'down' : readRateDelta > 0.75 ? 'up' : 'flat';
  const sortedRateMovers = [...readRateMovers(rows, base)].sort(
    (left, right) => left.deltaPp - right.deltaPp,
  );
  const lowRateMover = sortedRateMovers[0];
  const highRateMover = sortedRateMovers[sortedRateMovers.length - 1];
  const title: Bi =
    direction === 'down'
      ? flatImpression
        ? {
            en: 'Read-through is slipping while impressions hold.',
            zh: '曝光没退，阅读率先退。',
          }
        : { en: 'Read-through is falling.', zh: '阅读率在退潮。' }
      : direction === 'up'
        ? { en: 'Read-through is rising.', zh: '阅读率在回升。' }
        : { en: 'Read-through is holding.', zh: '阅读率基本持平。' };

  const impressionsEn = flatImpression
    ? `impressions were flat (${formatDeltaPercent(impressionsDelta, 'en')})`
    : impressionsDelta > 0
      ? `impressions rose ${formatPercent(Math.abs(impressionsDelta), 'en')}`
      : `impressions fell ${formatPercent(Math.abs(impressionsDelta), 'en')}`;
  const readsEn =
    Math.abs(readsDelta) < 0.005
      ? `reads were flat (${formatDeltaPercent(readsDelta, 'en')})`
      : readsDelta > 0
        ? `reads rose ${formatPercent(Math.abs(readsDelta), 'en')}`
        : `reads fell ${formatPercent(Math.abs(readsDelta), 'en')}`;
  const rateEn =
    readRateDelta > 0
      ? `read-through rose from ${formatPercent(previous.read_rate, 'en')} to ${formatPercent(recent.read_rate, 'en')}`
      : readRateDelta < 0
        ? `read-through dropped from ${formatPercent(previous.read_rate, 'en')} to ${formatPercent(recent.read_rate, 'en')}`
        : `read-through held at ${formatPercent(recent.read_rate, 'en')}`;
  const impressionsZh = flatImpression
    ? `曝光基本持平（${formatDeltaPercent(impressionsDelta, 'zh')}）`
    : impressionsDelta > 0
      ? `曝光上升 ${formatPercent(Math.abs(impressionsDelta), 'zh')}`
      : `曝光下降 ${formatPercent(Math.abs(impressionsDelta), 'zh')}`;
  const readsZh =
    Math.abs(readsDelta) < 0.005
      ? `阅读量基本持平（${formatDeltaPercent(readsDelta, 'zh')}）`
      : readsDelta > 0
        ? `阅读量上升 ${formatPercent(Math.abs(readsDelta), 'zh')}`
        : `阅读量下降 ${formatPercent(Math.abs(readsDelta), 'zh')}`;
  const rateZh =
    readRateDelta > 0
      ? `阅读率从 ${formatPercent(previous.read_rate, 'zh')} 升到 ${formatPercent(recent.read_rate, 'zh')}`
      : readRateDelta < 0
        ? `阅读率从 ${formatPercent(previous.read_rate, 'zh')} 跌到 ${formatPercent(recent.read_rate, 'zh')}`
        : `阅读率持平在 ${formatPercent(recent.read_rate, 'zh')}`;
  const closingEn =
    direction === 'down'
      ? 'Read-through fell. This table cannot distinguish entrance appeal, traffic mix or measurement differences.'
      : direction === 'up'
        ? 'Read-through rose. This table cannot distinguish entrance appeal, traffic mix or measurement differences.'
        : 'Reach and attention moved roughly together.';
  const closingZh =
    direction === 'down'
      ? '阅读率下降。现有数据不能区分入口吸引力、流量构成或统计口径的影响。'
      : direction === 'up'
        ? '阅读率上升。现有数据不能区分入口吸引力、流量构成或统计口径的影响。'
        : '曝光和阅读的变化几乎同步。';
  let action: Bi;
  if (direction === 'down') {
    action =
      lowRateMover && lowRateMover.deltaPp <= -0.75
        ? {
            en: `Start with ${rateMoverName(lowRateMover, 'en')}: read-through there fell ${ppMagnitude(lowRateMover.deltaPp, 'en')} (${formatPercent(lowRateMover.previousRate, 'en')} → ${formatPercent(lowRateMover.recentRate, 'en')}). Check the opening and traffic mix before adding reach.`,
            zh: `先看${rateMoverName(lowRateMover, 'zh')}：阅读率从 ${formatPercent(lowRateMover.previousRate, 'zh')} 跌到 ${formatPercent(lowRateMover.recentRate, 'zh')}，下降 ${ppMagnitude(lowRateMover.deltaPp, 'zh')}。在加曝光前，先核对开头与流量构成。`,
          }
        : {
            en: 'Read-through fell overall, but no material content × channel segment fell by 0.75 pp or more. Check whether reach shifted toward lower-read-rate formats.',
            zh: '整体阅读率下降，但没有足够体量的“内容 × 渠道”组合下降超过 0.75 个百分点。先查曝光是否流向了阅读率更低的组合。',
          };
  } else if (direction === 'up') {
    action =
      highRateMover && highRateMover.deltaPp >= 0.75
        ? {
            en: `Start with ${rateMoverName(highRateMover, 'en')}: read-through there rose ${ppMagnitude(highRateMover.deltaPp, 'en')} (${formatPercent(highRateMover.previousRate, 'en')} → ${formatPercent(highRateMover.recentRate, 'en')}). Check the opening and traffic mix before deciding whether the change is repeatable.`,
            zh: `先看${rateMoverName(highRateMover, 'zh')}：阅读率从 ${formatPercent(highRateMover.previousRate, 'zh')} 升到 ${formatPercent(highRateMover.recentRate, 'zh')}，上升 ${ppMagnitude(highRateMover.deltaPp, 'zh')}。核对开头与流量构成的变化，再判断是否能重复。`,
          }
        : {
            en: 'Read-through rose overall, but no material content × channel segment rose by 0.75 pp or more. Check whether the mix shifted toward higher-read-rate formats.',
            zh: '整体阅读率上升，但没有足够体量的“内容 × 渠道”组合上升超过 0.75 个百分点。先查曝光是否转向了阅读率更高的组合。',
          };
  } else if (
    highRateMover &&
    lowRateMover &&
    highRateMover.deltaPp >= 0.75 &&
    lowRateMover.deltaPp <= -0.75
  ) {
    action = {
      en: `Read-through held overall while ${rateMoverName(highRateMover, 'en')} rose ${ppMagnitude(highRateMover.deltaPp, 'en')} and ${rateMoverName(lowRateMover, 'en')} fell ${ppMagnitude(lowRateMover.deltaPp, 'en')}. Check whether the gain repeats before shifting budget toward it.`,
      zh: `整体阅读率持平，但${rateMoverName(highRateMover, 'zh')}上升 ${ppMagnitude(highRateMover.deltaPp, 'zh')}，${rateMoverName(lowRateMover, 'zh')}下降 ${ppMagnitude(lowRateMover.deltaPp, 'zh')}。先看上升能否重复，再决定是否把预算移过去。`,
    };
  } else if (highRateMover && highRateMover.deltaPp >= 0.75) {
    action = {
      en: `Read-through held overall while ${rateMoverName(highRateMover, 'en')} rose ${ppMagnitude(highRateMover.deltaPp, 'en')}. Check whether that gain repeats before shifting budget toward it.`,
      zh: `整体阅读率持平，但${rateMoverName(highRateMover, 'zh')}上升 ${ppMagnitude(highRateMover.deltaPp, 'zh')}。先看这次上升能否重复，再决定是否把预算移过去。`,
    };
  } else if (lowRateMover && lowRateMover.deltaPp <= -0.75) {
    action = {
      en: `Read-through held overall while ${rateMoverName(lowRateMover, 'en')} fell ${ppMagnitude(lowRateMover.deltaPp, 'en')}. Check what offset it before treating the total as stable.`,
      zh: `整体阅读率持平，但${rateMoverName(lowRateMover, 'zh')}下降 ${ppMagnitude(lowRateMover.deltaPp, 'zh')}。先查是什么抵消了它，再判断整体是否稳定。`,
    };
  } else {
    action = {
      en: 'Read-through held, and no material content × channel segment moved by 0.75 pp or more. Treat the flat result as noise until the next window.',
      zh: '整体阅读率持平，没有足够体量的“内容 × 渠道”组合移动超过 0.75 个百分点。先把它当作噪声，看下一个窗口是否延续。',
    };
  }
  return {
    id: 'trend',
    index: meta.index,
    typeLabel: meta.typeLabel,
    title,
    summary: {
      en: `${capitalize(impressionsEn)}, ${readsEn}, and ${rateEn}. ${closingEn}`,
      zh: `${impressionsZh}，${readsZh}，${rateZh}。${closingZh}`,
    },
    evidence: [
      {
        label: { en: 'Read-through', zh: '阅读率' },
        value: {
          en: `${formatPercent(previous.read_rate, 'en')} → ${formatPercent(recent.read_rate, 'en')}`,
          zh: `${formatPercent(previous.read_rate, 'zh')} → ${formatPercent(recent.read_rate, 'zh')}`,
        },
      },
      {
        label: { en: 'Reads', zh: '阅读量' },
        value: {
          en: `${formatCompact(previous.reads, 'en')} → ${formatCompact(recent.reads, 'en')}`,
          zh: `${formatCompact(previous.reads, 'zh')} → ${formatCompact(recent.reads, 'zh')}`,
        },
      },
      {
        label: { en: 'Impressions', zh: '曝光量' },
        value: {
          en: `${formatCompact(previous.impressions, 'en')} → ${formatCompact(recent.impressions, 'en')}`,
          zh: `${formatCompact(previous.impressions, 'zh')} → ${formatCompact(recent.impressions, 'zh')}`,
        },
      },
    ],
    action,
    caveat: {
      en: `Last ${base.window.recentCount} weeks against the ${base.window.previousCount} before. This is a comparison, not a controlled experiment.`,
      zh: `最近 ${base.window.recentCount} 周对比前 ${base.window.previousCount} 周，是一项观察对比，不是受控实验。`,
    },
    strength: { en: 'Strong', zh: '强' },
  };
}

function generateDriver(base: BaseAnalysis, rows: DataRow[]): Insight {
  const meta = insightMeta('driver');
  const row = chooseDriver(base.by_content, base.periods.recent.leads - base.periods.previous.leads) ?? base.by_content[0];
  const totalChange = base.periods.recent.leads - base.periods.previous.leads;
  const share = totalChange === 0 ? 0 : row.change / totalChange;
  const shareText = formatPercent(Math.abs(share), 'en', 0);
  const shareTextZh = formatPercent(Math.abs(share), 'zh', 0);
  const contentNameEn = labelContent(row.label, 'en');
  const contentNameZh = labelContent(row.label, 'zh');
  const mixed =
    base.by_content.some((item) => item.change > 0) &&
    base.by_content.some((item) => item.change < 0);
  const title: Bi =
    totalChange < 0
      ? {
          en: mixed
            ? `${contentNameEn} is the biggest drag on leads.`
            : `${contentNameEn} carries ${shareText} of the lead decline.`,
          zh: mixed
            ? `${contentNameZh}是咨询减少最多的内容类型。`
            : `${contentNameZh}背走了 ${shareTextZh} 的咨询降幅。`,
        }
      : totalChange > 0
        ? {
            en: mixed
              ? `${contentNameEn} is the biggest lift to leads.`
              : `${contentNameEn} drives ${shareText} of the lead growth.`,
            zh: mixed
              ? `${contentNameZh}是咨询增长的最大来源。`
              : `${contentNameZh}带来了 ${shareTextZh} 的咨询增量。`,
          }
        : {
            en: `${contentNameEn} is the largest mover in a flat lead total.`,
            zh: `${contentNameZh}是咨询总量持平下变化最大的一项。`,
          };
  const othersEn = base.by_content
    .filter((item) => item.label !== row.label)
    .map((item) => `${labelContent(item.label, 'en')} ${signedInteger(item.change, 'en')}`)
    .join(', ');
  const othersZh = base.by_content
    .filter((item) => item.label !== row.label)
    .map((item) => `${labelContent(item.label, 'zh')} ${signedInteger(item.change, 'zh')}`)
    .join('，');
  const netWordEn = totalChange < 0 ? 'decline' : totalChange > 0 ? 'growth' : 'change';
  const netWordZh = totalChange < 0 ? '降幅' : totalChange > 0 ? '增幅' : '变化';
  const hasTopic = base.meta.dimensions > 2;
  const contentRows = rows.filter((item) => item.contentType === row.label);
  const channelRows = groupLeadChanges(
    contentRows,
    base.window.recentWeeks,
    base.window.previousWeeks,
    'channel',
    row.change,
  );
  const topChannel = row.change === 0 ? null : chooseDriver(channelRows, row.change);
  const channelShare =
    topChannel && row.change !== 0 ? topChannel.change / row.change : 0;
  const channelShareText = formatPercent(Math.abs(channelShare), 'en', 0);
  const channelShareTextZh = formatPercent(Math.abs(channelShare), 'zh', 0);
  const topChannelEn = topChannel ? labelChannel(topChannel.label, 'en') : '';
  const topChannelZh = topChannel ? labelChannel(topChannel.label, 'zh') : '';
  const action: Bi =
    topChannel && Math.abs(channelShare) > 0.0001
      ? row.change < 0
        ? {
            en: `Start with ${contentNameEn} on ${topChannelEn}: it is the largest channel contributor, accounting for ${channelShareText} of ${contentNameEn}'s net lead decline (${formatInteger(Math.abs(row.change), 'en')} leads). Check ${hasTopic ? 'its topic mix and ' : ''}distribution before changing the content plan.`,
            zh: `先看${topChannelZh}渠道里的${contentNameZh}：它是最大的渠道贡献项，占${contentNameZh}净降幅 ${formatInteger(Math.abs(row.change), 'zh')} 条中的 ${channelShareTextZh}。改内容计划前，先查这个组合的${hasTopic ? '话题分布与渠道分发' : '分发'}。`,
          }
        : {
            en: `Start with ${contentNameEn} on ${topChannelEn}: it is the largest channel contributor, accounting for ${channelShareText} of ${contentNameEn}'s net lead gain (${formatInteger(row.change, 'en')} leads). Find what to repeat there before reallocating the content plan.`,
            zh: `先看${topChannelZh}渠道里的${contentNameZh}：它是最大的渠道贡献项，占${contentNameZh}净增幅 ${formatInteger(row.change, 'zh')} 条中的 ${channelShareTextZh}。先把这里可复制的改动找出来，再调整内容计划。`,
          }
      : {
          en: `Split ${contentNameEn} by channel${hasTopic ? ' and topic' : ''} before changing the content plan. If the change comes from one ${hasTopic ? 'channel or topic' : 'channel'}, the answer may be distribution, not format.`,
          zh: `先按渠道${hasTopic ? '和话题' : ''}拆分${contentNameZh}，再改内容计划。如果变化只来自一个${hasTopic ? '渠道或话题' : '渠道'}，问题可能在分发，而不在形式。`,
        };
  return {
    id: 'driver',
    index: meta.index,
    typeLabel: meta.typeLabel,
    title,
    summary: {
      en: `${contentNameEn} leads ${row.change < 0 ? 'fell' : 'rose'} by ${formatInteger(Math.abs(row.change), 'en')}. That accounts for ${shareText} of the net ${netWordEn} of ${formatInteger(Math.abs(totalChange), 'en')} leads. Other formats: ${othersEn}. ${
        mixed
          ? `Some formats moved the other way, so the net figure understates how much the mix rotated.`
          : 'The change is concentrated in one format.'
      }`,
      zh: `${contentNameZh}带来的咨询${row.change < 0 ? '减少' : '增加'} ${formatInteger(Math.abs(row.change), 'zh')} 条，占净${netWordZh} ${formatInteger(Math.abs(totalChange), 'zh')} 条中的 ${shareTextZh}。其他内容类型：${othersZh}。${
        mixed
          ? '部分内容类型在反向变化，净变化掩盖了组合的轮动。'
          : '变化集中在一个内容类型上。'
      }`,
    },
    evidence: [
      {
        label: {
          en: `${contentNameEn} leads`,
          zh: `${contentNameZh}咨询`,
        },
        value: {
          en: `${formatInteger(row.previous, 'en')} → ${formatInteger(row.recent, 'en')}`,
          zh: `${formatInteger(row.previous, 'zh')} → ${formatInteger(row.recent, 'zh')}`,
        },
      },
      {
        label: { en: 'Net lead change', zh: '咨询净变化' },
        value: {
          en: signedInteger(totalChange, 'en'),
          zh: signedInteger(totalChange, 'zh'),
        },
      },
      {
        label: { en: 'Share of net change', zh: '占净变化' },
        value: {
          en: totalChange === 0 ? '—' : shareText,
          zh: totalChange === 0 ? '—' : shareTextZh,
        },
      },
    ],
    action,
    caveat: {
      en: `Contribution describes the arithmetic of the change; it does not establish that ${contentNameEn} caused it.`,
      zh: `贡献度只描述变化的算术结构，不等于${contentNameZh}导致了这一变化。`,
    },
    strength: { en: 'Strong', zh: '强' },
  };
}

function generateAnomaly(base: BaseAnalysis): Insight {
  const meta = insightMeta('anomaly');
  const anomaly = base.anomaly;
  const contentEn = labelContent(anomaly.contentType, 'en');
  const contentZh = labelContent(anomaly.contentType, 'zh');
  const channelEn = labelChannel(anomaly.channel, 'en');
  const channelZh = labelChannel(anomaly.channel, 'zh');
  const below = anomaly.rate < anomaly.median;
  const label = anomalySensitivityLabel(base.anomalySensitivity);
  const thresholdPp = anomaly.thresholdPp;
  const evidence = [
    {
      label: { en: formatDay(anomaly.date, 'en'), zh: formatDay(anomaly.date, 'zh') },
      value: {
        en: formatPercent(anomaly.rate, 'en'),
        zh: formatPercent(anomaly.rate, 'zh'),
      },
    },
    {
      label: { en: `${anomaly.weeks}-week median`, zh: `${anomaly.weeks} 周中位数` },
      value: {
        en: formatPercent(anomaly.median, 'en'),
        zh: formatPercent(anomaly.median, 'zh'),
      },
    },
    {
      label: { en: 'Gap', zh: '偏离' },
      value: {
        en: formatPp(anomaly.gap_pp, 'en'),
        zh: formatPp(anomaly.gap_pp, 'zh'),
      },
    },
  ];

  if (!anomaly.significant) {
    return {
      id: 'anomaly',
      index: meta.index,
      typeLabel: meta.typeLabel,
      title: {
        en: `No week broke the pattern at the ${label.en.toLowerCase()} bar.`,
        zh: `按「${label.zh}」门槛，没有一周打破规律。`,
      },
      summary: {
        en: `The largest gap in the table is the week of ${monthDay(anomaly.date, 'en')}: ${contentEn} read-through on ${channelEn} ${
          below ? 'fell' : 'rose'
        } to ${formatPercent(anomaly.rate, 'en')} against a ${anomaly.weeks}-week median of ${formatPercent(anomaly.median, 'en')} — ${ppMagnitude(anomaly.gap_pp, 'en')} ${below ? 'below' : 'above'} it, short of the ${thresholdPp}-point bar for this setting.`,
        zh: `${monthDay(anomaly.date, 'zh')}当周偏离最大：${channelZh}渠道里的${contentZh}阅读率${
          below ? '降到' : '升到'
        } ${formatPercent(anomaly.rate, 'zh')}，而 ${anomaly.weeks} 周中位数是 ${formatPercent(anomaly.median, 'zh')}，相差 ${ppMagnitude(anomaly.gap_pp, 'zh')}，没有达到这一档的 ${thresholdPp} 个百分点门槛。`,
      },
      evidence,
      action: {
        en: `Nothing to chase at this setting. Switch to a lower anomaly bar to look at this week again, or wait for another week of data before rewriting ${contentEn}.`,
        zh: `这一档下暂时不用追查。可以换一档更宽的门槛再看这一周，或等下一周数据再决定是否重写${contentZh}。`,
      },
      caveat: {
        en: `Changing the sensitivity moves this finding in or out without changing any number in the table. The week above is still the largest gap in the full history.`,
        zh: `换一档灵敏度就会让这条结论出现或消失，但表里的数字一个都没变。上面这一周仍是完整历史里偏离最大的一周。`,
      },
      strength: { en: 'Weak', zh: '弱' },
    };
  }

  return {
    id: 'anomaly',
    index: meta.index,
    typeLabel: meta.typeLabel,
    title: {
      en: `One week broke the pattern: ${contentEn} × ${channelEn}.`,
      zh: `有一周打破了规律：${contentZh} × ${channelZh}。`,
    },
    summary: {
      en: `In the week of ${monthDay(anomaly.date, 'en')}, ${contentEn} read-through on ${channelEn} ${
        below ? 'fell' : 'rose'
      } to ${formatPercent(anomaly.rate, 'en')}. The ${anomaly.weeks}-week median is ${formatPercent(anomaly.median, 'en')}. It is the clearest outlier in the table.`,
      zh: `${monthDay(anomaly.date, 'zh')}当周，${channelZh}渠道里的${contentZh}阅读率${
        below ? '降到' : '升到'
      } ${formatPercent(anomaly.rate, 'zh')}，而 ${anomaly.weeks} 周中位数是 ${formatPercent(anomaly.median, 'zh')}。这是整张表里最明显的异常点。`,
    },
    evidence,
    action: {
      en: `Inspect ${channelEn} around ${monthDay(anomaly.date, 'en')}: ${contentEn} read-through was ${ppMagnitude(anomaly.gap_pp, 'en')} ${below ? 'below' : 'above'} its ${anomaly.weeks}-week median. Check distribution, cover or tracking before rewriting ${contentEn}.`,
      zh: `先查${channelZh}渠道在 ${monthDay(anomaly.date, 'zh')}前后的分发、封面或埋点：${contentZh}的阅读率比 ${anomaly.weeks} 周中位数${below ? '低' : '高'} ${ppMagnitude(anomaly.gap_pp, 'zh')}。先确认原因，再决定是否重写${contentZh}。`,
    },
    caveat: meta.caveat,
    strength: meta.strength,
  };
}

function generateStructure(base: BaseAnalysis, rows: DataRow[]): Insight {
  const meta = insightMeta('structure');
  const top = chooseGrowingChannel(base.by_channel) ?? base.by_channel[0];
  const recentImpressions = groupTotals(
    rows,
    base.window.recentWeeks,
    'channel',
    'impressions',
  );
  const leadShare = base.periods.recent.leads === 0 ? 0 : top.recent / base.periods.recent.leads;
  const impressionShare =
    base.periods.recent.impressions === 0
      ? 0
      : (recentImpressions.get(top.label) ?? 0) / base.periods.recent.impressions;
  const growth = relativeChange(top.recent, top.previous);
  const growingChannels = base.by_channel.filter((item) => item.change > 0).length;
  const otherGrowing = growingChannels - (top.change > 0 ? 1 : 0);
  const contentEn = labelChannel(top.label, 'en');
  const contentZh = labelChannel(top.label, 'zh');
  const isGrowing = top.change > 0;
  const recentSpendByChannel = groupTotals(
    rows,
    base.window.recentWeeks,
    'channel',
    'spend',
  );
  const topCostPerLead =
    top.recent > 0 ? (recentSpendByChannel.get(top.label) ?? 0) / top.recent : 0;
  const totalLeadChange = base.periods.recent.leads - base.periods.previous.leads;
  const channelsWithHistory = base.by_channel.filter((item) => item.previous > 0);
  const leastDecline =
    channelsWithHistory.length > 0
      ? channelsWithHistory.reduce((best, item) =>
          item.recent / item.previous > best.recent / best.previous ? item : best,
        )
      : null;
  const totalLeadsEn =
    totalLeadChange < 0
      ? `while total leads fell ${formatInteger(Math.abs(totalLeadChange), 'en')}`
      : totalLeadChange > 0
        ? `while total leads rose ${formatInteger(totalLeadChange, 'en')}`
        : 'while total leads were flat';
  const totalLeadsZh =
    totalLeadChange < 0
      ? `同期总咨询减少 ${formatInteger(Math.abs(totalLeadChange), 'zh')} 条`
      : totalLeadChange > 0
        ? `同期总咨询增加 ${formatInteger(totalLeadChange, 'zh')} 条`
        : '同期总咨询持平';
  const action: Bi = isGrowing
    ? {
        en: `Next check ${contentEn}: it added ${formatInteger(top.change, 'en')} leads${top.previous > 0 ? ` (${formatSignedPercent(growth, 'en')})` : ''} ${totalLeadsEn}. Verify whether the gain is repeatable and comes from a real change in the channel.`,
        zh: `先核对${contentZh}的新增咨询：它新增 ${formatInteger(top.change, 'zh')} 条咨询${top.previous > 0 ? `（${formatSignedPercent(growth, 'zh')}）` : ''}，${totalLeadsZh}。先确认增长是否可重复，以及是否来自渠道变化。`,
      }
    : leastDecline
      ? {
          en: `With no channel growing, ${labelChannel(leastDecline.label, 'en')} held up best (${formatSignedPercent(relativeChange(leastDecline.recent, leastDecline.previous), 'en')}); keep budget flat until growth returns.`,
          zh: `没有渠道实现增长，${labelChannel(leastDecline.label, 'zh')}表现最好（${formatSignedPercent(relativeChange(leastDecline.recent, leastDecline.previous), 'zh')}）；先保持预算不变，等增长回来。`,
        }
      : {
          en: 'Keep budget flat until the channel mix has enough history to compare.',
          zh: '先保持预算不变，等渠道结构有足够的历史再做比较。',
        };
  const title: Bi = isGrowing
    ? {
        en: `${contentEn} is the quiet counterweight.`,
        zh: `${contentZh}是安静的反向支撑。`,
      }
    : {
        en: `${contentEn} holds the largest share as the others shrink.`,
        zh: `${contentZh}在普遍收缩中守住最大占比。`,
      };
  return {
    id: 'structure',
    index: meta.index,
    typeLabel: meta.typeLabel,
    title,
    summary: {
      en: isGrowing
        ? `${contentEn} contributes ${formatPercent(leadShare, 'en')} of leads from ${formatPercent(impressionShare, 'en')} of impressions, and it grew ${formatPercent(growth, 'en')} while ${
            otherGrowing === 0
              ? 'every other channel declined'
              : otherGrowing === 1
                ? 'one other channel also grew'
                : `${otherGrowing} other channels also grew`
          }. ${
            growingChannels === 1
              ? 'It is the only channel pulling in the opposite direction.'
              : 'It is the largest source of channel growth in this window.'
          }`
        : `Every channel lost leads. ${contentEn} holds the largest recent share with ${formatPercent(leadShare, 'en')} of leads. The channel mix is not rotating yet; it is shrinking.`,
      zh: isGrowing
        ? `${contentZh}用 ${formatPercent(impressionShare, 'zh')} 的曝光贡献了 ${formatPercent(leadShare, 'zh')} 的咨询；相比前期增长 ${formatPercent(growth, 'zh')}，${
            otherGrowing === 0
              ? '其余渠道都在下滑'
              : otherGrowing === 1
                ? '还有一个渠道同向增长'
                : `另有 ${otherGrowing} 个渠道同向增长`
          }。${
            growingChannels === 1
              ? '它是唯一朝反方向发力的渠道。'
              : '在这些增长的渠道里，它的增量最大。'
          }`
        : `所有渠道的咨询都在减少。${contentZh}的近期占比最高，贡献了 ${formatPercent(leadShare, 'zh')} 的咨询。结构还没有轮动，只是在整体收缩。`,
    },
    evidence: [
      {
        label: {
          en: `${contentEn} leads`,
          zh: `${contentZh}咨询`,
        },
        value: {
          en: `${formatInteger(top.previous, 'en')} → ${formatInteger(top.recent, 'en')} (${formatSignedPercent(growth, 'en')})`,
          zh: `${formatInteger(top.previous, 'zh')} → ${formatInteger(top.recent, 'zh')}（${formatSignedPercent(growth, 'zh')}）`,
        },
      },
      {
        label: { en: 'Share of leads', zh: '咨询占比' },
        value: {
          en: formatPercent(leadShare, 'en'),
          zh: formatPercent(leadShare, 'zh'),
        },
      },
      {
        label: { en: 'Share of impressions', zh: '曝光占比' },
        value: {
          en: formatPercent(impressionShare, 'en'),
          zh: formatPercent(impressionShare, 'zh'),
        },
      },
    ],
    action,
    caveat: {
      en: `Channel attribution follows the source field in this ${base.meta.source === 'upload' ? 'uploaded table' : 'sample table'}.`,
      zh: `渠道归类依据这${base.meta.source === 'upload' ? '张上传表' : '张合成样本'}中的来源字段。`,
    },
    strength: { en: 'Strong', zh: '强' },
  };
}

function generateEfficiency(base: BaseAnalysis, rows: DataRow[]): Insight {
  const meta = insightMeta('efficiency');
  const previous = base.periods.previous;
  const recent = base.periods.recent;
  const cplDelta = base.delta.cost_per_lead;
  const spendDelta = base.delta.spend;
  const leadsDelta = base.delta.leads;
  const cplDir = cplDelta > 0.005 ? 'up' : cplDelta < -0.005 ? 'down' : 'flat';
  const spendDir = spendDelta > 0.005 ? 'up' : spendDelta < -0.005 ? 'down' : 'flat';
  const leadsDir = leadsDelta > 0.005 ? 'up' : leadsDelta < -0.005 ? 'down' : 'flat';
  const cpl = formatPercent(Math.abs(cplDelta), 'en');
  const cplZh = formatPercent(Math.abs(cplDelta), 'zh');
  const spend = formatPercent(Math.abs(spendDelta), 'en');
  const spendZhPct = formatPercent(Math.abs(spendDelta), 'zh');
  const leads = formatPercent(Math.abs(leadsDelta), 'en');
  const leadsZhPct = formatPercent(Math.abs(leadsDelta), 'zh');
  const spendEn =
    spendDir === 'up'
      ? `spend was up ${spend}`
      : spendDir === 'down'
        ? `spend was down ${spend}`
        : 'spend was flat';
  const leadsEn =
    leadsDir === 'up'
      ? `leads grew ${leads}`
      : leadsDir === 'down'
        ? `leads fell ${leads}`
        : 'leads were flat';
  const spendZh =
    spendDir === 'up'
      ? `投放花费增加 ${spendZhPct}`
      : spendDir === 'down'
        ? `投放花费减少 ${spendZhPct}`
        : '投放花费基本持平';
  const leadsZhText =
    leadsDir === 'up'
      ? `咨询增加 ${leadsZhPct}`
      : leadsDir === 'down'
        ? `咨询减少 ${leadsZhPct}`
        : '咨询基本持平';
  const closingEn =
    cplDir === 'down'
      ? 'The cost line improved; check whether it holds for another period.'
      : spendDir === 'up' && leadsDir === 'down'
        ? 'This is a yield problem more than a spending problem.'
        : spendDir === 'down' && leadsDir === 'down'
          ? 'Each remaining lead cost more because leads fell faster than spend.'
          : spendDir === 'up'
            ? 'Spend grew faster than leads.'
            : 'The cost line moved with spend.';
  const closingZh =
    cplDir === 'down'
      ? '成本线在改善，再看看下一个周期能否守住。'
      : spendDir === 'up' && leadsDir === 'down'
        ? '与其说是花得太多，不如说是产出变差。'
        : spendDir === 'down' && leadsDir === 'down'
          ? '花的钱少了，但咨询降得更多，每个留下的咨询更贵。'
          : spendDir === 'up'
            ? '投放增长快于咨询增长。'
            : '成本随着花费一起变化。';
  const summaryEn =
    cplDir === 'down'
      ? `Cost per lead fell ${cpl}: ${spendEn} while ${leadsEn}. ${closingEn}`
      : cplDir === 'up'
        ? `Cost per lead rose ${cpl}: ${spendEn} while ${leadsEn}. ${closingEn}`
        : `Cost per lead was flat (${formatDeltaPercent(cplDelta, 'en')}): ${spendEn} while ${leadsEn}.`;
  const summaryZh =
    cplDir === 'down'
      ? `单次咨询成本下降 ${cplZh}：${spendZh}，${leadsZhText}。${closingZh}`
      : cplDir === 'up'
        ? `单次咨询成本上涨 ${cplZh}：${spendZh}，${leadsZhText}。${closingZh}`
        : `单次咨询成本基本持平（${formatDeltaPercent(cplDelta, 'zh')}）：${spendZh}，${leadsZhText}。`;
  const topCost = costliestSegment(rows, base);
  const topCostNameEn = topCost
    ? `${labelContent(topCost.contentType, 'en')} on ${labelChannel(topCost.channel, 'en')}`
    : '';
  const topCostNameZh = topCost
    ? `${labelChannel(topCost.channel, 'zh')}渠道里的${labelContent(topCost.contentType, 'zh')}`
    : '';
  const action: Bi = topCost
    ? cplDir === 'up'
      ? {
          en: `Next check ${topCostNameEn}: at ${formatCurrency(topCost.costPerLead, 'en')} per lead it is the costliest active content × channel segment and absorbs ${formatPercent(topCost.spendShare, 'en')} of recent spend. Verify its spend and leads against the source rows.`,
          zh: `下一步查${topCostNameZh}：单次咨询成本 ${formatCurrency(topCost.costPerLead, 'zh')}，是当前最贵的内容 × 渠道组合，占近期花费的 ${formatPercent(topCost.spendShare, 'zh')}。先核对它的花费与咨询原始行。`,
        }
      : cplDir === 'down'
        ? {
            en: `The blended cost fell. Keep the mix stable for one more period; the costliest active segment is ${topCostNameEn} at ${formatCurrency(topCost.costPerLead, 'en')} per lead (${formatPercent(topCost.spendShare, 'en')} of recent spend).`,
            zh: `单次咨询成本下降。先保持投放组合不变，再看一个周期；当前最贵的内容 × 渠道组合是${topCostNameZh}，单次咨询成本 ${formatCurrency(topCost.costPerLead, 'zh')}，占近期花费的 ${formatPercent(topCost.spendShare, 'zh')}。`,
          }
        : {
            en: `Cost per lead held. Before scaling, recheck the costliest active segment, ${topCostNameEn}, at ${formatCurrency(topCost.costPerLead, 'en')} per lead.`,
            zh: `单次咨询成本持平。扩大预算前，先复查当前最贵的内容 × 渠道组合：${topCostNameZh}，单次咨询成本 ${formatCurrency(topCost.costPerLead, 'zh')}。`,
          }
    : cplDir === 'up'
      ? {
          en: 'Next check: split spend and leads to verify where cost per lead changed, starting with the most expensive active segments.',
          zh: '下一步查：按花费和咨询拆分，核对单次咨询成本的变化，先从当前最贵的内容细分查起。',
        }
      : {
          en: 'Keep the mix stable for one more period to confirm the cost gain holds.',
          zh: '先保持投放组合不变，再看一个周期确认成本改善能守住。',
        };
  return {
    id: 'efficiency',
    index: meta.index,
    typeLabel: meta.typeLabel,
    title: {
      en: `A lead now costs ${formatCurrency(recent.cost_per_lead, 'en')}.`,
      zh: `一条咨询，现在要 ${formatCurrency(recent.cost_per_lead, 'zh')}。`,
    },
    summary: { en: summaryEn, zh: summaryZh },
    evidence: [
      {
        label: { en: 'Cost per lead', zh: '单次咨询成本' },
        value: {
          en: `${formatCurrency(previous.cost_per_lead, 'en')} → ${formatCurrency(recent.cost_per_lead, 'en')}`,
          zh: `${formatCurrency(previous.cost_per_lead, 'zh')} → ${formatCurrency(recent.cost_per_lead, 'zh')}`,
        },
      },
      {
        label: { en: 'Spend', zh: '投放花费' },
        value: {
          en: `${formatCurrencyCompact(previous.spend, 'en')} → ${formatCurrencyCompact(recent.spend, 'en')}`,
          zh: `${formatCurrencyCompact(previous.spend, 'zh')} → ${formatCurrencyCompact(recent.spend, 'zh')}`,
        },
      },
      {
        label: { en: 'Leads', zh: '引流咨询' },
        value: {
          en: `${formatInteger(previous.leads, 'en')} → ${formatInteger(recent.leads, 'en')}`,
          zh: `${formatInteger(previous.leads, 'zh')} → ${formatInteger(recent.leads, 'zh')}`,
        },
      },
    ],
    action,
    caveat: {
      en: `Unit cost is blended across all channels in this ${base.meta.source === 'upload' ? 'uploaded table' : 'sample'}.`,
      zh: `单次咨询成本是这${base.meta.source === 'upload' ? '张上传表' : '张合成样本'}中所有渠道混合后的数值。`,
    },
    strength: { en: 'Strong', zh: '强' },
  };
}

function generateInsights(base: BaseAnalysis, rows: DataRow[]): Insight[] {
  if (
    base.meta.source === 'sample' &&
    base.window.id === 'review' &&
    base.anomalySensitivity === 'standard'
  ) {
    return presetInsights;
  }
  return [
    generateTrend(base, rows),
    generateDriver(base, rows),
    generateAnomaly(base),
    generateStructure(base, rows),
    generateEfficiency(base, rows),
  ];
}

function readRateDirection(value: number) {
  return value < -0.75 ? 'down' : value > 0.75 ? 'up' : 'flat';
}

function pointAmount(value: number, lang: 'en' | 'zh') {
  return lang === 'zh'
    ? `${formatNumber(Math.abs(value), lang, 1)} 个百分点`
    : `${formatNumber(Math.abs(value), lang, 1)} points`;
}

function synthesisTrendClause(base: BaseAnalysis): Bi {
  const impressionsFlat = Math.abs(base.delta.impressions) < 0.005;
  const impressionsEn = impressionsFlat
    ? 'impressions held flat'
    : base.delta.impressions > 0
      ? `impressions rose ${formatPercent(Math.abs(base.delta.impressions), 'en')}`
      : `impressions fell ${formatPercent(Math.abs(base.delta.impressions), 'en')}`;
  const impressionsZh = impressionsFlat
    ? '曝光基本持平'
    : base.delta.impressions > 0
      ? `曝光上升 ${formatPercent(Math.abs(base.delta.impressions), 'zh')}`
      : `曝光下降 ${formatPercent(Math.abs(base.delta.impressions), 'zh')}`;
  const direction = readRateDirection(base.delta.read_rate_pp);
  const rateEn =
    direction === 'down'
      ? `read-through fell ${pointAmount(base.delta.read_rate_pp, 'en')}`
      : direction === 'up'
        ? `read-through rose ${pointAmount(base.delta.read_rate_pp, 'en')}`
        : `read-through held near ${formatPercent(base.periods.recent.read_rate, 'en')}`;
  const rateZh =
    direction === 'down'
      ? `阅读率下降 ${pointAmount(base.delta.read_rate_pp, 'zh')}`
      : direction === 'up'
        ? `阅读率上升 ${pointAmount(base.delta.read_rate_pp, 'zh')}`
        : `阅读率持平在 ${formatPercent(base.periods.recent.read_rate, 'zh')}`;
  return {
    en: `Over the latest ${base.window.recentCount} weeks, ${rateEn} while ${impressionsEn}`,
    zh: `最近 ${base.window.recentCount} 周，${impressionsZh}，${rateZh}`,
  };
}

function synthesisDriverClause(base: BaseAnalysis): Bi {
  const totalChange = base.periods.recent.leads - base.periods.previous.leads;
  const row = chooseDriver(base.by_content, totalChange);
  if (!row) {
    return {
      en: 'lead movement was concentrated in one format',
      zh: '咨询变化集中在一个内容类型',
    };
  }
  const contentEn = labelContent(row.label, 'en');
  const contentZh = labelContent(row.label, 'zh');
  const mixed =
    base.by_content.some((item) => item.change > 0) &&
    base.by_content.some((item) => item.change < 0);
  const share = totalChange === 0 ? 0 : row.change / totalChange;
  if (totalChange < 0) {
    return mixed
      ? {
          en: `${contentEn} was the biggest drag on leads`,
          zh: `${contentZh}是咨询下降的最大拖累项`,
        }
      : {
          en: `${contentEn} carried ${formatPercent(Math.abs(share), 'en', 0)} of the lead decline`,
          zh: `${contentZh}贡献了 ${formatPercent(Math.abs(share), 'zh', 0)} 的咨询降幅`,
        };
  }
  if (totalChange > 0) {
    return mixed
      ? {
          en: `${contentEn} was the biggest lift to leads`,
          zh: `${contentZh}是咨询增长的最大来源`,
        }
      : {
          en: `${contentEn} drove ${formatPercent(Math.abs(share), 'en', 0)} of the lead growth`,
          zh: `${contentZh}贡献了 ${formatPercent(Math.abs(share), 'zh', 0)} 的咨询增量`,
        };
  }
  return {
    en: `${contentEn} moved the most while leads were flat`,
    zh: `${contentZh}是咨询持平下变化最大的一项`,
  };
}

function synthesisStructureClause(base: BaseAnalysis): Bi {
  const top = chooseGrowingChannel(base.by_channel);
  if (!top) {
    return {
      en: 'no channel grew',
      zh: '没有渠道增长',
    };
  }
  const channelEn = labelChannel(top.label, 'en');
  const channelZh = labelChannel(top.label, 'zh');
  const growing = base.by_channel.filter((row) => row.change > 0).length;
  if (growing === 1) {
    return {
      en: `${channelEn} was the only channel still growing`,
      zh: `${channelZh}是录得增长的渠道`,
    };
  }
  if (growing > 1) {
    return {
      en: `${channelEn} was the largest source of channel growth`,
      zh: `${channelZh}是渠道增量的最大来源`,
    };
  }
  return {
    en: `no channel grew and ${channelEn} held the largest share`,
    zh: `没有渠道增长，${channelZh}守住了最大占比`,
  };
}

function synthesisAnomalyClause(base: BaseAnalysis): Bi {
  const anomaly = base.anomaly;
  const contentEn = labelContent(anomaly.contentType, 'en');
  const contentZh = labelContent(anomaly.contentType, 'zh');
  const channelEn = labelChannel(anomaly.channel, 'en');
  const channelZh = labelChannel(anomaly.channel, 'zh');
  const below = anomaly.rate < anomaly.median;
  if (!anomaly.significant) {
    const label = anomalySensitivityLabel(base.anomalySensitivity);
    return {
      en: `a full-history check found no week past the ${label.en.toLowerCase()} bar of ${anomaly.thresholdPp} points: the largest gap is ${contentEn} read-through on ${channelEn} in the week of ${monthDay(anomaly.date, 'en')}, ${ppMagnitude(anomaly.gap_pp, 'en')} ${below ? 'below' : 'above'} its ${anomaly.weeks}-week median`,
      zh: `异常检查在「${label.zh}」门槛（偏离中位数 ${anomaly.thresholdPp} 个百分点）下没有发现异常周：偏离最大的是 ${monthDay(anomaly.date, 'zh')}当周，${channelZh}渠道里的${contentZh}阅读率比 ${anomaly.weeks} 周中位数${below ? '低' : '高'} ${ppMagnitude(anomaly.gap_pp, 'zh')}`,
    };
  }
  return {
    en: `a full-history check flags the week of ${monthDay(anomaly.date, 'en')}: ${contentEn} read-through on ${channelEn} ${below ? 'fell' : 'rose'} to ${formatPercent(anomaly.rate, 'en')} against a ${formatPercent(anomaly.median, 'en')} median`,
    zh: `异常检查显示，${monthDay(anomaly.date, 'zh')}当周，${channelZh}渠道里的${contentZh}阅读率${below ? '降到' : '升到'} ${formatPercent(anomaly.rate, 'zh')}，而 ${anomaly.weeks} 周中位数是 ${formatPercent(anomaly.median, 'zh')}`,
  };
}

function synthesisEfficiencyClause(base: BaseAnalysis): Bi {
  const cost = formatCurrency(base.periods.recent.cost_per_lead, 'en');
  const costZh = formatCurrency(base.periods.recent.cost_per_lead, 'zh');
  const delta = base.delta.cost_per_lead;
  if (delta > 0.005) {
    return {
      en: `a lead now costs ${cost}, up ${formatPercent(delta, 'en')}`,
      zh: `单次咨询成本升至 ${costZh}，较前期上升 ${formatPercent(delta, 'zh')}`,
    };
  }
  if (delta < -0.005) {
    return {
      en: `a lead now costs ${cost}, down ${formatPercent(Math.abs(delta), 'en')}`,
      zh: `单次咨询成本降至 ${costZh}，较前期下降 ${formatPercent(Math.abs(delta), 'zh')}`,
    };
  }
  return {
    en: `a lead now costs ${cost}, little changed from the prior period`,
    zh: `单次咨询成本持平在 ${costZh}`,
  };
}

function joinSynthesisClauses(clauses: Bi[], lang: 'en' | 'zh') {
  if (clauses.length === 0) return '';
  if (lang === 'zh') return clauses.map((clause) => clause.zh).join('；');
  if (clauses.length === 1) return clauses[0].en;
  return clauses.map((clause) => clause.en).join(', and ');
}

function buildSynthesis(base: BaseAnalysis, insights: { id: string }[]): Bi {
  const active = new Set(insights.map((insight) => insight.id));
  const groups: Bi[][] = [];
  const performance: Bi[] = [];
  if (active.has('trend')) performance.push(synthesisTrendClause(base));
  if (active.has('driver')) performance.push(synthesisDriverClause(base));
  if (performance.length > 0) groups.push(performance);

  const mix: Bi[] = [];
  if (active.has('structure')) mix.push(synthesisStructureClause(base));
  if (active.has('anomaly')) mix.push(synthesisAnomalyClause(base));
  if (mix.length > 0) groups.push(mix);

  if (active.has('efficiency')) groups.push([synthesisEfficiencyClause(base)]);

  if (groups.length === 0) {
    return { en: 'No findings selected.', zh: '没有选中发现。' };
  }
  const en = groups
    .map((group) => capitalize(joinSynthesisClauses(group, 'en')))
    .map((sentence) => `${sentence}.`)
    .join(' ');
  const zh = groups
    .map((group) => `${joinSynthesisClauses(group, 'zh')}。`)
    .join('');
  return { en, zh };
}

function buildReportTitle(
  base: BaseAnalysis,
  insights: { id: string; title: Bi }[],
) {
  const trend = insights.find((insight) => insight.id === 'trend');
  const structure = insights.find((insight) => insight.id === 'structure');
  const trendDirection = readRateDirection(base.delta.read_rate_pp);
  const trendShort =
    trendDirection === 'down'
      ? { en: 'Read-through is falling', zh: '阅读率在退潮' }
      : trendDirection === 'up'
        ? { en: 'Read-through is rising', zh: '阅读率在回升' }
        : { en: 'Read-through is holding', zh: '阅读率走平' };
  if (trend && structure) {
    const topChannelLabel = base.highlights.structureChannel;
    const topChannel = base.by_channel.find((row) => row.label === topChannelLabel);
    const growing = (topChannel?.change ?? 0) > 0;
    const channelEn = labelChannel(topChannelLabel ?? '', 'en');
    const channelZh = labelChannel(topChannelLabel ?? '', 'zh');
    return {
      en: `${trendShort.en}. ${
        growing ? `${channelEn} is the counterweight.` : 'No channel is holding.'
      }`,
      zh: `${trendShort.zh}，${growing ? `${channelZh}在托底。` : '没有渠道在托底。'}`,
    };
  }
  if (trend) {
    return {
      en: `${trendShort.en}.`,
      zh: `${trendShort.zh}。`,
    };
  }
  if (structure) return structure.title;
  return insights[0]?.title ?? {
    en: 'No findings selected.',
    zh: '没有选中发现。',
  };
}

function buildMethod(base: BaseAnalysis): Bi {
  const meta = base.meta;
  const sensitivity = anomalySensitivityLabel(base.anomalySensitivity);
  const thresholdPp = base.anomaly.thresholdPp;
  if (meta.source === 'upload') {
    return {
      en: `Source: uploaded file “${meta.file}” · ${meta.weeks} weeks · ${meta.rows} rows · about ${meta.rowsPerWeek} segments per week. Comparison: the latest ${base.window.recentCount} weeks against the ${base.window.previousCount} weeks before. The anomaly check scans the full ${meta.weeks}-week history at ${sensitivity.en.toLowerCase()} sensitivity: a week counts as an anomaly only when its read-through sits ${thresholdPp} points or more away from its own median. Read-through = reads ÷ impressions. Cost per lead = spend ÷ leads. All figures are computed locally in the browser from the uploaded file.`,
      zh: `来源：上传文件「${meta.file}」· ${meta.weeks} 周 · ${meta.rows} 行 · 每周约 ${meta.rowsPerWeek} 个细分。对比口径：最近 ${base.window.recentCount} 周对比前 ${base.window.previousCount} 周；异常检查使用完整 ${meta.weeks} 周历史，当前灵敏度「${sensitivity.zh}」：偏离中位数 ${thresholdPp} 个百分点及以上才算异常周。阅读率 = 阅读量 ÷ 曝光量；单次咨询成本 = 投放花费 ÷ 引流咨询。全部数字在浏览器内由上传文件即时计算。`,
    };
  }
  return {
    en: `Sample: ${meta.weeks} weeks · ${meta.rows} rows · ${meta.rowsPerWeek} segments per week. Comparison: the latest ${base.window.recentCount} weeks against the ${base.window.previousCount} weeks before. The anomaly check scans the full ${meta.weeks}-week history at ${sensitivity.en.toLowerCase()} sensitivity: a week counts as an anomaly only when its read-through sits ${thresholdPp} points or more away from its own median. Read-through = reads ÷ impressions. Cost per lead = spend ÷ leads. All figures are computed locally in the browser from the bundled synthetic sample.`,
    zh: `样本：${meta.weeks} 周 · ${meta.rows} 行 · 每周 ${meta.rowsPerWeek} 个细分。对比口径：最近 ${base.window.recentCount} 周对比前 ${base.window.previousCount} 周；异常检查使用完整 ${meta.weeks} 周历史，当前灵敏度「${sensitivity.zh}」：偏离中位数 ${thresholdPp} 个百分点及以上才算异常周。阅读率 = 阅读量 ÷ 曝光量；单次咨询成本 = 投放花费 ÷ 引流咨询。全部数字在浏览器内由内置合成样本即时计算。`,
  };
}

export function buildAnalysis({
  windowId,
  skills,
  dataset,
  anomalySensitivity = 'standard',
}: {
  windowId: WindowId;
  skills: InsightType[];
  dataset: Dataset;
  anomalySensitivity?: AnomalySensitivity;
}): Analysis {
  const base = buildBase(windowId, dataset, anomalySensitivity);
  const allInsights = generateInsights(base, dataset.rows);
  const activeInsights = allInsights.filter((insight) => skills.includes(insight.id));
  const allSkills = presetInsights.every((insight) => skills.includes(insight.id));
  const canonical =
    base.meta.source === 'sample' &&
    base.window.id === 'review' &&
    allSkills &&
    anomalySensitivity === 'standard';
  const synthesis: Bi = canonical
    ? presetSynthesis
    : buildSynthesis(base, activeInsights);
  const reportTitle: Bi = canonical
    ? presetReport.title
    : buildReportTitle(base, activeInsights);
  return {
    ...base,
    insights: activeInsights,
    synthesis,
    reportCopy: {
      title: reportTitle,
      standfirst: canonical ? presetReport.standfirst : synthesis,
      kicker: base.window.id === 'review' ? presetReport.kicker : base.window.kicker,
      method: buildMethod(base),
      source:
        base.meta.source === 'sample'
          ? presetReport.source
          : {
              en: `Source: uploaded file · ${base.meta.file}`,
              zh: `来源：上传文件 · ${base.meta.file}`,
            },
      closing: presetReport.closing,
    },
    skills: [...skills],
  };
}

export function buildReportCopyWithAdopted(
  analysis: Analysis,
  adopted: Set<string>,
  customInsights: { id: string; title: Bi; summary: Bi }[] = [],
): AnalysisReportCopy {
  const builtInCopy = analysis.insights.filter((insight) => adopted.has(insight.id));
  const customCopy = customInsights.filter((insight) => adopted.has(insight.id));
  const copyInsights = [...builtInCopy, ...customCopy];
  const allSkills = presetInsights.every((insight) => adopted.has(insight.id));
  const canonical =
    analysis.meta.source === 'sample' &&
    analysis.window.id === 'review' &&
    allSkills &&
    copyInsights.length === presetInsights.length &&
    customInsights.length === 0 &&
    analysis.anomalySensitivity === 'standard';
  const synthesis = canonical
    ? presetSynthesis
    : builtInCopy.length === 0 && customCopy.length > 0
      ? {
          en: customCopy.map((insight) => insight.summary.en).join(' '),
          zh: customCopy.map((insight) => insight.summary.zh).join(''),
        }
      : buildSynthesis(analysis, copyInsights);
  return {
    title: canonical ? presetReport.title : buildReportTitle(analysis, copyInsights),
    standfirst: canonical ? presetReport.standfirst : synthesis,
    kicker: analysis.reportCopy.kicker,
    method: analysis.reportCopy.method,
    source: analysis.reportCopy.source,
    closing: analysis.reportCopy.closing,
  };
}
