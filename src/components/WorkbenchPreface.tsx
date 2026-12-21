import type { Analysis } from '../lib/analysis';
import { t, tx, type Lang } from '../lib/i18n';
import '../styles/workbench-preface.css';

type WorkbenchPrefaceProps = {
  analysis: Analysis;
  lang: Lang;
  insightCount: number;
};

export default function WorkbenchPreface({ analysis, lang, insightCount }: WorkbenchPrefaceProps) {
  const windowLabel = tx(analysis.window.label, lang);
  return (
    <section
      className="wb-preface"
      aria-label={t(lang, 'Before you start', '前提提要')}
      data-wb-preface
    >
      <div className="wb-preface-card">
        <div className="wb-preface-head">
          <p className="micro">{t(lang, 'Before you start', '前提提要')}</p>
          <p className="wb-preface-title">
            {t(lang, 'You are doing an evidence-first review.', '你正在做一次有证据的内容复盘。')}
          </p>
        </div>

        <div className="wb-preface-grid">
          <article className="wb-preface-item">
            <p className="wb-preface-label">{t(lang, 'The moment', '此刻的背景')}</p>
            <p>
              {t(
                lang,
                `Before the weekly meeting you have a ${analysis.meta.weeks}-week, ${analysis.meta.rows}-row content-operations table. The current comparison is “${windowLabel}”.`,
                `周会前，你手上有一张 ${analysis.meta.weeks} 周、${analysis.meta.rows} 行的内容运营表，当前对比窗口是「${windowLabel}」。`,
              )}
            </p>
          </article>

          <article className="wb-preface-item">
            <p className="wb-preface-label">{t(lang, 'Who you are, and what you need to do', '你是谁，要做什么')}</p>
            <p>
              {t(
                lang,
                `You are the content-growth owner. Read the ${insightCount} candidate findings below and decide which ones earn a place in the decision brief — after checking their evidence and limits.`,
                `你是负责内容增长复盘的业务负责人。先读下面 ${insightCount} 条候选发现，再决定哪些值得写进决策简报；采用之前，先核对证据与边界。`,
              )}
            </p>
          </article>

          <article className="wb-preface-item">
            <p className="wb-preface-label">{t(lang, 'What this site can do for you', '这个网站能帮你')}</p>
            <ul className="wb-preface-list">
              <li>
                <strong>{t(lang, 'Do the math', '算清')}</strong>
                {t(lang, 'Read trends, breakdowns, anomalies and cost from one table.', '用同一张表看清趋势、拆分、异常与成本。')}
              </li>
              <li>
                <strong>{t(lang, 'Show the proof', '核实')}</strong>
                {t(lang, 'Give every finding its numbers, definition and limits.', '为每条发现标出数字、口径和“不能证明什么”。')}
              </li>
              <li>
                <strong>{t(lang, 'Hand it over', '交付')}</strong>
                {t(lang, 'Turn the evidence you choose into a decision brief, an AI feature PRD and a quality check.', '把选中的证据写成决策简报、AI 功能 PRD，并用评测与反馈检验 AI 质量。')}
              </li>
            </ul>
          </article>
        </div>

        <p className="wb-preface-foot">
          {t(
            lang,
            'It does not decide for you. Data stays in this browser; without a model key, local rules still complete the analysis and evaluation.',
            '它不替你拍板。数据留在浏览器里；没有模型 Key，也能用本地规则完成分析与评测。',
          )}
        </p>
      </div>
    </section>
  );
}
