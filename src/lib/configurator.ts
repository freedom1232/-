import type { Bi } from './i18n';
import type { Dataset } from './dataset';
import { insights, skillFilters, type InsightType } from './sample';

export type ConfiguratorStepId = 'window' | 'skills' | 'evidence' | 'report';
export type WindowId = 'review' | 'full' | 'latest';
export type EvidenceId = 'full' | 'headline' | 'caveat';
export type ReportId = 'memo' | 'brief' | 'full';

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

export const skillDescriptions: Record<InsightType, Bi> = {
  trend: { en: 'Is performance moving, and which way?', zh: '表现有没有动，往哪动？' },
  driver: { en: 'What carries the change?', zh: '变化主要是谁带来的？' },
  anomaly: { en: 'Which week broke the pattern?', zh: '哪一周打破了规律？' },
  structure: { en: 'Where is the mix shifting?', zh: '结构正在往哪里移？' },
  efficiency: { en: 'What is each result costing?', zh: '每个结果到底花多少钱？' },
};

export const skillColors: Record<InsightType, { css: string; hex: string }> = {
  trend: { css: 'var(--c-trend)', hex: '#8b651b' },
  driver: { css: 'var(--c-driver)', hex: '#566b16' },
  anomaly: { css: 'var(--c-anomaly)', hex: '#bf4528' },
  structure: { css: 'var(--c-structure)', hex: '#355a98' },
  efficiency: { css: 'var(--c-efficiency)', hex: '#6b4bb4' },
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
};

export const defaultRequest: AnalysisRequest = {
  windowId: 'review',
  skills: [...configSkillOrder],
  evidenceMode: 'full',
  reportMode: 'full',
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
