import { ArrowDown } from '@phosphor-icons/react';
import type { Bi } from '../lib/i18n';
import { t, tx, useLanguage } from '../lib/i18n';
import { usePrefersReducedMotion } from '../lib/useReducedMotion';
import '../styles/example-primer.css';

const fields: Bi[][] = [
  [
    { en: 'Date', zh: '日期' },
    { en: 'Content type', zh: '内容类型' },
    { en: 'Channel', zh: '渠道' },
  ],
  [
    { en: 'Impressions', zh: '曝光量' },
    { en: 'Reads', zh: '阅读量' },
    { en: 'Engagements', zh: '互动量' },
  ],
  [
    { en: 'New follows', zh: '新增关注' },
    { en: 'Leads', zh: '引流咨询' },
    { en: 'Spend', zh: '投放花费' },
  ],
];

const questions: Bi[] = [
  {
    en: 'Have recent leads fallen?',
    zh: '最近咨询量有没有变少？',
  },
  {
    en: 'If they did, which content type accounts for most of the fall?',
    zh: '如果少了，主要是哪种内容在减少？',
  },
  {
    en: 'Is any week unusual? How much can we trust these conclusions?',
    zh: '有没有哪一周不正常？这些结论能信到什么程度？',
  },
];

const walkthrough: { label: Bi; text: Bi }[] = [
  {
    label: { en: 'Raw data', zh: '原始数据' },
    text: {
      en: 'The table has 768 rows, but a single row cannot yet give a conclusion.',
      zh: '表中有 768 行记录，但单独看这些记录还不能直接下结论。',
    },
  },
  {
    label: { en: 'Compare time', zh: '对比时间' },
    text: {
      en: 'Compare the latest four weeks with the previous four. Read-through falls from 36.1% to 32.7%.',
      zh: '用最近 4 周对比前 4 周。阅读率从 36.1% 降到 32.7%。',
    },
  },
  {
    label: { en: 'Change breakdown', zh: '变化来自哪里' },
    text: {
      en: 'Total leads fall by 3,285, and video accounts for 2,190 of that, or 67% of the whole drop. So we look at video first. This only says the fall is concentrated in video; it does not prove that video caused it.',
      zh: '总咨询少了 3,285 条，其中视频少了 2,190 条，占全部降幅的 67%。所以先看视频；但这只能说明“主要集中在视频”，不能直接证明“视频导致了下降”。',
    },
  },
  {
    label: { en: 'Check for an anomaly', zh: '查异常' },
    text: {
      en: 'In the week of 23 November, video read-through on recommendation was only 14.6%, while it is usually around 31.9%. This is an unusual point: first check whether it is a data problem or a one-off.',
      zh: '11 月 23 日那一周，推荐渠道的视频阅读率只有 14.6%，而平时大约 31.9%。这是一个异常点，要先检查是数据问题还是偶然波动。',
    },
  },
  {
    label: { en: 'Conclusions and evidence', zh: '结论与依据' },
    text: {
      en: 'After these steps we get five findings. Each one includes the conclusion, the evidence, its limits and a suggested next step.',
      zh: '走完前面几步，会得到 5 条发现。每条都包括：结论、证据、边界和下一步建议。',
    },
  },
];

export default function ExamplePrimer() {
  const { lang } = useLanguage();
  const reducedMotion = usePrefersReducedMotion();
  const scrollToExample = () => {
    const section = document.getElementById('descent');
    if (!section) {
      window.sessionStorage.setItem('corollary:scroll-after-route', 'descent');
      window.location.hash = '#/';
      return;
    }
    window.scrollTo({
      top: window.scrollY + section.getBoundingClientRect().top,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <section className="primer" id="example-primer" aria-labelledby="example-primer-title">
      <div className="primer-card glass-panel">
        <p className="micro">{t(lang, 'Example notes', '例子说明')}</p>
        <h2 id="example-primer-title">{t(lang, 'Read first: what is this example?', '先读：这个例子是什么')}</h2>
        <p className="primer-lede">
          {t(
            lang,
            'Here is a fictional weekly content-operations report, to show how a table becomes a conclusion backed by evidence.',
            '先举个例子：用一份虚构的内容运营周报，来看清“一张表怎么变成有证据的结论”。',
          )}
        </p>
        <p>
          {t(
            lang,
            'Imagine you run an account and publish video, image-and-text posts, Q&A and live streams on several channels every week. The table records:',
            '假设你负责一个账号，每周在不同渠道发视频、图文、问答和直播。表里记录：',
          )}
        </p>
        <div className="primer-fields" aria-label={t(lang, 'Fields in the table', '表里的字段')}>
          <ul>
            {fields.map((group) => (
              <li key={group.map((field) => field.en).join('-')}>
                {group.map((field) => tx(field, lang)).join(lang === 'zh' ? '、' : ', ')}
              </li>
            ))}
          </ul>
        </div>
        <p className="primer-count">
          {t(lang, 'That is 768 rows across 12 weeks.', '一共 768 行、12 周。')}
        </p>
        <div className="primer-questions">
          <h3>{t(lang, 'That raises three questions:', '于是有了三个问题：')}</h3>
          <ol>
            {questions.map((question) => (
              <li key={question.en}>{tx(question, lang)}</li>
            ))}
          </ol>
        </div>
        <h3 className="primer-subhead">{t(lang, 'Here is the walkthrough:', '下面带你走一遍：')}</h3>
        <ol className="primer-walkthrough">
          {walkthrough.map((step) => (
            <li key={step.label.en}>
              <h4>{tx(step.label, lang)}</h4>
              <p>{tx(step.text, lang)}</p>
            </li>
          ))}
        </ol>
        <div className="primer-actions">
          <button type="button" className="primer-start" onClick={scrollToExample}>
            {t(lang, 'Finished reading? Start the six-screen example', '看完说明，开始看 6 屏示例')}
            <ArrowDown size={18} weight="regular" aria-hidden="true" />
          </button>
          <a href="#/configure">
            {t(lang, 'Already understand it? Set up the analysis →', '已了解？直接去配置分析 →')}
          </a>
        </div>
      </div>
    </section>
  );
}
