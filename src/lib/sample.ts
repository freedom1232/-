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
  en: 'Read-through fell 3.4 points over four weeks, and video accounts for about two-thirds of the net lead decline. Search leads grew.',
  zh: '阅读率四周下降 3.4 个百分点，视频咨询约占全部咨询净降幅的三分之二。搜索咨询录得增长。',
};

export const insights: Insight[] = [
  {
    id: 'trend',
    index: '01',
    typeLabel: { en: 'Trend', zh: '趋势' },
    title: {
      en: 'Impressions rose 11.9%, but read-through fell.',
      zh: '曝光量涨了 11.9%，阅读率却在下滑。',
    },
    summary: {
      en: 'Impressions rose 11.9% while reads grew only 1.4%, and read-through fell from 36.1% to 32.7%. This table cannot distinguish entrance appeal, traffic mix or measurement differences.',
      zh: '曝光量增长 11.9%，阅读量只增长 1.4%，阅读率从 36.1% 降到 32.7%。现有数据不能区分入口吸引力、流量构成或统计口径的影响。',
    },
    evidence: [
      { label: { en: 'Read-through', zh: '阅读率' }, value: { en: '36.1% → 32.7%', zh: '36.1% → 32.7%' } },
      { label: { en: 'Reads', zh: '阅读量' }, value: { en: '2.19M → 2.23M', zh: '219 万 → 223 万' } },
      {
        label: { en: 'Impressions', zh: '曝光量' },
        value: { en: '6.08M → 6.80M', zh: '608 万 → 680 万' },
      },
    ],
    action: {
      en: 'Next check: split reads and impressions by channel and content type, then compare the source rows. This table cannot tell you how long people stayed or why they left.',
      zh: '下一步查：按渠道和内容类型拆分阅读量与曝光量，并核对原始行。现有数据不能说明用户停留了多久，也不能说明他们为什么离开。',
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
    typeLabel: { en: 'Change breakdown', zh: '拆解变化' },
    title: {
      en: 'Video accounts for two-thirds of the net lead decline.',
      zh: '视频咨询占全部咨询净降幅的三分之二。',
    },
    summary: {
      en: 'Video leads fell by 2,190, accounting for 67% of the total net decline. Live, image + text and Q&A each lost far less. The fall is concentrated in one content type.',
      zh: '视频咨询减少 2,190 条，占全部咨询净降幅的 67%。直播、图文和问答的降幅小得多。降幅集中在一种内容类型上。',
    },
    evidence: [
      { label: { en: 'Video leads', zh: '视频咨询' }, value: { en: '7,912 → 5,722', zh: '7,912 → 5,722' } },
      { label: { en: 'Total decline', zh: '咨询总降幅' }, value: { en: '−3,285', zh: '−3,285' } },
      { label: { en: 'Share of decline', zh: '占降幅' }, value: { en: '67%', zh: '67%' } },
    ],
    action: {
      en: 'Next check: split video leads by channel and compare each channel’s change. That shows where to look next; it does not prove a cause.',
      zh: '下一步查：按渠道拆分视频咨询，比较各渠道的变化。这能指出先查哪里，但不能证明原因。',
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
      en: 'Next check: verify that week’s source, impressions, reads and tracking records for recommendation. A single-week anomaly can be a data issue.',
      zh: '下一步查：核对那一周推荐渠道的来源、曝光、阅读和埋点记录。单周异常也可能来自数据问题。',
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
      en: 'Search leads rose from 7,404 to 7,914 (+6.9%). It contributes 31.2% of leads from 22.4% of impressions. The channel is small but moving in a different direction.',
      zh: '搜索咨询从 7,404 增至 7,914（+6.9%）。它用 22.4% 的曝光贡献了 31.2% 的咨询。体量不大，但方向与其他渠道不同。',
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
      en: 'Next check: did search leads rise in existing content, or did the channel mix change? Verify the source field and channel detail first.',
      zh: '下一步查：搜索咨询的增长来自原有内容，还是渠道结构变化？先核对来源字段和各渠道明细。',
    },
    caveat: {
      en: 'Channel attribution follows the source field in this sample table.',
      zh: '渠道归类依据这张合成样本中的来源字段。',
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
      en: 'Cost per lead rose 19.4%: spend was up 5.7% while leads fell 11.5%. This is a change in the ratio; the table alone cannot explain why.',
      zh: '单次咨询成本上涨 19.4%：投放花费增加 5.7%，咨询减少 11.5%。这只是比率的变化，现有数据不能说明原因。',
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
      en: 'Next check: split spend and leads by content type and channel, then verify the costliest segment against the source rows.',
      zh: '下一步查：按内容类型和渠道拆分花费与咨询，并核对成本最高细分的原始行。',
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
    en: 'Read-through is falling. Search is growing.',
    zh: '阅读率在退潮，搜索在增长。',
  } satisfies Bi,
  standfirst: {
    en: 'Impressions rose 11.9% while reads grew 1.4% and read-through fell from 36.1% to 32.7%. Video accounts for 67% of the net lead decline, search leads grew, and one week stands out as unusual.',
    zh: '曝光量增长 11.9%，阅读量只增长 1.4%，阅读率从 36.1% 降到 32.7%。视频咨询占全部咨询净降幅的 67%，搜索咨询录得增长，其中一周出现异常。',
  } satisfies Bi,
  kicker: { en: 'Content growth · 4-week review', zh: '内容增长 · 四周复盘' } satisfies Bi,
  status: { en: 'Auto-generated draft · editable', zh: '自动生成的草稿 · 可编辑' } satisfies Bi,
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
  { id: 'driver', label: { en: 'Change breakdown', zh: '拆解变化' } },
  { id: 'anomaly', label: { en: 'Anomaly', zh: '异常' } },
  { id: 'structure', label: { en: 'Structure', zh: '结构' } },
  { id: 'efficiency', label: { en: 'Efficiency', zh: '效率' } },
];
