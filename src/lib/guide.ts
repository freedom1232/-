import type { Bi } from './i18n';

export type GuideCopy = {
  what: Bi;
  why: Bi;
  result: Bi;
};

export type GuideFlowStep = GuideCopy & {
  id: string;
  number: string;
  label: Bi;
};

export const configStepGuides: Record<'window' | 'skills' | 'evidence' | 'report', GuideCopy> = {
  window: {
    what: {
      en: 'Pick the data table, then choose which weeks to compare against which earlier weeks.',
      zh: '先选数据表，再选拿哪几周和哪几周比。',
    },
    why: {
      en: 'The same table can tell a different story with a different time range. Without a clear comparison, a rise or fall means nothing.',
      zh: '同一张表，换一个比较范围，结论可能就不一样。不先说清“和谁比”，涨跌就没有意义。',
    },
    result: {
      en: 'The key numbers, chart and every conclusion below recalculate for this range. The report will also state the dates compared.',
      zh: '页面上的关键数字、对比行数、图表和后面的结论都会按这个范围重算；报告里也会写明比较时间段。',
    },
  },
  skills: {
    what: {
      en: 'Tick the questions you want answered: trend, cause, unusual week, channel mix and cost.',
      zh: '勾选你现在想知道的：趋势、原因、哪一周不正常、渠道变化和成本。',
    },
    why: {
      en: 'You do not need every question at once. Fewer questions make the result more focused.',
      zh: '不用一次把所有问题都看了。只看你在意的，结果更聚焦。',
    },
    result: {
      en: 'The workbench and report will show only the questions you ticked. Keep at least one question. The “0 / 5” counter updates as you go.',
      zh: '工作台和报告只会出现你勾选的分析问题；至少保留 1 个。右上角的“0 / 5”会跟着变化。',
    },
  },
  evidence: {
    what: {
      en: 'Choose how much evidence appears under each conclusion, and whether the caveat comes before or after the numbers.',
      zh: '决定每个结论下面显示多少证据，以及把“需要注意的边界”放在证据前面还是后面。',
    },
    why: {
      en: 'For a quick update, keep just the headline numbers. For a careful review, keep the full evidence.',
      zh: '只想快速看数字，可以只保留关键数字；需要审查结论，就保留完整证据。',
    },
    result: {
      en: 'This changes how much evidence is shown and in what order. It does not change any number or conclusion. The evidence counter updates too.',
      zh: '只改变证据显示多少和顺序，不会改变任何数字或结论。页面上的“证据条目”会同步变化。',
    },
  },
  report: {
    what: {
      en: 'Pick “Decision memo”, “Working brief” or “Full report”, then press “Enter workbench” at the bottom of the page.',
      zh: '先选报告是“决策备忘”“工作简报”还是“完整报告”，再点页面底部的“进入工作台”。',
    },
    why: {
      en: 'A meeting update, a working conversation and a full record need different levels of detail.',
      zh: '汇报给老板、和同事协作、留档复盘，需要的详细程度不一样。',
    },
    result: {
      en: 'The report will use this format: charts, the method note and the closing will be kept or hidden as appropriate. The choices are not applied until you press “Enter workbench”.',
      zh: '进入工作台后，报告会按这个样式生成：图表、方法说明等会相应保留或隐藏。没点“进入工作台”之前，上面的选择都还没生效。',
    },
  },
};

export const workbenchGuide: GuideCopy[] = [
  {
    what: {
      en: 'Read one finding: the title is the conclusion. The numbers below are the evidence. The caveat says what the conclusion does not prove.',
      zh: '先读一张结论卡：标题是结论；下面的数字是证据；边界句说明这句话不能证明什么。',
    },
    why: {
      en: 'This helps you judge whether the finding is worth putting in your report.',
      zh: '先判断这条结论值不值得写进报告。',
    },
    result: {
      en: 'You know what it claims, what supports it and where it stops.',
      zh: '你会知道它说了什么、凭什么这么说、哪里不能说得太满。',
    },
  },
  {
    what: {
      en: 'Press “Check this number” to open the formula and source rows. Hover a KPI or evidence figure to read its label.',
      zh: '点「核对这个数字」展开公式、原表行和复算；把指针停在 KPI 或证据数字上，可以查看对应的读数标签。',
    },
    why: {
      en: 'A large change is not enough on its own. Check the unit, the comparison window and the denominator before you repeat the claim.',
      zh: '只看涨跌还不够。把数字写进报告前，先核对单位、对比窗口和分母。',
    },
    result: {
      en: 'You can explain where the number came from and recalculate it from the table.',
      zh: '你能说明这个数字从哪里来，也能拿原表重新算一遍。',
    },
  },
  {
    what: {
      en: 'Press “Add to report” or “Added” on a finding to include or remove it. In “Questions answered”, press a question to toggle its finding. You can also type your own question there.',
      zh: '点发现旁的「加入报告」或「已加入」切换去留；左侧「回答的问题」点问题文字也能切换。还可以在「手动添加一个问题」里输入自己的问题，最多 5 个。',
    },
    why: {
      en: 'The workbench is a list of candidate findings, not the final report. You decide what is strong enough to go in. On a narrow screen, open “Data & plan” first to reach the question list.',
      zh: '工作台只是候选结论清单，最终报告放什么由你决定。窄屏时先打开「数据与计划」，问题清单就在里面。',
    },
    result: {
      en: 'The preview, the count next to “Report” and the undo message update immediately. Manual questions are calculated locally for the current window.',
      zh: '报告预览、顶部「报告」旁的计数和撤销提示会立刻更新；手动问题会按当前窗口在本地计算。',
    },
  },
  {
    what: {
      en: 'Open “Assistant” at the top right. The drawer has five modes: ask, suggest, brief co-writer, evidence review and investigation plan. On the decision-brief page, use brief co-writer to propose title, standfirst or finding changes.',
      zh: '点右上角「问助手」打开抽屉，里面有五种模式：问一句、给建议、简报协作、证据审查、调查规划。简报协作要在决策简报页使用，它会先给改前／改后提案。',
    },
    why: {
      en: 'Use the assistant for a next step or a second pair of eyes. It never applies a report edit without your click.',
      zh: '让助手帮你排下一步或做第二双眼睛；它不会在你点击前擅自改报告。',
    },
    result: {
      en: 'Suggestion cards keep their proof and can continue as a question. Results can be regenerated or copied, and report proposals can be undone.',
      zh: '建议卡会带着依据，也能接着追问；结果可以重新生成或复制；报告提案应用后也能撤销。',
    },
  },
  {
    what: {
      en: 'Press the decision-brief preview on the right, the second stage in the project workflow bar, or the decision-brief bar at the bottom of a narrow screen.',
      zh: '点右侧的决策简报预览、项目工作流栏里的第二阶段，或窄屏底部固定条中的「决策简报」。',
    },
    why: {
      en: 'The decision brief is the thing you actually hand over.',
      zh: '决策简报才是你最后真正交出去的东西。',
    },
    result: {
      en: 'In the decision brief you can edit the title and summary, download Markdown, or print.',
      zh: '在决策简报页可以改标题和导语、下载 Markdown，或者打印。',
    },
  },
];

export const reportGuide: GuideCopy[] = [
  {
    what: {
      en: 'Read this draft: a title, a short summary and only the findings you added to the report.',
      zh: '先看这份草稿：标题、导语，以及只包含你点了“写入报告”的结论。',
    },
    why: {
      en: 'It is a first draft. Check whether it says the main point clearly.',
      zh: '它只是自动生成的草稿，先看重点有没有说清楚。',
    },
    result: {
      en: 'You can keep it, edit the wording, or go back and change which findings are included.',
      zh: '你可以直接采用、修改措辞，或者回工作台调整要写入的结论。',
    },
  },
  {
    what: {
      en: 'Press “Edit”, change the title or the short summary, then press “Done”.',
      zh: '点“编辑”，直接改标题或导语，改完点“完成”。',
    },
    why: {
      en: 'Your own words may be clearer for the people who will read the report.',
      zh: '用你自己的话，读报告的人更容易明白。',
    },
    result: {
      en: 'The status changes from “Auto-generated draft” to “Edited by you” once you change the wording.',
      zh: '一旦改动文字，状态会从“自动生成的草稿”变成“已由你改写”。',
    },
  },
  {
    what: {
      en: 'Press “Export .md” to download a Markdown file, or “Print” to print or save a PDF. To add or remove findings, go back to the workbench.',
      zh: '点“导出 .md”下载 Markdown 文件；点“打印”可打印或另存为 PDF。要增减结论，就回“工作台”。',
    },
    why: {
      en: 'Only the findings marked “In report” are in this report.',
      zh: '这份报告只包含你在工作台点了“写入报告”的结论。',
    },
    result: {
      en: 'You get a report you can send, paste into another document or print.',
      zh: '你会得到一份可以直接发送、复制到别的文档或打印的报告。',
    },
  },
];

const configLabels: Record<'window' | 'skills' | 'evidence' | 'report', Bi> = {
  window: { en: 'Compare time (window)', zh: '对比时间（口径）' },
  skills: { en: 'Questions (Skills)', zh: '分析问题（Skills）' },
  evidence: { en: 'How much evidence', zh: '证据看多细' },
  report: { en: 'Report format', zh: '报告写成什么样' },
};

export const flowGuide: GuideFlowStep[] = [
  {
    id: 'home',
    number: '01',
    label: { en: 'Understand the example', zh: '先看懂示例' },
    what: {
      en: 'Scroll down from the home page: first see “What can this page help you do?”, then read “Read first: what is this example?”, then go through the six example screens. You can also go straight to “Set up the analysis”.',
      zh: '在首页往下滚动：先看“这个网页能帮你做什么”，再读“先读：这个例子是什么”，然后看完 6 屏示例；不想看也可以直接去“配置分析”。',
    },
    why: {
      en: 'A complete example makes it easier to choose your own time range and questions.',
      zh: '先看一个完整例子，再自己选时间范围和问题，会容易很多。',
    },
    result: {
      en: 'You know how a conclusion is built from the raw table, step by step.',
      zh: '你会知道一个结论是怎么从原始数据一步一步得来的。',
    },
  },
  { id: 'window', number: '02', label: configLabels.window, ...configStepGuides.window },
  { id: 'skills', number: '03', label: configLabels.skills, ...configStepGuides.skills },
  { id: 'evidence', number: '04', label: configLabels.evidence, ...configStepGuides.evidence },
  { id: 'report', number: '05', label: configLabels.report, ...configStepGuides.report },
  {
    id: 'workbench',
    number: '06',
    label: { en: 'Choose what goes in the report', zh: '在工作台挑选结论' },
    what: {
      en: 'Read the finding cards in the workbench, then press “Add to report” on the ones you want to keep.',
      zh: '先看工作台的结论卡，再点右上角“写入报告”，决定哪些结论进入报告。',
    },
    why: {
      en: 'The workbench gives you candidates. You decide which ones you trust enough to hand over.',
      zh: '工作台给的是候选结论，最终采用哪些由你判断。',
    },
    result: {
      en: 'The right-hand decision-brief preview updates immediately. Press it again to remove a finding.',
      zh: '右侧的决策简报预览会马上更新；再点一次就能移出一条结论。',
    },
  },
  {
    id: 'final-report',
    number: '07',
    label: { en: 'Edit the decision brief, download or print', zh: '改决策简报、下载或打印' },
    what: {
      en: 'Open the decision brief, press “Edit” to change the title or short summary, then press “Done”.',
      zh: '打开决策简报，点“编辑”改标题或导语，改完点“完成”。',
    },
    why: {
      en: 'The decision brief only contains findings marked “In report”. Make the wording say what you mean.',
      zh: '决策简报只包含你写入的结论；把文字改成你真正想说的。',
    },
    result: {
      en: 'Press “Export .md” to download a Markdown file, or “Print” to print or save a PDF. Go back to Findings to change what is included.',
      zh: '点“导出 .md”下载文件，或点“打印”打印/另存为 PDF；要增减结论就回到“发现”。',
    },
  },
  {
    id: 'ai-prd',
    number: '08',
    label: { en: 'Write the AI feature PRD', zh: '写 AI 功能 PRD' },
    what: {
      en: 'Open “03 PRD” in the workflow bar. Select the findings to cite, fill in the product name, target user, problem and expected outcome, then press “Generate AI feature PRD”.',
      zh: '点工作流栏的“03 PRD”，勾选要引用的发现，填写产品名、目标用户、问题和期望结果，再点“生成 AI 功能 PRD”。',
    },
    why: {
      en: 'This is where a validated problem becomes something a team can build: the AI boundary, tools and output contract, acceptance criteria, risks and rollback all need to be explicit.',
      zh: '这一步把被验证的问题变成团队可以执行的需求：AI 能力边界、工具与输出协议、验收标准、风险和回滚都要说清楚。',
    },
    result: {
      en: 'You get a ten-section, editable PRD that keeps unknowns as “to confirm”. Copy or export Markdown; with a model configured you can also review up to three proposed rewrites, apply or undo each one.',
      zh: '得到一份 10 个章节、可直接编辑的 PRD，没填的地方保持“待确认”。可复制或导出 Markdown；配置模型后还能获取最多 3 条改写提案，逐条应用或撤销。',
    },
  },
  {
    id: 'ai-quality',
    number: '09',
    label: { en: 'Check AI quality — then iterate', zh: '看 AI 质量，再回到下一轮' },
    what: {
      en: 'Open “04 AI quality”. Run the rule baseline first; if a model is configured, run the model evaluation on the same eight golden tasks. Review failures, feedback and the red-team checks.',
      zh: '点工作流栏的“04 AI 质量”。先跑规则基线；配置模型后，在同一组 8 个黄金任务上运行模型评测。展开逐题结果，查看失败、用户反馈和红队检查。',
    },
    why: {
      en: 'A fluent answer is not a pass. Each task separately checks tool choice, schema, grounded facts and whether the requested channel actually answered. Feedback shows what happened after the result reached a person.',
      zh: '回答流畅不等于通过。每题分别检查工具调用、结构、事实一致性，以及请求的模型通道是否真的完成；反馈则记录用户拿到结果后做了什么。',
    },
    result: {
      en: 'You get case-level evidence, not a single vanity score. Negative ratings enter a local review queue; use “Back to findings for the next round” to fix the evidence, brief or PRD and test again.',
      zh: '你得到的不是一个大分数，而是逐题证据。差评会进入本地“待复核”队列；点“回到发现，开始下一轮”，修正证据、简报或 PRD 后再测。',
    },
  },
];

export const glossary: { term: Bi; plain: Bi }[] = [
  {
    term: { en: 'Compare time (window)', zh: '对比时间（口径）' },
    plain: {
      en: 'Which weeks are being compared with which earlier weeks.',
      zh: '拿最近哪几周，和前面哪几周作比较。',
    },
  },
  {
    term: { en: 'Questions (Skills)', zh: '分析问题（Skills）' },
    plain: {
      en: 'The five questions the system can answer: trend, cause, unusual week, channel mix and cost.',
      zh: '系统能回答的五类问题：趋势、原因、异常、渠道变化、成本。',
    },
  },
  {
    term: { en: 'Evidence', zh: '证据' },
    plain: {
      en: 'The actual numbers behind a conclusion. They let you check the claim.',
      zh: '支撑一句结论的原始数字，用来核对这句话是否站得住。',
    },
  },
  {
    term: { en: 'Caveat', zh: '边界' },
    plain: {
      en: 'What the conclusion does not prove. For example, “video accounts for most of the drop” does not mean video caused it.',
      zh: '这句话不能说明什么。比如“视频贡献了大部分降幅”不等于“视频导致了下降”。',
    },
  },
  {
    term: { en: 'Add to report (adopt)', zh: '写入报告（原“采纳”）' },
    plain: {
      en: 'Put this finding into the final report. Press again to take it out.',
      zh: '把这条结论放进最终报告；再点一次就移出。',
    },
  },
  {
    term: { en: 'Report format', zh: '报告样式' },
    plain: {
      en: 'How much detail the final report carries: charts, method notes and closing text.',
      zh: '最终报告保留多少内容：图表、方法说明和结尾。',
    },
  },
];
