import Brand from './Brand';
import ExamplePrimer from './ExamplePrimer';
import LanguageToggle from './LanguageToggle';
import WhatItDoes from './WhatItDoes';
import type { Bi } from '../lib/i18n';
import { t, tx, useLanguage } from '../lib/i18n';
import '../styles/guide.css';
import '../styles/case-study.css';

const decisions: { title: Bi; body: Bi }[] = [
  {
    title: { en: 'Choose the comparison before reading the numbers', zh: '先定对比时间，再看数字' },
    body: {
      en: '“Up” or “down” means nothing until the two periods are stated. This choice is deliberately the first step, and every figure is recalculated when it changes.',
      zh: '不先说清“和哪几周比”，涨跌就没有意义。所以第一步就要求先选对比时间，换了时间范围，后面的数字会全部重算。',
    },
  },
  {
    title: { en: 'Evidence and a caveat travel together', zh: '证据和边界一起出现' },
    body: {
      en: 'A conclusion can be checked against its source numbers, and it must say what it does not prove. “Video accounts for most of the drop” is different from “video caused the drop”.',
      zh: '每个结论旁边都有可核对的数字，也必须说明哪里不能说得太满。“视频占了大部分降幅”不等于“视频导致了下降”。',
    },
  },
  {
    title: { en: 'Deterministic numbers, not model guesses', zh: '数字由确定性规则计算，不靠模型猜' },
    body: {
      en: 'All metrics come from explicit calculations on the table. Language can be generated from templates, but the numbers are not left to a language model to invent.',
      zh: '所有指标都由明确的公式从表里算出来。文字可以按模板组织，但数字不交给语言模型自由生成。',
    },
  },
  {
    title: { en: 'The person decides what goes in the report', zh: '最后采用哪些发现，由人决定' },
    body: {
      en: 'The workbench gives candidate findings. The user chooses which ones are written into the report, edits the title and summary, and exports it.',
      zh: '工作台只给候选发现；哪些写入报告由使用者决定，标题和导语也能自己改，再导出或打印。',
    },
  },
  {
    title: { en: 'Start narrow: content operations, not every table', zh: '先做窄场景：内容运营，不是所有表' },
    body: {
      en: 'The prototype supports a specific weekly content table so it can teach one complete flow properly. Breadth can come later; a trustworthy first flow matters more now.',
      zh: '这个原型先把内容运营周报这一个场景做完整，而不是一开始就做通用 BI。先让一条流程可信，再考虑扩展。',
    },
  },
  {
    title: { en: 'Keep the table in the browser', zh: '数据留在浏览器里' },
    body: {
      en: 'Uploaded tables are parsed, analysed and stored locally in this browser. There is no account or server-side data store in this prototype.',
      zh: '上传的数据表在当前浏览器里解析、分析和保存；这个原型没有账号系统，也没有服务器端数据存储。',
    },
  },
];

const priorities: { label: Bi; text: Bi }[] = [
  {
    label: { en: 'Now · already in the prototype', zh: '现在 · 原型已实现' },
    text: {
      en: 'Sample and CSV upload, field mapping and validation, time-window choice, five analysis questions, evidence/caveat display, workbench report selection, editable report, Markdown export and print, local browser storage.',
      zh: '内置样本和 CSV 上传、字段对应与校验、选择对比时间、五类分析问题、证据与边界展示、工作台写入报告、报告编辑、Markdown 导出与打印、本浏览器本地保存。',
    },
  },
  {
    label: { en: 'Next · validate with users', zh: '下一步 · 找用户验证' },
    text: {
      en: 'Five short task sessions with content operators: can they explain what changed, where to look next and what the conclusion does not prove? Use what they misunderstand to rewrite the guide and labels.',
      zh: '找 5 位内容运营做短任务测试：能不能自己说出哪里变了、下一步查什么、这个结论不能证明什么。根据他们看不懂的地方改说明和标签。',
    },
  },
  {
    label: { en: 'Later · only after the core is trusted', zh: '以后 · 先验证核心，再扩展' },
    text: {
      en: 'More content-operation scenarios or extra analysis templates, then team collaboration and monitoring. These are possibilities, not commitments in this version.',
      zh: '更多内容运营场景或分析模板，再往后才考虑团队协作和持续监测。这些是可能的方向，不是这个版本已有的功能。',
    },
  },
];

const privacyPoints: Bi[] = [
  {
    en: 'Computations, including charts and the report, happen in this browser.',
    zh: '计算、图表和报告都在当前浏览器中完成。',
  },
  {
    en: 'An uploaded CSV is parsed and saved in this browser so a reload can restore it. It is not sent to a server by this prototype.',
    zh: '上传的 CSV 在当前浏览器里解析并保存，刷新后才能恢复；这个原型不会把它发送到服务器。',
  },
  {
    en: 'Choose “Use sample” in Configure, then “Enter workbench”, to remove the saved upload from this browser.',
    zh: '在配置分析里选“使用样本”，再点“进入工作台”，即可移除浏览器里保存的上传数据。',
  },
  {
    en: 'This is a design prototype, not a production data platform. Report edits are kept only in the current page session.',
    zh: '这是设计原型，不是生产级数据平台；报告的标题和导语修改只在当前页面会话中保留。',
  },
];

const faqs: { q: Bi; a: Bi }[] = [
  {
    q: { en: 'Is this a forecasting tool?', zh: '它是预测工具吗？' },
    a: {
      en: 'No. It compares periods that already happened. It does not predict next month, and every analysis is an observation about the current table.',
      zh: '不是。它对比的是已经发生的时间段，不预测下个月会怎样；所有结论都是对当前这张表的观察。',
    },
  },
  {
    q: { en: 'Does my uploaded data leave my computer?', zh: '上传的数据会被传到服务器吗？' },
    a: {
      en: 'No. This prototype reads, calculates and saves an uploaded table in this browser. There is no account system or server-side upload in this build.',
      zh: '不会。这个原型在当前浏览器里读取、计算并保存上传表；当前版本没有账号系统，也不会有服务器端上传。',
    },
  },
  {
    q: { en: 'Why can’t it analyse just any Excel file?', zh: '为什么不能直接分析任意 Excel？' },
    a: {
      en: 'It is designed for weekly content-operations tables. The columns need to map to date, content type, channel, impressions, reads, leads, spend and the optional fields shown on upload.',
      zh: '它专门分析按周汇总的内容运营表，列名要能对应到日期、内容类型、渠道、曝光量、阅读量、引流咨询、投放花费，以及上传窗口中列出的可选字段。',
    },
  },
  {
    q: { en: 'Why not just let an AI write the conclusions?', zh: '为什么不是直接让 AI 写结论？' },
    a: {
      en: 'The numbers have to be traceable. Here the calculations are deterministic, and conclusions are shown with evidence and limits. The product is intentionally not a free-form chatbot.',
      zh: '因为数字必须能追溯。这里由明确规则计算，每条结论都带证据和边界；这个产品故意不做成只会聊天的机器人。',
    },
  },
  {
    q: { en: 'What can I do with the report?', zh: '报告可以怎么用？' },
    a: {
      en: 'Choose findings in the workbench, edit the title and summary in the report, then export a Markdown file or print it. You can also save it as a PDF from the print dialog.',
      zh: '在工作台选择要写入的发现，到报告页改标题和导语，然后导出 Markdown 或打印；也可以在打印窗口里另存为 PDF。',
    },
  },
  {
    q: { en: 'Can I fully trust every finding?', zh: '每条发现都能完全相信吗？' },
    a: {
      en: 'No. Each finding shows its caveat: a comparison is not a controlled experiment, a contribution share is not a causal proof, and one unusual week may be noise. Treat them as leads for the next check.',
      zh: '不能。每条发现都有“边界”：观察对比不等于受控实验，贡献占比不等于因果证明，单周异常也可能是噪声。它们只是下一步检查的线索。',
    },
  },
];

export default function CaseStudy() {
  const { lang } = useLanguage();
  return (
    <div className="guide-page page-dark case-study-page">
      <header className="guide-top">
        <div className="guide-top-left">
          <Brand lang={lang} />
          <span className="wb-slash" aria-hidden="true">/</span>
          <span className="wb-current">{t(lang, 'Product case', '产品案例')}</span>
        </div>
        <nav className="guide-top-nav" aria-label={t(lang, 'Product case links', '产品案例链接')}>
          <a href="#/">{t(lang, 'Home', '首页')}</a>
          <a href="#/guide">{t(lang, 'How to use', '怎么用')}</a>
          <a href="#/configure">{t(lang, 'Set up', '配置分析')}</a>
          <LanguageToggle />
        </nav>
      </header>

      <main className="guide-main case-main" id="main-content" tabIndex={-1}>
        <section className="guide-intro glass-panel case-intro">
          <p className="micro">{t(lang, 'Product case · design notes', '产品案例 · 设计说明')}</p>
          <h1>{t(lang, 'This prototype is designed for content operators, and for product minds.', '把一张周报，变成有证据的结论。')}</h1>
          <p className="guide-lede">
            {t(
              lang,
              'This is the product case behind Corollary: a working analysis prototype for content operations. It is less about adding more charts and more about helping someone decide what happened, what to check next and how far a conclusion can be trusted.',
              '这是明析 Corollary 的产品案例：一个面向内容运营者的分析原型。它想解决的不是“有没有更多图表”，而是“看完数字以后，下一步该做什么、这个结论能信多少”。',
            )}
          </p>
        </section>

        <section className="case-quick glass-panel" aria-labelledby="case-quick-title">
          <p className="micro">{t(lang, 'Fastest path', '最短体验路径')}</p>
          <h2 id="case-quick-title">{t(lang, 'Choose how you want to start', '不用按顺序看，选一个入口开始')}</h2>
          <div className="case-quick-links">
            <a href="#/"><span>01</span>{t(lang, 'See the worked example from the start', '从首页示例开始看')}</a>
            <a href="#/guide"><span>02</span>{t(lang, 'Read the illustrated guide', '看图文使用指南')}</a>
            <a href="#/configure"><span>03</span>{t(lang, 'Try the analysis setup', '直接体验配置分析')}</a>
            <a href="#/report"><span>04</span>{t(lang, 'Open the finished report', '只看报告成稿')}</a>
          </div>
        </section>

        <section className="case-section glass-panel">
          <p className="micro">01</p>
          <h2>{t(lang, 'Who it is for, and when', '目标用户与场景')}</h2>
          <div className="case-grid">
            <div className="case-panel">
              <h3>{t(lang, 'Primary user', '主要用户')}</h3>
              <p>
                {t(
                  lang,
                  'Content operations and marketing teams who review results every week — especially teams without a dedicated data analyst.',
                  '每周要做内容复盘的内容运营或市场团队，尤其是没有专职数据分析师支持的人。',
                )}
              </p>
            </div>
            <div className="case-panel">
              <h3>{t(lang, 'The moment', '典型时刻')}</h3>
              <p>
                {t(
                  lang,
                  'Before the weekly meeting, the manager asks: “Why did leads fall this week compared with last month?” All the team has is a table.',
                  '周会前，老板问：“这周咨询为什么比上个月少了？” 团队手里只有一张表。',
                )}
              </p>
            </div>
          </div>
          <p className="case-small">
            {t(
              lang,
              'These are scenario hypotheses drawn from the design brief. No formal user research has been conducted yet.',
              '这些是根据题目设定的用户场景假设；目前还没有做过正式的用户调研。',
            )}
          </p>
        </section>

        <section className="case-section glass-panel">
          <p className="micro">02</p>
          <h2>{t(lang, 'The problem, in plain words', '问题定义')}</h2>
          <div className="case-grid">
            <div className="case-panel">
              <h3>{t(lang, 'A report gives numbers', '报表给得出数字')}</h3>
              <p>{t(lang, 'But people still have to work out what changed, why it might have changed and what to check next.', '但用户还得自己判断哪里变了、可能为什么、下一步该查什么。')}</p>
            </div>
            <div className="case-panel">
              <h3>{t(lang, 'AI gives answers', 'AI 给得出答案')}</h3>
              <p>{t(lang, 'But a confident sentence is hard to check, and a number without a source is hard to trust.', '但一句听起来很确定的话很难核对，一个没有出处的数字也很难相信。')}</p>
            </div>
            <div className="case-panel case-panel--accent">
              <h3>{t(lang, 'The question this product asks', '这个产品要回答的问题')}</h3>
              <p>
                {t(
                  lang,
                  'Can someone with no data background understand a conclusion and still check its evidence?',
                  '怎样让不懂数据分析的人也能看懂结论，同时又可以核对它的证据？',
                )}
              </p>
            </div>
          </div>
        </section>

        <section className="case-section glass-panel">
          <p className="micro">03</p>
          <h2>{t(lang, 'The product goal', '产品目标')}</h2>
          <p className="case-lede">
            {t(
              lang,
              'Help a content operator read a weekly report and come away with three things: what changed, where to look first, and how far the conclusion can be trusted — then turn that into an editable report.',
              '让不懂数据分析的内容运营看懂一份周报，能说清三件事：哪里变了、先查哪里、这个结论能信到什么程度——并把它变成一份可编辑的报告。',
            )}
          </p>
          <ul className="case-list">
            <li>{t(lang, 'Not just “show a chart”, but “answer the question behind the chart”.', '不是“多画几张图”，而是回答图背后的问题。')}</li>
            <li>{t(lang, 'Not “trust the AI”, but “check its evidence”.', '不是“相信 AI”，而是“核对证据”。')}</li>
            <li>{t(lang, 'Not “predict the future”, but “understand what already happened”.', '不是“预测未来”，而是“看懂已经发生的事”。')}</li>
          </ul>
        </section>

        <section className="case-section glass-panel">
          <p className="micro">04</p>
          <h2>{t(lang, 'The core flow', '核心流程')}</h2>
          <ol className="case-flow">
            <li><strong>{t(lang, 'Choose the data and time window', '选数据与对比时间')}</strong><span>{t(lang, 'Use the sample or upload a CSV; decide which weeks to compare.', '用内置样本或上传 CSV；决定拿哪几周和哪几周比。')}</span></li>
            <li><strong>{t(lang, 'Choose the questions', '选分析问题')}</strong><span>{t(lang, 'Pick which questions the analysis should answer.', '勾选这次想看哪些问题。')}</span></li>
            <li><strong>{t(lang, 'Choose how much evidence to see', '选证据看多细')}</strong><span>{t(lang, 'Decide how many numbers and which order to read them in.', '决定每个结论下展示多少证据、边界放在哪里。')}</span></li>
            <li><strong>{t(lang, 'Read findings and write some into the report', '看发现，写入报告')}</strong><span>{t(lang, 'Each card carries evidence and a caveat; you decide what to keep.', '每张卡都有证据和边界；哪些写进报告由你决定。')}</span></li>
            <li><strong>{t(lang, 'Edit and hand over the report', '修改并交付报告')}</strong><span>{t(lang, 'Change the title and summary, download Markdown or print.', '可以改标题和导语，导出 Markdown 或打印。')}</span></li>
          </ol>
          <a className="case-inline-link" href="#/guide">{t(lang, 'See the illustrated guide →', '看完整图文指南 →')}</a>
        </section>

        <section className="case-section glass-panel">
          <p className="micro">05</p>
          <h2>{t(lang, 'Why it is designed this way: key tradeoffs', '为什么这样设计：关键取舍')}</h2>
          <div className="case-grid case-grid--decisions">
            {decisions.map((item) => (
              <article className="case-panel" key={item.title.en}>
                <h3>{tx(item.title, lang)}</h3>
                <p>{tx(item.body, lang)}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="case-section glass-panel">
          <p className="micro">06</p>
          <h2>{t(lang, 'What comes first, next and later', '需求优先级：现在、下一步、以后')}</h2>
          <div className="case-priorities">
            {priorities.map((item) => (
              <div key={item.label.en}>
                <h3>{tx(item.label, lang)}</h3>
                <p>{tx(item.text, lang)}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="case-section glass-panel">
          <p className="micro">07</p>
          <h2>{t(lang, 'How we would know it helps', '怎么判断它有用')}</h2>
          <ul className="case-list">
            <li>{t(lang, 'A user can say, without help, what changed, where to look next and what the conclusion does not prove.', '用户不用别人解释，就能说出哪里变了、下一步先查什么、这个结论不能证明什么。')}</li>
            <li>{t(lang, 'The first useful finding takes less time than reading the raw table alone.', '第一次得到有用发现，比单看原始表更快。')}</li>
            <li>{t(lang, 'Users choose findings they trust and can explain why they left others out.', '用户能选出自己愿意采用的发现，并说出为什么放弃其他发现。')}</li>
          </ul>
          <p className="case-callout">
            {t(
              lang,
              'Current status: the mechanics have passed functional and offline checks; real user testing has not started. The next step is a short task test with about five content operators.',
              '当前状态：功能和离线检查已经通过；真实用户测试还没开始。下一步是找约 5 位内容运营做一次短任务测试。',
            )}
          </p>
        </section>

        <section className="case-section glass-panel">
          <p className="micro">08</p>
          <h2>{t(lang, 'Data and privacy', '数据与隐私')}</h2>
          <ul className="case-list">
            {privacyPoints.map((point) => <li key={point.en}>{tx(point, lang)}</li>)}
          </ul>
        </section>

        <section className="case-section glass-panel">
          <p className="micro">09</p>
          <h2>{t(lang, 'Frequently asked questions', '常见问题')}</h2>
          <div className="case-faq">
            {faqs.map((item) => (
              <details key={item.q.en}>
                <summary>{tx(item.q, lang)}</summary>
                <p>{tx(item.a, lang)}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="case-section glass-panel">
          <p className="micro">10</p>
          <h2>{t(lang, 'Known limits and what comes next', '已知限制与下一步')}</h2>
          <ul className="case-list">
            <li>{t(lang, 'Only weekly content-operations tables with the known fields; not an arbitrary Excel or industry analysis tool.', '只支持字段匹配的按周内容运营数据表，不是任意 Excel 或任意行业的分析工具。')}</li>
            <li>{t(lang, 'A design prototype: no accounts, real-time data or team workspace; report edits live only for the current page session.', '这是设计原型：没有账号、实时数据或团队协作；报告文字修改只在当前页面会话里保留。')}</li>
            <li>{t(lang, 'It shows evidence and limits, not causal proof. An unusual week can be noise; a contribution share is not a cause.', '它展示证据和边界，不证明因果；单周异常可能是噪声，贡献占比也不是原因。')}</li>
            <li>{t(lang, 'Next: user interviews and task tests, clearer metric explanations, then more content-operations templates.', '下一步：做用户访谈和任务测试，把指标解释写得更清楚，再考虑更多内容运营分析模板。')}</li>
          </ul>
        </section>

        <section className="guide-end glass-panel case-end">
          <h2>{t(lang, 'See it working for yourself.', '看它实际跑一遍。')}</h2>
          <p>{t(lang, 'Start with the sample; no upload is needed.', '先用内置样本试一次，不需要上传。')}</p>
          <a className="gl-primary" href="#/configure">{t(lang, 'Set up the analysis', '去配置分析')} <span aria-hidden="true">→</span></a>
        </section>

        <div className="case-appendix">
          <WhatItDoes />
          <ExamplePrimer />
        </div>
      </main>
    </div>
  );
}
