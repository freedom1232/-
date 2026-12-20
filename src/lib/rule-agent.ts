import type { AnomalySensitivity } from './configurator';
import { t, type Lang } from './i18n';
import type { InsightType } from './sample';
import { runTool, type ToolContext, type ToolName, type ToolReceipt } from './tools';

export type AgentAnswer = {
  text: string;
  receipts: ToolReceipt[];
  mode: 'model' | 'rule';
  fallbackReason?: 'no-key' | 'error';
  /** Short, already-human-readable reason shown next to `fallbackReason: 'error'`. */
  fallbackDetail?: string;
};

type PlannedCall = { name: ToolName; args: Record<string, unknown> };

type BreakdownDimension = 'content' | 'channel' | 'topic';
type BreakdownMetric = 'leads' | 'reads' | 'impressions';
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

const ANOMALY = /异常|哪一周|哪周|最差|打破规律|不正常|anomal|unusual|outlier|worst|which week|spike|dip|break the pattern/;
const BREAKDOWN = /渠道|内容类型|内容形式|主题|话题|结构|拆分|分布|channel|content type|topic|structure|mix|breakdown|segment/;
const FINDINGS = /结论|发现|值得写|哪些点|要点|洞察|finding|conclusion|takeaway|insight|highlight|what should i write/;
const OVERVIEW = /概况|总结|概要|数据范围|这张表|什么数据|多少周|overview|summary|summarize|what data|dataset|describe/;

function detectSensitivity(q: string): AnomalySensitivity | undefined {
  if (/严格|\bstrict\b|\b10\b|10\s*(?:个)?(?:百分点|pp|points?)/.test(q)) return 'strict';
  if (/只看重大|重大|\bmajor\b|\b20\b|20\s*(?:个)?(?:百分点|pp|points?)/.test(q)) return 'major';
  return undefined;
}

function detectDimension(q: string): BreakdownDimension {
  if (/渠道|channel|来源|source/.test(q)) return 'channel';
  if (/内容类型|内容形式|内容|content|format/.test(q)) return 'content';
  if (/主题|话题|topic|theme/.test(q)) return 'topic';
  return 'channel';
}

function detectBreakdownMetric(q: string): BreakdownMetric {
  if (/曝光|impression/.test(q)) return 'impressions';
  if (/阅读量|\breads?\b|浏览量/.test(q)) return 'reads';
  return 'leads';
}

function detectSkill(q: string): InsightType | undefined {
  if (/趋势|\btrend\b/.test(q)) return 'trend';
  if (/拆解|原因|driver/.test(q)) return 'driver';
  if (/异常|anomal/.test(q)) return 'anomaly';
  if (/结构|structure/.test(q)) return 'structure';
  if (/成本|效率|efficiency/.test(q)) return 'efficiency';
  return undefined;
}

function detectMetric(q: string): MetricId | null {
  if (/阅读率|read[\s-]?through|read rate/.test(q)) return 'read_rate';
  if (/互动率|engagement rate/.test(q)) return 'engagement_rate';
  if (/获客成本|单次咨询成本|线索成本|咨询成本|cost per lead|\bcpl\b/.test(q)) return 'cost_per_lead';
  if (/每千次|千次阅读|涨粉|新增关注|followers?/.test(q)) return 'followers_per_1k_reads';
  if (/曝光|impression/.test(q)) return 'impressions';
  if (/阅读量|阅读|\breads?\b|浏览量|pageviews?/.test(q)) return 'reads';
  if (/互动|engagement/.test(q)) return 'engagements';
  if (/线索|咨询|leads?/.test(q)) return 'leads';
  if (/花费|投放|预算|spend|budget/.test(q)) return 'spend';
  return null;
}

function isRateMetric(metric: MetricId): boolean {
  return (
    metric === 'read_rate' ||
    metric === 'engagement_rate' ||
    metric === 'cost_per_lead' ||
    metric === 'followers_per_1k_reads'
  );
}

function planCalls(question: string): PlannedCall[] | null {
  const q = question.toLowerCase();
  const calls: PlannedCall[] = [];
  const metric = detectMetric(q);
  const breakdown = BREAKDOWN.test(q);
  const rateMetric = metric !== null && isRateMetric(metric);

  if (ANOMALY.test(q)) {
    const sensitivity = detectSensitivity(q);
    calls.push({ name: 'find_anomaly', args: sensitivity ? { sensitivity } : {} });
  }
  if (breakdown && !rateMetric) {
    calls.push({
      name: 'breakdown_by',
      args: { dimension: detectDimension(q), metric: detectBreakdownMetric(q) },
    });
  }
  if (FINDINGS.test(q)) {
    const skill = detectSkill(q);
    calls.push({ name: 'list_findings', args: skill ? { skill } : {} });
  }
  if (metric && (rateMetric || !breakdown)) {
    calls.push({ name: 'explain_metric', args: { metric } });
  }
  if (OVERVIEW.test(q)) {
    calls.push({ name: 'get_dataset_summary', args: {} });
    calls.push({ name: 'get_period_totals', args: {} });
  }
  return calls.length > 0 ? calls : null;
}

export function suggestedQuestions(lang: Lang): string[] {
  if (lang === 'zh') {
    return [
      '哪一周最异常？',
      '渠道结构有什么变化？',
      '阅读率是怎么算的？',
      '这张表覆盖了什么数据？',
    ];
  }
  return [
    'Which week was the most unusual?',
    'How did the channel mix change?',
    'How is read-through calculated?',
    'What does this table cover?',
  ];
}

function collect(
  calls: PlannedCall[],
  ctx: ToolContext,
): { texts: string[]; receipts: ToolReceipt[] } {
  const texts: string[] = [];
  const receipts: ToolReceipt[] = [];
  for (const call of calls) {
    const result = runTool(call.name, call.args, ctx);
    receipts.push(result.receipt);
    if (result.ok) texts.push(result.text);
  }
  return { texts, receipts };
}

/**
 * Deterministic, offline answers: the same question on the same analysis
 * always produces the same text and the same tool receipts. Used when no
 * model key is configured and as the fallback when a model call fails.
 */
export function answerWithRules(question: string, ctx: ToolContext): AgentAnswer {
  const { lang } = ctx;
  const planned = planCalls(question);
  if (!planned) {
    const { texts, receipts } = collect(
      [
        { name: 'get_dataset_summary', args: {} },
        { name: 'list_findings', args: {} },
      ],
      ctx,
    );
    const hints = suggestedQuestions(lang).join(lang === 'zh' ? '；' : '; ');
    texts.push(
      t(
        lang,
        `I could not match that to a specific check, so here is what the table holds. Try asking: ${hints}.`,
        `这个问题没有匹配到具体的分析，先给你数据概况。可以这样问：${hints}。`,
      ),
    );
    return { text: texts.join(lang === 'zh' ? '' : ' '), receipts, mode: 'rule' };
  }
  const { texts, receipts } = collect(planned, ctx);
  return { text: texts.join(lang === 'zh' ? '' : ' '), receipts, mode: 'rule' };
}
