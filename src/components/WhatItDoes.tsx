import { ArrowDown } from '@phosphor-icons/react';
import type { Bi } from '../lib/i18n';
import { t, tx, useLanguage } from '../lib/i18n';
import { usePrefersReducedMotion } from '../lib/useReducedMotion';
import '../styles/what-it-does.css';

const canDo: Bi[] = [
  {
    en: 'Compare two time ranges: see how impressions, reads, engagements, follows, leads and spend changed.',
    zh: '把两个时间段的数字放在一起：看曝光、阅读、互动、新增关注、咨询和花费分别变了多少。',
  },
  {
    en: 'Find where the change came from: which content type or channel accounts for most of the rise or fall.',
    zh: '找到变化主要来自哪里：是哪种内容、哪个渠道带来了大部分升幅或降幅。',
  },
  {
    en: 'Spot unusual weeks: a week that is far from normal and should be checked for a data issue or a one-off.',
    zh: '检查异常：有没有哪一周明显偏离平时，需要先查数据和偶发波动。',
  },
  {
    en: 'See channel mix and cost per lead: is search holding things up? Which content × channel combination costs the most?',
    zh: '看渠道结构和单次咨询成本：搜索是不是在托底？哪个内容 × 渠道最贵？',
  },
  {
    en: 'Produce a report: you choose which findings go in, then edit the title and summary, download Markdown or print.',
    zh: '形成一份报告：你决定哪些发现写入报告，之后可以改标题和导语，下载 Markdown 或打印。',
  },
];

const whenToUse: Bi[] = [
  {
    en: 'Weekly or period reviews for a content or marketing team, and a short brief for the weekly meeting.',
    zh: '内容运营或市场团队做每周／阶段复盘，准备周会上的摘要。',
  },
  {
    en: 'When leads fall or paid reach gets more expensive: find a lead to investigate before deciding what to check next.',
    zh: '咨询量变少、投放变贵时，先找线索，再决定下一步查什么。',
  },
  {
    en: 'When you want to understand what changed on a content account without building a stack of spreadsheet formulas first.',
    zh: '想快速理解一个内容账号最近发生了什么，而不想先做一堆表格公式。',
  },
  {
    en: 'For an interviewer or recruiter to see a complete product flow: from data input and analysis choices to evidence, limits and a report.',
    zh: '面试官或招聘方查看一个完整的产品原型：从数据输入、分析口径到证据和报告。',
  },
];

const scope: Bi[] = [
  {
    en: 'A weekly content-operations table with dates, content types, channels, topics, impressions, reads, engagements, new follows, leads and spend.',
    zh: '按周汇总的内容运营数据表：包含日期、内容类型、渠道、话题方向、曝光量、阅读量、互动量、新增关注、引流咨询和投放花费。',
  },
  {
    en: 'Column names must map to these fields. Mapping can be corrected on upload, but a table with different fields cannot be analysed.',
    zh: '列名要能对应到这些字段；上传时可以手动调整对应关系，字段不匹配就无法分析。至少需要 4 周数据。',
  },
  {
    en: 'The built-in sample works immediately, or you can upload your own CSV. Analysis and storage happen in this browser; the table is not uploaded to a server.',
    zh: '内置示例可以直接体验，也可以上传自己的 CSV。计算和保存都在当前浏览器中完成，不上传服务器。',
  },
];

const limits: Bi[] = [
  {
    en: 'It is not a general analysis tool for any Excel table or any industry. It analyses weekly content-operations data.',
    zh: '不是任意 Excel 或任意行业的通用分析工具；分析对象是内容运营的周报型数据。',
  },
  {
    en: 'It does not predict the future or change campaigns for you. It compares historical data.',
    zh: '不是预测工具，也不会自动调整投放或内容；它用历史数据做对比。',
  },
  {
    en: 'It does not prove cause. Every conclusion states its evidence and limits; treat it as a lead for the next check.',
    zh: '不证明因果；结论会写明证据和边界，只作为下一步检查的线索。',
  },
  {
    en: 'It is not a live dashboard or a multi-user workspace. This is a design prototype.',
    zh: '不是实时看板或多用户协作平台；这是一个设计原型。',
  },
];

function ItemList({ items }: { items: Bi[] }) {
  const { lang } = useLanguage();
  return (
    <ul>
      {items.map((item) => (
        <li key={item.en}>{tx(item, lang)}</li>
      ))}
    </ul>
  );
}

export default function WhatItDoes() {
  const { lang } = useLanguage();
  const reducedMotion = usePrefersReducedMotion();
  const scrollToPrimer = () => {
    const section = document.getElementById('example-primer');
    if (!section) return;
    window.scrollTo({
      top: window.scrollY + section.getBoundingClientRect().top,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <section className="what-it-does" id="what-it-does" aria-labelledby="what-it-does-title">
      <div className="what-it-does-card glass-panel">
        <p className="micro">{t(lang, 'Start here · product notes', '先看这里 · 产品说明')}</p>
        <h2 id="what-it-does-title">{t(lang, 'What can this page help you do?', '这个网页能帮你做什么？')}</h2>
        <p className="what-lede">
          {t(
            lang,
            'It turns a weekly content-operations table into changes, possible causes and a report where every finding carries its evidence.',
            '它是一个内容运营周报分析原型：把一张表变成变化、原因线索和一份有证据的报告。',
          )}
        </p>
        <div className="what-grid">
          <article className="what-panel what-panel--do">
            <h3>{t(lang, 'What it can do for you', '它能帮你做什么')}</h3>
            <ItemList items={canDo} />
          </article>
          <article className="what-panel">
            <h3>{t(lang, 'When it is useful', '适合用在这些时候')}</h3>
            <ItemList items={whenToUse} />
          </article>
          <article className="what-panel">
            <h3>{t(lang, 'Scope: what it can analyse now', '适用范围：现在能分析什么')}</h3>
            <ItemList items={scope} />
          </article>
          <article className="what-panel">
            <h3>{t(lang, 'What it does not do', '它不做什么')}</h3>
            <ItemList items={limits} />
          </article>
        </div>
        <p className="what-note">
          {t(
            lang,
            'For an interviewer or recruiter: this is a working prototype of one complete flow — choosing an analysis view, checking evidence and its limits, deciding which conclusions enter the report, then editing and exporting it.',
            '如果你是在看作品的面试官或招聘方：这是一个可以上手操作的产品原型，展示完整流程——选择分析口径、核对证据和边界、由使用者决定哪些结论写入报告，再编辑和导出。',
          )}
        </p>
        <button type="button" className="what-next" onClick={scrollToPrimer}>
          {t(lang, 'See a worked example', '先看一个完整例子')}
          <ArrowDown size={18} weight="regular" aria-hidden="true" />
        </button>
        <a className="what-case-link" href="#/case-study">
          {t(lang, 'Read the full product case →', '看完整产品案例 →')}
        </a>
      </div>
    </section>
  );
}
