import type { Bi } from './i18n';
import type { Dataset } from './dataset';
import { insights, skillFilters, type InsightType } from './sample';

export type ConfiguratorStepId = 'window' | 'skills' | 'evidence' | 'report';
export type WindowId = 'review' | 'full' | 'latest';
export type EvidenceId = 'full' | 'headline' | 'caveat';
export type ReportId = 'memo' | 'brief' | 'full';
export type AnomalySensitivity = 'standard' | 'strict' | 'major';

export type ConfigStep = {
  id: ConfiguratorStepId;
  label: Bi;
  title: Bi;
  description: Bi;
};

export type WindowOption = {
  id: WindowId;
  label: Bi;
  description: Bi;
  weeks: number[];
  recentWeeks: number[];
  previousWeeks: number[];
};

export type EvidenceOption = {
  id: EvidenceId;
  label: Bi;
  description: Bi;
};

export type ReportOption = {
  id: ReportId;
  label: Bi;
  description: Bi;
};

export const configSteps: ConfigStep[] = [
  {
    id: 'window',
    label: { en: 'Compare time', zh: '对比时间' },
    title: { en: 'Choose which weeks to compare.', zh: '先选：拿哪几周和哪几周比。' },
    description: {
      en: 'The same table can tell a different story with a different time range.',
      zh: '同一张表，换一个比较范围，结论可能就不一样。',
    },
  },
  {
    id: 'skills',
    label: { en: 'Questions', zh: '分析问题' },
    title: { en: 'Pick the questions you care about.', zh: '选你想知道的问题。' },
    description: {
      en: 'Each question looks at the same table through a different lens. Only ticked questions appear below.',
      zh: '每个问题都从同一张表里看一个不同的角度；只勾你关心的。',
    },
  },
  {
    id: 'evidence',
    label: { en: 'Evidence', zh: '证据' },
    title: { en: 'Choose how much evidence to show.', zh: '每个结论要展示多少证据？' },
    description: {
      en: 'This changes how much proof is shown, not the numbers themselves.',
      zh: '这只改变证据显示多少和顺序，不会改变任何数字。',
    },
  },
  {
    id: 'report',
    label: { en: 'Report', zh: '报告' },
    title: { en: 'Choose the report format.', zh: '最后选：报告写成什么样。' },
    description: {
      en: 'Choose how much detail the final report has, then press Enter workbench.',
      zh: '先选最终报告的样式，再点底部“进入工作台”应用全部选择。',
    },
  },
];

function numberRange(start: number, end: number) {
  return Array.from({ length: Math.max(0, end - start + 1) }, (_, index) => start + index);
}

export function getWindowOptions(weekCount: number): WindowOption[] {
  const options: WindowOption[] = [];
  if (weekCount >= 8) {
    options.push({
      id: 'review',
      label: { en: 'Recent 4 vs prior 4', zh: '最近 4 周对比前 4 周' },
      description: {
        en: `Weeks ${weekCount - 3}–${weekCount} against weeks ${weekCount - 7}–${weekCount - 4}. The current review lens.`,
        zh: `第 ${weekCount - 3}–${weekCount} 周对比第 ${weekCount - 7}–${weekCount - 4} 周。当前的复盘口径。`,
      },
      weeks: numberRange(weekCount - 8, weekCount - 1),
      recentWeeks: numberRange(weekCount - 4, weekCount - 1),
      previousWeeks: numberRange(weekCount - 8, weekCount - 5),
    });
  }
  if (weekCount >= 12) {
    options.push({
      id: 'full',
      label: { en: 'Recent 6 vs prior 6', zh: '最近 6 周对比前 6 周' },
      description: {
        en: `Weeks ${weekCount - 5}–${weekCount} against weeks ${weekCount - 11}–${weekCount - 6}. ${
          weekCount === 12 ? 'Uses all twelve weeks.' : 'Uses the latest twelve weeks.'
        }`,
        zh: `第 ${weekCount - 5}–${weekCount} 周对比第 ${weekCount - 11}–${weekCount - 6} 周，${
          weekCount === 12 ? '使用全部 12 周。' : '使用最近 12 周。'
        }`,
      },
      weeks: numberRange(weekCount - 12, weekCount - 1),
      recentWeeks: numberRange(weekCount - 6, weekCount - 1),
      previousWeeks: numberRange(weekCount - 12, weekCount - 7),
    });
  }
  if (weekCount >= 4) {
    options.push({
      id: 'latest',
      label: { en: 'Recent 2 vs prior 2', zh: '最近 2 周对比前 2 周' },
      description: {
        en: `Weeks ${weekCount - 1}–${weekCount} against weeks ${weekCount - 3}–${weekCount - 2}. Uses only the latest four weeks.`,
        zh: `第 ${weekCount - 1}–${weekCount} 周对比第 ${weekCount - 3}–${weekCount - 2} 周，只使用最近 4 周。`,
      },
      weeks: numberRange(weekCount - 4, weekCount - 1),
      recentWeeks: numberRange(weekCount - 2, weekCount - 1),
      previousWeeks: numberRange(weekCount - 4, weekCount - 3),
    });
  }
  return options;
}

export function resolveWindowId(weekCount: number, windowId: WindowId): WindowId {
  const options = getWindowOptions(weekCount);
  return options.find((option) => option.id === windowId)?.id ?? options[0]?.id ?? windowId;
}

export const evidenceOptions: EvidenceOption[] = [
  {
    id: 'full',
    label: { en: 'Full evidence', zh: '完整证据' },
    description: {
      en: 'Three evidence points and a caveat for every finding.',
      zh: '每条结论配三条证据，再附一条边界说明。',
    },
  },
  {
    id: 'headline',
    label: { en: 'Headline evidence', zh: '只看关键数字' },
    description: {
      en: 'One decisive number per finding; the caveat stays visible.',
      zh: '每条结论只留一个关键数字，边界说明保留。',
    },
  },
  {
    id: 'caveat',
    label: { en: 'Caveats first', zh: '先看边界' },
    description: {
      en: 'Lead with the limit of the finding, then the evidence.',
      zh: '先摆出结论的边界，再给证据。',
    },
  },
];

export const reportOptions: ReportOption[] = [
  {
    id: 'memo',
    label: { en: 'Decision memo', zh: '决策备忘' },
    description: {
      en: 'A compact brief with findings and next checks, without charts or method notes.',
      zh: '紧凑简报：保留发现与下一步检查，不放图表和方法说明。',
    },
  },
  {
    id: 'brief',
    label: { en: 'Working brief', zh: '工作简报' },
    description: {
      en: 'The evidence and charts, with caveats and next checks, without method notes.',
      zh: '保留证据、图表、边界与下一步检查，不含方法说明。',
    },
  },
  {
    id: 'full',
    label: { en: 'Full report', zh: '完整报告' },
    description: {
      en: 'Every evidence block, chart, method note and source.',
      zh: '完整证据、图表、方法说明与来源。',
    },
  },
];

export type AnomalySensitivityOption = {
  id: AnomalySensitivity;
  thresholdPp: number;
  label: Bi;
  description: Bi;
};

/**
 * How far a week's read-through has to sit from its own median before the
 * anomaly lens calls it a break. The bar is always stated in the copy so a
 * report never hides which setting produced its finding.
 */
export const anomalySensitivityOptions: AnomalySensitivityOption[] = [
  {
    id: 'standard',
    thresholdPp: 5,
    label: { en: 'Standard', zh: '标准' },
    description: {
      en: 'A week counts as a break at 5 points or more from its median.',
      zh: '偏离中位数 5 个百分点及以上，就算一周打破规律。',
    },
  },
  {
    id: 'strict',
    thresholdPp: 10,
    label: { en: 'Strict', zh: '严格' },
    description: {
      en: 'A higher bar: 10 points or more from the median counts as a break.',
      zh: '门槛更高：偏离中位数 10 个百分点及以上才算异常周。',
    },
  },
  {
    id: 'major',
    thresholdPp: 20,
    label: { en: 'Major only', zh: '只看重大' },
    description: {
      en: 'Only large breaks survive: 20 points or more from the median.',
      zh: '只保留重大偏离：偏离中位数 20 个百分点及以上才算异常周。',
    },
  },
];

export const anomalySensitivityIds = anomalySensitivityOptions.map((option) => option.id);

export function anomalyThresholdPp(id: AnomalySensitivity): number {
  return (
    anomalySensitivityOptions.find((option) => option.id === id)?.thresholdPp ??
    anomalySensitivityOptions[0]!.thresholdPp
  );
}

export function anomalySensitivityLabel(id: AnomalySensitivity): Bi {
  return (
    anomalySensitivityOptions.find((option) => option.id === id)?.label ??
    anomalySensitivityOptions[0]!.label
  );
}

export const skillDescriptions: Record<InsightType, Bi> = {
  trend: { en: 'Is performance moving, and which way?', zh: '表现有没有动，往哪动？' },
  driver: { en: 'What carries the change?', zh: '变化主要是谁带来的？' },
  anomaly: { en: 'Which week broke the pattern?', zh: '哪一周打破了规律？' },
  structure: { en: 'Where is the mix shifting?', zh: '结构正在往哪里移？' },
  efficiency: { en: 'What is each result costing?', zh: '每个结果到底花多少钱？' },
};

export const skillColors: Record<InsightType, { css: string }> = {
  trend: { css: 'var(--c-trend)' },
  driver: { css: 'var(--c-driver)' },
  anomaly: { css: 'var(--c-anomaly)' },
  structure: { css: 'var(--c-structure)' },
  efficiency: { css: 'var(--c-efficiency)' },
};

export const skillChoices = insights.map((insight) => ({
  id: insight.id,
  label: insight.typeLabel,
  description: skillDescriptions[insight.id],
  color: skillColors[insight.id],
}));

export const configSkillOrder = skillFilters.map((skill) => skill.id);

export type AnalysisRequest = {
  windowId: WindowId;
  skills: InsightType[];
  evidenceMode: EvidenceId;
  reportMode: ReportId;
  anomalySensitivity: AnomalySensitivity;
};

export const defaultRequest: AnalysisRequest = {
  windowId: 'review',
  skills: [...configSkillOrder],
  evidenceMode: 'full',
  reportMode: 'full',
  anomalySensitivity: 'standard',
};

export const evidenceRowsPerSkill: Record<EvidenceId, number> = {
  full: 3,
  headline: 1,
  caveat: 3,
};

export function rowsInWindow(option: WindowOption, dataset: Dataset) {
  const weeks = new Set(option.weeks);
  return dataset.rows.reduce((total, row) => total + (weeks.has(row.week) ? 1 : 0), 0);
}

export function coverageInWindow(option: WindowOption, weekCount: number) {
  if (weekCount === 0) return 0;
  return Math.round((option.weeks.length / weekCount) * 100);
}
