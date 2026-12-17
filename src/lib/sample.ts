import type { Bi } from './i18n';
import rawJson from '../../data/sample-analysis.json';

type GroupRow = {
  label: string;
  previous: number;
  recent: number;
  change: number;
  share_of_change: number;
};

type WeeklyPoint = {
  date: string;
  impressions: number;
  reads: number;
  engagements: number;
  leads: number;
  spend: number;
  read_rate: number;
};

export type RawAnalysis = {
  meta: {
    rows: number;
    weeks: number;
    range: string;
    content_types: string[];
    channels: string[];
    topics: string[];
  };
  periods: {
    recent: Record<string, number>;
    previous: Record<string, number>;
  };
  delta: {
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
  weekly: WeeklyPoint[];
  by_content: GroupRow[];
  by_channel: GroupRow[];
  by_topic: GroupRow[];
  anomaly: {
    date: string;
    rate: number;
    median: number;
    gap_pp: number;
    weekly: { date: string; read_rate: number; reads: number; impressions: number }[];
    series_label: string;
  };
  notes: {
    derived_metrics: { name: string; formula: string }[];
    latest_week: string;
  };
};

export const raw = rawJson as unknown as RawAnalysis;

export const dataset = {
  title: {
    en: 'Content Growth / Weekly',
    zh: '内容增长周报',
  } satisfies Bi,
  subtitle: {
    en: 'A synthetic four-week review of 768 rows.',
    zh: '一份基于 768 行合成数据的四周复盘。',
  } satisfies Bi,
  file: 'content-growth-weekly.csv',
  sampleLabel: { en: 'Synthetic sample', zh: '合成样本' } satisfies Bi,
  localLabel: { en: 'Local only', zh: '本地处理' } satisfies Bi,
};

export const contentLabels: Record<string, Bi> = {
  图文: { en: 'Image + text', zh: '图文' },
  视频: { en: 'Video', zh: '视频' },
  直播: { en: 'Live', zh: '直播' },
  问答: { en: 'Q&A', zh: '问答' },
};

export const channelLabels: Record<string, Bi> = {
  推荐: { en: 'Recommendation', zh: '推荐' },
  搜索: { en: 'Search', zh: '搜索' },
  关注: { en: 'Follow', zh: '关注' },
  活动: { en: 'Campaign', zh: '活动' },
};

export type InsightType = 'trend' | 'driver' | 'anomaly' | 'structure' | 'efficiency';

export type Insight = {
  id: InsightType;
  index: string;
  typeLabel: Bi;
  title: Bi;
  summary: Bi;
  evidence: { label: Bi; value: Bi }[];
  action: Bi;
  caveat: Bi;
  strength: Bi;
};

export const synthesis: Bi = {
  en: 'Read-through is slipping — down 3.4 points in four weeks — and video carries two-thirds of the lead decline. Search is the one channel still growing.',
  zh: '阅读率在退潮——四周内下降 3.4 个百分点，视频贡献了约三分之二的咨询降幅。搜索是唯一仍在增长的渠道。',
};

export const insights: Insight[] = [
  {
    id: 'trend',
    index: '01',
    typeLabel: { en: 'Trend', zh: '趋势' },
    title: {
      en: 'Read-through is slipping while impressions hold.',
      zh: '曝光没退，阅读率先退。',
    },
    summary: {
      en: 'Impressions were flat (−0.1%), but reads fell 9.4% and read-through dropped from 36.1% to 32.7%. The audience is still seeing the content; fewer people are staying to read it.',
      zh: '曝光量基本持平（−0.1%），阅读量下降 9.4%，阅读率从 36.1% 跌到 32.7%。人还在看到内容，愿意读下去的人却少了。',
    },
    evidence: [
      { label: { en: 'Read-through', zh: '阅读率' }, value: { en: '36.1% → 32.7%', zh: '36.1% → 32.7%' } },
      { label: { en: 'Reads', zh: '阅读量' }, value: { en: '2.19M → 1.99M', zh: '219 万 → 199 万' } },
      {
        label: { en: 'Impressions', zh: '曝光量' },
        value: { en: '6.08M → 6.07M', zh: '608 万 → 607 万' },
      },
    ],
    action: {
      en: 'Check the first three seconds of video and the first screen of image + text posts. The drop is about staying, not reach.',
      zh: '先检查视频的前三秒和图文的首屏。掉的是停留，不是触达。',
    },
    caveat: {
      en: 'Last four weeks against the four before. This is a comparison, not a controlled experiment.',
      zh: '最近四周对比前四周，是一项观察对比，不是受控实验。',
    },
    strength: { en: 'Strong', zh: '强' },
  },
  {
    id: 'driver',
    index: '02',
    typeLabel: { en: 'Driver', zh: '归因' },
    title: {
      en: 'Video carries two-thirds of the lead decline.',
      zh: '视频背走了三分之二的咨询降幅。',
    },
    summary: {
      en: 'Video leads fell by 2,190, accounting for 67% of the total decline. Live, image + text and Q&A each lost far less. The slide is concentrated in one content type.',
      zh: '视频带来的咨询减少 2,190 条，占总降幅的 67%。直播、图文和问答的降幅小得多。下滑高度集中在一种内容类型上。',
    },
    evidence: [
      { label: { en: 'Video leads', zh: '视频咨询' }, value: { en: '7,912 → 5,722', zh: '7,912 → 5,722' } },
      { label: { en: 'Total decline', zh: '咨询总降幅' }, value: { en: '−3,285', zh: '−3,285' } },
      { label: { en: 'Share of decline', zh: '占降幅' }, value: { en: '67%', zh: '67%' } },
    ],
    action: {
      en: 'Split video by channel before changing the content plan. If recommendation is the only source of the drop, the answer may be distribution, not the format.',
      zh: '先按渠道拆分视频，再改内容计划。如果只有推荐流量在掉，问题可能出在分发，不在视频形式。',
    },
    caveat: {
      en: 'Contribution describes the arithmetic of the change; it does not prove that video caused it.',
      zh: '贡献度只描述变化的算术结构，不等于视频导致了下降。',
    },
    strength: { en: 'Strong', zh: '强' },
  },
  {
    id: 'anomaly',
    index: '03',
    typeLabel: { en: 'Anomaly', zh: '异常' },
    title: {
      en: 'One week broke the pattern: video × recommendation.',
      zh: '有一周打破了规律：视频 × 推荐。',
    },
    summary: {
      en: 'In the week of 23 November, video read-through on the recommendation channel fell to 14.6%. The 12-week median is 31.9%. It is the clearest outlier in the table.',
      zh: '11 月 23 日当周，推荐渠道里的视频阅读率降到 14.6%，而 12 周中位数是 31.9%。这是整张表里最明显的异常点。',
    },
    evidence: [
      { label: { en: '23 Nov', zh: '11 月 23 日' }, value: { en: '14.6%', zh: '14.6%' } },
      { label: { en: '12-week median', zh: '12 周中位数' }, value: { en: '31.9%', zh: '31.9%' } },
      { label: { en: 'Gap', zh: '偏离' }, value: { en: '−17.3 pp', zh: '−17.3 个百分点' } },
    ],
    action: {
      en: "Pull that week's recommendation feed and check for a distribution change, a cover swap or a tracking break before rewriting the content.",
      zh: '先查那一周推荐流的流量变化、封面更换或埋点断档，再决定要不要重写内容。',
    },
    caveat: {
      en: 'A single week can be noise. The finding is specific to one type × channel segment.',
      zh: '单周可能是噪声。这个结论只对应一种内容类型与渠道的组合。',
    },
    strength: { en: 'Moderate', zh: '中' },
  },
  {
    id: 'structure',
    index: '04',
    typeLabel: { en: 'Structure', zh: '结构' },
    title: {
      en: 'Search is the quiet counterweight.',
      zh: '搜索是安静的反向支撑。',
    },
    summary: {
      en: 'Search contributes 31.2% of leads from 22.4% of impressions, and it grew 6.9% while every other channel declined. It is small, but it is the only channel pulling in the opposite direction.',
      zh: '搜索用 22.4% 的曝光贡献了 31.2% 的咨询，并在其他渠道都下滑时增长了 6.9%。体量不大，但它是唯一朝反方向发力的渠道。',
    },
    evidence: [
      {
        label: { en: 'Search leads', zh: '搜索咨询' },
        value: { en: '7,404 → 7,914 (+6.9%)', zh: '7,404 → 7,914（+6.9%）' },
      },
      { label: { en: 'Share of leads', zh: '咨询占比' }, value: { en: '31.2%', zh: '31.2%' } },
      {
        label: { en: 'Share of impressions', zh: '曝光占比' },
        value: { en: '22.4%', zh: '22.4%' },
      },
    ],
    action: {
      en: 'Run a small 10% budget test on search. It is a cheap way to find out whether the channel can take more demand.',
      zh: '给搜索做一个 10% 的小预算试验。用较低成本验证它能否承接更多需求。',
    },
    caveat: {
      en: 'Channel attribution follows the source field in this sample table.',
      zh: '渠道归因依据这张合成样本中的来源字段。',
    },
    strength: { en: 'Strong', zh: '强' },
  },
  {
    id: 'efficiency',
    index: '05',
    typeLabel: { en: 'Efficiency', zh: '效率' },
    title: {
      en: 'A lead now costs ¥2.59.',
      zh: '一条咨询，现在要 ¥2.59。',
    },
    summary: {
      en: 'Cost per lead rose 19.4%: spend was up 5.7% while leads fell 11.5%. This is a yield problem more than a spending problem.',
      zh: '单次咨询成本上涨 19.4%：投放花费增加 5.7%，咨询却减少 11.5%。与其说是花得太多，不如说是产出变差。',
    },
    evidence: [
      {
        label: { en: 'Cost per lead', zh: '单次咨询成本' },
        value: { en: '¥2.17 → ¥2.59', zh: '¥2.17 → ¥2.59' },
      },
      {
        label: { en: 'Spend', zh: '投放花费' },
        value: { en: '¥62.1k → ¥65.7k', zh: '¥6.21 万 → ¥6.57 万' },
      },
      { label: { en: 'Leads', zh: '引流咨询' }, value: { en: '28,671 → 25,386', zh: '28,671 → 25,386' } },
    ],
    action: {
      en: 'Before adding budget, fix where yield fell: video read-through on recommendation, then the most expensive video segments.',
      zh: '在加预算之前，先修产出下降的地方：推荐流里的视频阅读率，然后是成本最高的视频细分。',
    },
    caveat: {
      en: 'Unit cost is blended across all channels in this sample.',
      zh: '单次咨询成本是所有渠道混合后的数值。',
    },
    strength: { en: 'Strong', zh: '强' },
  },
];

export const report = {
  title: {
    en: 'Read-through is falling. Search is holding.',
    zh: '阅读率在退潮，搜索在托底。',
  } satisfies Bi,
  standfirst: {
    en: 'Impressions held and attention slipped. Video did most of the damage, one week stands out, and search is the only channel moving the other way.',
    zh: '曝光守住了，注意力在流失。视频贡献了大部分降幅，其中有一周明显偏离常态，而搜索是唯一在反方向发力的渠道。',
  } satisfies Bi,
  kicker: { en: 'Content growth · 4-week review', zh: '内容增长 · 四周复盘' } satisfies Bi,
  status: { en: 'AI draft · editable', zh: 'AI 草稿 · 可编辑' } satisfies Bi,
  closing: {
    en: 'The point is not to spend more. It is to find where yield broke.',
    zh: '重点不是多花钱，而是找出产出是在哪一步坏掉的。',
  } satisfies Bi,
  method: {
    en: 'Sample: 12 weeks · 768 rows · 64 segments per week. Read-through = reads ÷ impressions. Cost per lead = spend ÷ leads. Numbers are fixed for this design draft; the final build computes them locally in the browser.',
    zh: '样本：12 周 · 768 行 · 每周 64 个细分。阅读率 = 阅读量 ÷ 曝光量；单次咨询成本 = 投放花费 ÷ 引流咨询。本设计稿中的数字为固定样本；最终版本会在浏览器内本地计算。',
  } satisfies Bi,
  source: { en: 'Source: synthetic sample · content-growth-weekly.csv', zh: '来源：合成样本 · content-growth-weekly.csv' } satisfies Bi,
};

export const agentPlan: { label: Bi; detail: Bi }[] = [
  {
    label: { en: 'Read the table', zh: '读取数据' },
    detail: { en: '768 rows · 10 fields', zh: '768 行 · 10 个字段' },
  },
  {
    label: { en: 'Understand the schema', zh: '理解结构' },
    detail: { en: '3 dimensions · 6 measures', zh: '3 个维度 · 6 个度量' },
  },
  {
    label: { en: 'Answer the questions', zh: '回答问题' },
    detail: { en: '5 lenses · 4-week window', zh: '5 个视角 · 四周窗口' },
  },
  {
    label: { en: 'Draft the report', zh: '起草报告' },
    detail: { en: 'Evidence attached', zh: '已附证据' },
  },
];

export const skillFilters: { id: InsightType; label: Bi }[] = [
  { id: 'trend', label: { en: 'Trend', zh: '趋势' } },
  { id: 'driver', label: { en: 'Driver', zh: '归因' } },
  { id: 'anomaly', label: { en: 'Anomaly', zh: '异常' } },
  { id: 'structure', label: { en: 'Structure', zh: '结构' } },
  { id: 'efficiency', label: { en: 'Efficiency', zh: '效率' } },
];
