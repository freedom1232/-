import type { Bi } from './i18n';

export type DescentChapter = {
  id: string;
  eyebrow: Bi;
  rail: Bi;
  title: Bi;
  subtitle: Bi;
  body: Bi;
  use: Bi;
  caption: Bi;
  accent: string;
  accentRgb: [number, number, number];
};

export const descentChapters: DescentChapter[] = [
  {
    id: 'cover',
    eyebrow: { en: 'Example · six screens', zh: '示例 · 6 屏看懂一次分析' },
    rail: { en: 'Start', zh: '开场' },
    title: {
      en: 'A worked example: what does this content data tell us?',
      zh: '先看一个例子：这份内容数据说明了什么？',
    },
    subtitle: { en: 'The number is the last thing.', zh: '数字，是最后才出现的。' },
    body: {
      en: 'We will walk through 768 rows over 12 weeks: the raw table, the weeks compared, the likely driver, the odd week, and the evidence behind each conclusion.',
      zh: '我们用 768 行、12 周的数据走一遍：先看原始表，再定拿哪几周来比，接着变化来自哪里、查异常，最后看结论有什么依据。',
    },
    use: {
      en: 'After these six screens you will know where every conclusion comes from.',
      zh: '读完这 6 屏，你会知道后面每一条结论是怎么来的。',
    },
    caption: {
      en: 'Each screen has an example image and a plain answer. Already know the idea? Go straight to Set up the analysis.',
      zh: '接下来每一步都有示例图和一句人话说明；已经看懂了，可以直接去“配置分析”。',
    },
    accent: '#9d6d1f',
    accentRgb: [157, 109, 31],
  },
  {
    id: 'rows',
    eyebrow: { en: 'Step 1 of 5 · Raw data', zh: '第 1 步 / 共 5 步 · 原始数据' },
    rail: { en: 'Raw data', zh: '原始数据' },
    title: { en: 'Start with the raw table.', zh: '先看原始数据。' },
    subtitle: { en: 'It starts as a table.', zh: '一切从一张表开始。' },
    body: {
      en: 'The table has 768 rows, 10 fields and 12 weeks. Each row is only one record, so there is no conclusion here yet.',
      zh: '这张表有 768 行、10 个字段、12 周。每一行只是一条记录，所以这时还不能直接下结论。',
    },
    use: {
      en: 'It tells you what data you have and what questions it can answer.',
      zh: '知道手里有什么数据，它能回答什么问题。',
    },
    caption: {
      en: 'One row = one day × one content type × one channel. Here are three real rows from the sample.',
      zh: '一行 = 某天 × 某内容类型 × 某渠道的数据。这是样本里的三行真实记录。',
    },
    accent: '#061d31',
    accentRgb: [6, 29, 49],
  },
  {
    id: 'window',
    eyebrow: { en: 'Step 2 of 5 · Compare time (window)', zh: '第 2 步 / 共 5 步 · 怎么比（口径）' },
    rail: { en: 'Compare', zh: '怎么比' },
    title: { en: 'First decide: which weeks against which weeks?', zh: '先定：拿哪几周和哪几周比。' },
    subtitle: { en: 'A window makes it comparable.', zh: '先有口径，才有变化。' },
    body: {
      en: 'Use the latest four weeks against the four before; the earliest four weeks are background only. Every change below is recalculated for this range.',
      zh: '下面用最近 4 周对比前 4 周；更早的 4 周只作背景。所有涨跌都按这个时间范围重算。',
    },
    use: {
      en: 'A rise or fall means nothing until you say what is being compared with what.',
      zh: '不先说清怎么比，涨跌就没有意义。',
    },
    caption: {
      en: 'Read-through fell from 36.1% to 32.7%: the change between the two periods\' averages.',
      zh: '阅读率从 36.1% 降到 32.7%：这是两个时间段平均值的变化。',
    },
    accent: '#355a98',
    accentRgb: [53, 90, 152],
  },
  {
    id: 'driver',
    eyebrow: { en: 'Step 3 of 5 · Find the driver (attribution)', zh: '第 3 步 / 共 5 步 · 变化来自哪里（拆解变化）' },
    rail: { en: 'Where the change came from', zh: '变化来自哪里' },
    title: { en: 'Which content type is losing the most leads?', zh: '看看是谁在减少。' },
    subtitle: { en: 'Then a pattern answers.', zh: '然后，规律浮现。' },
    body: {
      en: 'Leads fell by 3,285 in total; video alone lost 2,190, or 67% of the drop. The fall is concentrated in video, but that does not prove video caused it.',
      zh: '总咨询少了 3,285 条，其中视频少了 2,190 条，占 67%。下降主要集中在视频，但不等于视频导致了下降。',
    },
    use: {
      en: 'It tells you where to look first, without treating correlation as cause.',
      zh: '知道下一步先查哪里，不把相关当成原因。',
    },
    caption: {
      en: 'Bar length = fewer leads. Video accounts for 67% of the total decline.',
      zh: '横条越长，这个内容类型减少的咨询越多；视频约占全部降幅的 67%。',
    },
    accent: '#566b16',
    accentRgb: [86, 107, 22],
  },
  {
    id: 'exception',
    eyebrow: { en: 'Step 4 of 5 · Check for an unusual week', zh: '第 4 步 / 共 5 步 · 查异常' },
    rail: { en: 'Check for an anomaly', zh: '查异常' },
    title: { en: 'Is any week clearly out of line?', zh: '有没有哪一周明显不正常？' },
    subtitle: { en: 'One week refuses the pattern.', zh: '有一周，规律失效。' },
    body: {
      en: 'Yes. In the week of 23 November, video read-through on recommendation fell to 14.6%, against a twelve-week median of 31.9%.',
      zh: '有。11 月 23 日这周，推荐渠道的视频阅读率只有 14.6%，而 12 周的典型水平是 31.9%。',
    },
    use: {
      en: 'Check for a data problem or a one-off before changing anything. One odd week is a lead, not a verdict.',
      zh: '先检查数据有没有问题或偶然波动，别因为一周就改内容。',
    },
    caption: {
      en: 'The highlighted point is 23 November; the dashed line is the 31.9% median. That week is 17.3 points lower.',
      zh: '橙点是 11 月 23 日；虚线是 12 周中位数 31.9%。这一周比平时低了 17.3 个百分点。',
    },
    accent: '#bf4528',
    accentRgb: [191, 69, 40],
  },
  {
    id: 'receipt',
    eyebrow: { en: 'Step 5 of 5 · Conclusions and evidence', zh: '第 5 步 / 共 5 步 · 结论与依据' },
    rail: { en: 'Conclusions & evidence', zh: '结论与依据' },
    title: { en: 'Put each conclusion next to its evidence.', zh: '把结论和它的证据放在一起。' },
    subtitle: { en: 'The receipt.', zh: '每一句，都有出处。' },
    body: {
      en: 'These steps produce five findings. Each one states the conclusion, the evidence, the caveat and the next check.',
      zh: '走完前面几步，我们得到 5 条发现。每条都写清楚：结论、证据、边界和下一步。',
    },
    use: {
      en: 'You can trace every claim back to its numbers. This is what the workbench and report will show.',
      zh: '你能顺着每个结论追到数字出处；这就是后面工作台和报告里会出现的内容。',
    },
    caption: {
      en: 'A real finding card: the title is the conclusion; below it are the evidence, the caveat and the next check.',
      zh: '一张真实的发现卡片：标题是结论，下面依次是证据、边界和下一步。',
    },
    accent: '#8b651b',
    accentRgb: [139, 101, 27],
  },
];
