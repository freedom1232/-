import Brand from './Brand';
import LanguageToggle from './LanguageToggle';
import { flowGuide, glossary } from '../lib/guide';
import type { Bi } from '../lib/i18n';
import { t, tx, useLanguage } from '../lib/i18n';
import configWindowShot from '../assets/guide/guide-config-window.jpg';
import configSkillsShot from '../assets/guide/guide-config-skills.jpg';
import configEvidenceShot from '../assets/guide/guide-config-evidence.jpg';
import configReportShot from '../assets/guide/guide-config-report.jpg';
import workbenchShot from '../assets/guide/guide-workbench.jpg';
import reportShot from '../assets/guide/guide-report.jpg';
import '../styles/guide.css';

type Shot = { src: string; alt: Bi; legend: Bi[] };

const configLegend: Bi[] = [
  { en: 'The four steps. You can jump back at any time.', zh: '四个步骤，随时可以点回去改。' },
  { en: 'Your choice for this step.', zh: '这一步要选的选项。' },
  { en: 'Live preview. This changes as you choose.', zh: '实时预览：选一下，这里马上变。' },
  { en: 'Next step, or Enter workbench at the end.', zh: '下一步；最后一步是“进入工作台”。' },
];

const shots: Record<string, Shot> = {
  window: {
    src: configWindowShot,
    alt: { en: 'The Compare time configuration step with four numbered callouts.', zh: '配置器的“对比时间”步骤截图，带 4 个编号标注。' },
    legend: configLegend,
  },
  skills: {
    src: configSkillsShot,
    alt: { en: 'The Questions configuration step with five tick boxes and four numbered callouts.', zh: '配置器的“分析问题”步骤截图，有五个勾选项和 4 个编号标注。' },
    legend: configLegend,
  },
  evidence: {
    src: configEvidenceShot,
    alt: { en: 'The evidence configuration step with four numbered callouts.', zh: '配置器的“证据”步骤截图，带 4 个编号标注。' },
    legend: configLegend,
  },
  report: {
    src: configReportShot,
    alt: { en: 'The report format step with its summary panel and four numbered callouts.', zh: '配置器的“报告”步骤截图，有汇总面板和 4 个编号标注。' },
    legend: configLegend,
  },
  workbench: {
    src: workbenchShot,
    alt: { en: 'The workbench with its guide, finding cards, report preview and numbered callouts.', zh: '工作台截图：带使用说明、结论卡、报告预览和编号标注。' },
    legend: [
      { en: 'Read the always-visible guide first.', zh: '先读这块一直显示的使用说明。' },
      { en: 'Each card is one finding: conclusion, evidence and caveat.', zh: '每张卡片是一条发现：结论、证据和边界。' },
      { en: 'Press here to add or remove a finding from the report.', zh: '点这里，决定这条发现要不要写入报告。' },
      { en: 'The report preview updates as you choose.', zh: '这边是报告预览，会跟着你的选择变。' },
      { en: 'The number here is how many findings are in the report.', zh: '这里顶部的数字就是已写入报告的条数。' },
    ],
  },
  'final-report': {
    src: reportShot,
    alt: { en: 'The report page with guide, toolbar, editable paper and numbered callouts.', zh: '报告页截图：带说明、工具栏、可编辑报告和编号标注。' },
    legend: [
      { en: 'Read the guide first: what this report is and how to change it.', zh: '先读说明：这份报告是什么、怎么改。' },
      { en: 'Edit the title or summary; download Markdown; print or save a PDF.', zh: '在这里编辑标题或导语、下载 Markdown、打印或存 PDF。' },
      { en: 'The paper contains only the findings you added to the report.', zh: '报告正文只包含你点了“写入报告”的结论。' },
      { en: 'Go back to the workbench to add or remove findings.', zh: '要增减结论，回工作台。' },
    ],
  },
};

export default function Guide() {
  const { lang } = useLanguage();
  return (
    <div className="guide-page">
      <header className="guide-top glass-nav">
        <div className="guide-top-left">
          <Brand lang={lang} />
          <span className="wb-slash" aria-hidden="true">/</span>
          <span className="wb-current">{t(lang, 'How to use', '使用指南')}</span>
        </div>
        <nav className="guide-top-nav" aria-label={t(lang, 'Guide links', '指南链接')}>
          <a href="#/configure">{t(lang, 'Set up', '配置分析')}</a>
          <a href="#/workbench">{t(lang, 'Workbench', '工作台')}</a>
          <a href="#/report">{t(lang, 'Decision brief', '决策简报')}</a>
          <a href="#/prd">{t(lang, 'AI PRD', 'AI PRD')}</a>
          <a href="#/eval">{t(lang, 'AI quality', 'AI 质量')}</a>
          <a href="#/case-study">{t(lang, 'Product case', '产品案例')}</a>
          <LanguageToggle />
        </nav>
      </header>

      <main className="guide-main" id="main-content" tabIndex={-1}>
        <section className="guide-intro glass">
          <p className="micro">{t(lang, 'How to use this prototype', '这个原型怎么用')}</p>
          <h1>{t(lang, 'No data background? Follow these nine steps.', '不会用？按这 9 步走。')}</h1>
          <p className="guide-lede">
            {t(
              lang,
              'Every step says three things: what to do, why it matters, and what you get. The flow runs from findings to a decision brief, an AI feature PRD and AI quality, then back to the next round. You do not need to upload anything: the sample table is ready to use.',
              '每一步都说清三件事：要做什么、为什么做、会得到什么。流程从发现走到决策简报、AI 功能 PRD 和 AI 质量，再回到下一轮。不用上传也能用：内置样本已经准备好了。',
            )}
          </p>
          <div className="guide-actions">
            <a className="gl-primary" href="#/configure">
              {t(lang, 'Start: set up the analysis', '开始：配置分析')}
              <span aria-hidden="true">→</span>
            </a>
            <a className="gl-secondary" href="#/workbench">
              {t(lang, 'I have set it up: go to the workbench', '我已配置好：去工作台')}
            </a>
          </div>
          <p className="guide-small">
            {t(
              lang,
              'These instructions are also shown on the page where you need them. Look for “How to use” at the top of every page.',
              '同样的说明也会出现在你实际要用的页面上。每页顶部都能找到“怎么用”。',
            )}
          </p>
        </section>

        <section className="guide-flow" aria-labelledby="guide-flow-title">
          <div className="guide-section-heading">
            <p className="micro">{t(lang, 'The whole flow', '全流程')}</p>
            <h2 id="guide-flow-title">{t(lang, 'What happens at each step', '每一步在做什么、有什么用')}</h2>
          </div>
          <ol className="guide-step-list">
            {flowGuide.map((step) => {
              const shot = shots[step.id];
              return (
                <li className="guide-step glass" id={`guide-${step.id}`} key={step.id}>
                  <div className="guide-step-head">
                    <span className="guide-step-number" aria-hidden="true">{step.number}</span>
                    <div>
                      <p className="micro">{t(lang, 'Step', '第')} {Number(step.number)} {t(lang, 'of 9', '步，共 9 步')}</p>
                      <h3>{tx(step.label, lang)}</h3>
                    </div>
                  </div>
                  <dl className="guide-step-copy">
                    <div className="guide-row guide-row--do">
                      <dt>{t(lang, 'Do this', '做什么')}</dt>
                      <dd>{tx(step.what, lang)}</dd>
                    </div>
                    <div className="guide-row">
                      <dt>{t(lang, 'Why it matters', '为什么')}</dt>
                      <dd>{tx(step.why, lang)}</dd>
                    </div>
                    <div className="guide-row guide-row--result">
                      <dt>{t(lang, 'What you get', '结果')}</dt>
                      <dd>{tx(step.result, lang)}</dd>
                    </div>
                  </dl>
                  {shot && (
                    <figure className="guide-shot">
                      <img src={shot.src} alt={tx(shot.alt, lang)} loading="lazy" />
                      <figcaption>
                        <span className="guide-shot-label">{t(lang, 'Look at the numbered parts:', '看图标号：')}</span>
                        <ol>
                          {shot.legend.map((item, index) => (
                            <li key={item.en}>
                              <span className="guide-legend-number" aria-hidden="true">{index + 1}</span>
                              {tx(item, lang)}
                            </li>
                          ))}
                        </ol>
                      </figcaption>
                    </figure>
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        <section className="guide-glossary glass" aria-labelledby="guide-glossary-title">
          <p className="micro">{t(lang, 'Plain-language glossary', '人话词典')}</p>
          <h2 id="guide-glossary-title">{t(lang, 'A few terms, in plain words', '几个词，用大白话说')}</h2>
          <dl>
            {glossary.map((item) => (
              <div key={item.term.en}>
                <dt>{tx(item.term, lang)}</dt>
                <dd>{tx(item.plain, lang)}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="guide-end glass" aria-label={t(lang, 'Ready to start', '可以开始了')}>
          <h2>{t(lang, 'Ready? Start with the first choice.', '可以开始了？先选对比时间。')}</h2>
          <p>
            {t(
              lang,
              'If you are unsure, keep the defaults. You can change everything later.',
              '不确定选什么，就先留着默认值。之后随时可以回来改。',
            )}
          </p>
          <a className="gl-primary" href="#/configure">
            {t(lang, 'Go to the analysis setup', '去配置分析')} <span aria-hidden="true">→</span>
          </a>
        </section>
      </main>
    </div>
  );
}
