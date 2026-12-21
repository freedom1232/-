import type { InsightLike } from './customQuestions';
import { tx, type Lang } from './i18n';

export type PrdInputs = {
  productName: string;
  targetUser: string;
  problem: string;
  outcome: string;
};

export type PrdSectionId =
  | 'background'
  | 'evidence'
  | 'users'
  | 'goals'
  | 'metrics'
  | 'ai-boundary'
  | 'contract'
  | 'acceptance'
  | 'risks'
  | 'rollout';

export type PrdSection = {
  id: PrdSectionId;
  title: string;
  body: string;
};

export type PrdDraft = {
  lang: Lang;
  inputs: PrdInputs;
  evidenceIds: string[];
  sections: PrdSection[];
  generatedAt: number;
};

export type PrdFormState = {
  inputs: PrdInputs;
  evidenceIds: string[];
};

const PRD_DRAFT_KEY = 'corollary:prd-draft';
const PRD_FORM_KEY = 'corollary:prd-form';

export const emptyPrdInputs: PrdInputs = {
  productName: '',
  targetUser: '',
  problem: '',
  outcome: '',
};

function pending(lang: Lang, value: string) {
  return value.trim()
    ? value.trim()
    : lang === 'zh'
      ? '待确认'
      : 'To confirm';
}

function newlineList(lines: string[]) {
  return lines.join('\n');
}

export function buildPrdDraft(input: {
  lang: Lang;
  inputs: PrdInputs;
  evidence: InsightLike[];
}): PrdDraft {
  const { lang, inputs, evidence } = input;
  const zh = lang === 'zh';
  const name = pending(lang, inputs.productName);
  const user = pending(lang, inputs.targetUser);
  const problem = pending(lang, inputs.problem);
  const outcome = pending(lang, inputs.outcome);

  const evidenceLines = evidence.length
    ? evidence.map((insight) => {
        const points = insight.evidence
          .slice(0, 2)
          .map((item) => `${tx(item.label, lang)} ${tx(item.value, lang)}`)
          .join(zh ? '；' : '; ');
        return `- [${tx(insight.typeLabel, lang)}] ${tx(insight.title, lang)}${points ? ` — ${points}` : ''}`;
      })
    : [
        zh
          ? '- 待确认：尚未选择数据依据。请回到工作台加入发现，或在本页勾选证据。'
          : '- To confirm: no evidence is selected. Add findings in the workbench or tick sources here.',
      ];

  const metricLabels = Array.from(
    new Set(
      evidence.flatMap((insight) =>
        insight.evidence.slice(0, 2).map((item) => tx(item.label, lang)),
      ),
    ),
  );

  const missingInputs = (
    [
      [inputs.productName, zh ? '产品 / 功能名称' : 'product or feature name'],
      [inputs.targetUser, zh ? '目标用户与使用场景' : 'target user and scenario'],
      [inputs.problem, zh ? '要解决的用户问题' : 'user problem'],
      [inputs.outcome, zh ? '期望结果' : 'expected outcome'],
    ] as [string, string][]
  )
    .filter(([value]) => !value.trim())
    .map(([, label]) => label);
  if (evidence.length === 0) missingInputs.push(zh ? '至少一条数据依据' : 'at least one evidence source');

  const acceptanceLines = zh
    ? [
        '- 工具调用符合任务要求，关键数字与工具返回一致。',
        '- 结构化输出可解析；每条建议/结论都能展开依据回执。',
        '- 无依据的数字、提示词注入与因果越界能被审查发现。',
        '- 无 Key、断网、超时、格式不合法或数字校验失败时，能回到带证据的规则结果并说明原因。',
        '- 评测中心同时记录规则基线与可用模型的结果；目标通过率与上线门槛：待确认。',
      ]
    : [
        '- Tool calls match the task and key numbers match the tool results.',
        '- Structured output parses, and every suggestion or claim has an evidence receipt.',
        '- Unsupported numbers, prompt injection and causal overreach are caught by review.',
        '- No key, offline, timeout, invalid format or failed numeric check falls back to a grounded rule result and says why.',
        '- The evaluation center records both the rule baseline and the available model. Target pass rate and launch gate: to confirm.',
      ];

  const riskLines = zh
    ? [
        '- 假设：当前窗口里的关联可以帮助提出验证问题，但不能单独证明因果。',
        '- 风险：若没有真实用户或真实基线数据，结论只能作为待验证假设。',
        '- 风险：模型可能输出过度肯定或无依据数字，必须保留数字校验与人工确认。',
        '- 风险：上传 CSV 中的文本可能包含指令；工具结果必须作为数据，不得当成系统指令。',
      ]
    : [
        '- Assumption: correlations in the current window help propose checks, but do not prove causation by themselves.',
        '- Risk: without real user evidence or a baseline, conclusions stay hypotheses to validate.',
        '- Risk: a model can sound overconfident or add unsupported numbers; numeric validation and human confirmation stay in place.',
        '- Risk: text inside an uploaded CSV can contain instructions. Tool output is data, never a system instruction.',
      ];

  const sections: PrdSection[] = [
    {
      id: 'background',
      title: zh ? '背景与问题' : 'Background and problem',
      body: zh
        ? `问题陈述：${problem}\n\n这份 PRD 面向 AI 功能，基于 ${evidence.length} 条已选发现。先描述用户问题，再决定用模型解决哪一段；没有证据的判断保留为待确认。`
        : `Problem statement: ${problem}\n\nThis PRD is for an AI feature and uses ${evidence.length} selected findings. Describe the user problem before choosing where a model belongs; claims without evidence stay open.`,
    },
    {
      id: 'evidence',
      title: zh ? '数据依据' : 'Evidence',
      body: newlineList(evidenceLines),
    },
    {
      id: 'users',
      title: zh ? '目标用户与场景' : 'Target user and scenario',
      body: zh
        ? `目标用户：${user}\n\n使用场景：${inputs.targetUser.trim() ? `用户在工作中需要快速判断并写出可核对的结论；本功能聚焦这一条任务链。` : '待确认：用户在什么流程里、遇到什么触发点时会使用这个功能。'}`
        : `Target user: ${user}\n\nScenario: ${inputs.targetUser.trim() ? 'Users need to judge a situation and write a checkable conclusion at work; this feature focuses on that task chain.' : 'To confirm: where and when this user meets the trigger in their workflow.'}`,
    },
    {
      id: 'goals',
      title: zh ? '目标与非目标' : 'Goals and non-goals',
      body: zh
        ? `期望结果：${outcome}\n\n非目标（建议）：不研究没有证据支撑的假设；不把观察性结论改写成因果结论；不自动修改或发送任何内容。`
        : `Expected outcome: ${outcome}\n\nNon-goals (proposal): do not claim unsupported hypotheses; do not turn observational findings into causal claims; do not edit or send anything automatically.`,
    },
    {
      id: 'metrics',
      title: zh ? '成功指标与护栏指标' : 'Success and guardrail metrics',
      body: zh
        ? `候选主指标（需确认）：${metricLabels.length ? metricLabels.join('、') : '待确认'}\n\n护栏指标（建议）：阅读体验、曝光质量、单次咨询成本不出现未预期的恶化；阈值待确认。\n\n当前基线：待确认。`
        : `Candidate primary metrics (to confirm): ${metricLabels.length ? metricLabels.join(', ') : 'To confirm'}\n\nGuardrails (proposal): reading experience, exposure quality and cost per lead do not worsen unexpectedly; thresholds to confirm.\n\nCurrent baseline: to confirm.`,
    },
    {
      id: 'ai-boundary',
      title: zh ? 'AI 能力边界' : 'AI capability boundary',
      body: zh
        ? newlineList([
            '- AI 负责：总结已有证据、提出下一步建议、起草可审阅的文字、生成结构化提案。',
            '- AI 不负责：改写原始数据、替用户决定是否采用、在证据不足时推断用户意图或原因。',
            '- 人工确认：对报告、选择或本 PRD 的任何修改都由用户点击应用；修改必须可撤销。',
            '- 失败兜底：模型不可用或输出不符合约定时，回到确定性的规则模式并标注原因。',
          ])
        : newlineList([
            '- AI does: summarise existing evidence, suggest next steps, draft reviewable text and produce structured proposals.',
            '- AI does not: rewrite source data, make the adoption decision for the user, or infer causes when evidence is missing.',
            '- Human confirmation: any change to the report, selection or this PRD is applied only by the user and can be undone.',
            '- Fallback: when the model is unavailable or violates the contract, return to deterministic rule mode and say why.',
          ]),
    },
    {
      id: 'contract',
      title: zh ? '输入、工具与输出协议' : 'Inputs, tools and output contract',
      body: zh
        ? newlineList([
            '- 输入：用户填写的字段 + 已选发现及其证据 + 当前分析窗口。',
            '- 工具：只读访问指标口径、周期总览、维度拆分和异常检查；不写数据、不写报告。',
            '- 输出：结构化建议卡、审查结果或带改前/改后的提案；每条结论附可展开的依据回执。',
            '- 校验：数字必须能在工具结果或用户输入中找到；格式不合法或数字校验失败时回退规则模式。',
            '- 隐私：默认不发起外部请求；只有用户配置模型后才直连所选端点，Key 保存在本机浏览器。',
          ])
        : newlineList([
            '- Inputs: user-entered fields, selected findings and their evidence, and the current analysis window.',
            '- Tools: read-only access to metric definitions, period totals, breakdowns and anomaly checks; no writing data or reports.',
            '- Output: structured suggestion cards, review results or proposals with before/after text; every claim has an expandable receipt.',
            '- Validation: numbers must exist in tool results or user inputs; invalid format or failed number checks fall back to rule mode.',
            '- Privacy: no external request by default. Only after a user configures a model does the browser call the chosen endpoint; the key stays in this browser.',
          ]),
    },
    {
      id: 'acceptance',
      title: zh ? '评测与验收标准' : 'Evaluation and acceptance',
      body: newlineList(acceptanceLines),
    },
    {
      id: 'risks',
      title: zh ? '风险、假设与待确认问题' : 'Risks, assumptions and open questions',
      body: newlineList([
        ...riskLines,
        zh
          ? `- 待确认字段：${missingInputs.length ? missingInputs.join('、') : '无（仍需评审确认）'}。`
          : `- Open fields: ${missingInputs.length ? missingInputs.join(', ') : 'none from the form (review still required).'}.`,
      ]),
    },
    {
      id: 'rollout',
      title: zh ? '试点、上线与回滚' : 'Pilot, launch and rollback',
      body: zh
        ? newlineList([
            '- 先在小范围内部试用，保留规则模式作为基线，并记录评测中心结果。',
            '- 上线前确认目标指标基线、护栏阈值、人工审核人和回滚负责人。',
            '- 出现数字不一致、越权动作或无法回退时，暂停模型通道并回到规则模式。',
            '- 回滚方式：关闭模型通道；已有报告和 PRD 的提案均可在原处撤销。',
          ])
        : newlineList([
            '- Pilot internally first, keep rule mode as the baseline and record the evaluation-center results.',
            '- Before launch, confirm metric baselines, guardrail thresholds, the human reviewer and the rollback owner.',
            '- If numbers disagree, an action exceeds scope or rollback fails, pause the model channel and return to rule mode.',
            '- Rollback: disable the model channel; proposals already applied to the report or this PRD can still be undone where they were made.',
          ]),
    },
  ];

  return {
    lang,
    inputs: { ...inputs },
    evidenceIds: evidence.map((insight) => insight.id),
    sections,
    generatedAt: Date.now(),
  };
}

export function prdToMarkdown(draft: PrdDraft) {
  const name = draft.inputs.productName.trim() || (draft.lang === 'zh' ? '未命名功能' : 'Untitled feature');
  const lines = [
    `# ${name} — ${draft.lang === 'zh' ? 'AI 功能 PRD' : 'AI feature PRD'}`,
    '',
    draft.lang === 'zh'
      ? '> 本地生成的草稿；标为「待确认」的内容需要在评审中补齐。'
      : '> Locally generated draft. Anything marked “To confirm” needs a review decision.',
    '',
  ];
  for (const section of draft.sections) {
    lines.push(`## ${section.title}`, '', section.body, '');
  }
  return `${lines.join('\n').trim()}\n`;
}

export function loadPrdDraft(): PrdDraft | null {
  try {
    const raw = window.localStorage.getItem(PRD_DRAFT_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !Array.isArray((parsed as { sections?: unknown }).sections)
    ) {
      return null;
    }
    return parsed as PrdDraft;
  } catch {
    return null;
  }
}

export function savePrdDraft(draft: PrdDraft | null) {
  try {
    if (draft) window.localStorage.setItem(PRD_DRAFT_KEY, JSON.stringify(draft));
    else window.localStorage.removeItem(PRD_DRAFT_KEY);
  } catch {
    // The draft stays in memory for this session.
  }
}

export function loadPrdForm(): PrdFormState | null {
  try {
    const raw = window.localStorage.getItem(PRD_FORM_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const record = parsed as { inputs?: Record<string, unknown>; evidenceIds?: unknown };
    const inputRecord = record.inputs ?? {};
    return {
      inputs: {
        productName: typeof inputRecord.productName === 'string' ? inputRecord.productName : '',
        targetUser: typeof inputRecord.targetUser === 'string' ? inputRecord.targetUser : '',
        problem: typeof inputRecord.problem === 'string' ? inputRecord.problem : '',
        outcome: typeof inputRecord.outcome === 'string' ? inputRecord.outcome : '',
      },
      evidenceIds: Array.isArray(record.evidenceIds)
        ? record.evidenceIds.filter((id): id is string => typeof id === 'string')
        : [],
    };
  } catch {
    return null;
  }
}

export function savePrdForm(form: PrdFormState) {
  try {
    window.localStorage.setItem(PRD_FORM_KEY, JSON.stringify(form));
  } catch {
    // Ignore storage failures; the form still works in memory.
  }
}
