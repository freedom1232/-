import { useEffect, useRef } from 'react';
import { useLanguage, type Lang } from '../lib/i18n';
import { descentChapters } from '../lib/descent';
import DescentExample from '../components/DescentExample';
import ExampleFindingPreview from '../components/ExampleFindingPreview';

type SavarraHomeProps = {
  onStartSample: () => void;
  onStartPrefilled: () => void;
  onStartUpload: () => void;
};

const COPY: Record<Lang, {
  label: string;
  quote: string;
  sceneLabel: string;
  whyTitle: [string, string];
  footLeft: string;
}> = {
  en: {
    label: 'CONTENT OPS WEEKLY REVIEW',
    quote: 'FIRST ASK WHICH WEEKS MOVED, THEN ASK WHERE THE CHANGE CAME FROM. WRITE ONLY CHECKED FINDINGS INTO THE REPORT, SO EVERY CONCLUSION HAS A RECEIPT.',
    sceneLabel: 'EXAMPLE · A LEAD-DROP BREAKDOWN',
    whyTitle: ['SIX SCREENS,', 'ONE RECEIPT'],
    footLeft: 'Corollary · An evidence-first weekly review for content teams',
  },
  zh: {
    label: '内容运营周报分析工具',
    quote: '先问哪几周在变，再问变化来自哪里；把核对过的发现写进报告，让每个结论都有据可查。',
    sceneLabel: '示例 · 一次咨询降幅拆解',
    whyTitle: ['六屏看懂', '一次分析'],
    footLeft: '明析 Corollary · 给内容运营的周报分析工具',
  },
};

/* stage captions shown while scrolling through the hero → prologue transition */
const STAGES: Array<{
  key: string;
  kicker: { en: string; zh: string };
  title: { en: string; zh: string };
  sub: { en: string; zh: string };
}> = [
  {
    key: 'ingest',
    kicker: { en: 'INGEST', zh: '数据接入' },
    title: { en: 'Upload & scan', zh: '上传数据，自动扫描' },
    sub: { en: 'Multi-format intake · field checks · metric build', zh: '多格式接入 · 字段校验 · 指标计算' },
  },
  {
    key: 'insight',
    kicker: { en: 'AI INSIGHT', zh: 'AI 洞察' },
    title: { en: 'AI drafts insight cards', zh: 'AI 起草洞察卡片' },
    sub: { en: 'Anomaly scan · summary · evidence · confidence · scope', zh: '异常扫描 · 摘要 · 证据 · 置信 · 边界' },
  },
  {
    key: 'review',
    kicker: { en: 'HUMAN REVIEW', zh: '人工校验' },
    title: { en: 'You review & accept', zh: '人工校验与采纳' },
    sub: { en: 'Correlation is not causation — every claim is checked', zh: '相关不等于因果 · 每条结论先核验再用' },
  },
  {
    key: 'report',
    kicker: { en: 'TRACEABLE REPORT', zh: '可溯源报告' },
    title: { en: 'A report with receipts', zh: '可溯源报告' },
    sub: { en: 'Every finding bound to its evidence · Markdown export', zh: '每条结论绑定原始证据 · 支持 Markdown 导出' },
  },
];

function SavarraHomeView({ lang, onStartSample, onStartPrefilled, onStartUpload }: SavarraHomeProps & { lang: Lang }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { setLang } = useLanguage();
  const copy = COPY[lang];
  const tr = (en: string, zh: string) => (lang === 'en' ? en : zh);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    void import('./engine')
      .then(({ mountSavarraHome }) => {
        if (cancelled) return;
        dispose = mountSavarraHome(root);
      })
      .catch((error) => {
        console.error('Corollary home scene failed to start', error);
      });
    return () => {
      cancelled = true;
      dispose?.();
      dispose = undefined;
    };
  }, [lang]);

  return (
    <div className="sv-home" ref={rootRef} data-lang={lang}>
      {/* ================= SECTION 1 : HERO ================= */}
      <div className="hero-scroll-area" id="top">
        <div className="hero-w">
          <canvas className="hero-video" id="heroVideo" aria-hidden="true" />
          <img className="hero-plate" id="heroPlate" alt="" crossOrigin="anonymous" />
          <div className="hero-vig" aria-hidden="true" />
          <div className="hero-s">
            <nav className="nav" aria-label={tr('Primary', '主导航')}>
              <div className="nav-l">
                <a className="burger" href="#prologue" aria-label={tr('Menu', '菜单')}>
                  <span className="burger-i" aria-hidden="true" />
                  <span className="menu">{tr('MENU', '菜单')}</span>
                </a>
                <a className="about" href="#/case-study">
                  {tr('CASE STUDY', '产品案例')}
                </a>
              </div>
              <a className="nav-logo" href="#top" aria-label="Corollary">
                COROLLARY
              </a>
              <div className="nav-r">
                <div className="lang-sw" role="group" aria-label="Language / 语言">
                  <button
                    type="button"
                    className={lang === 'zh' ? 'on' : ''}
                    aria-pressed={lang === 'zh'}
                    onClick={() => setLang('zh')}
                  >
                    中
                  </button>
                  <i aria-hidden="true" />
                  <button
                    type="button"
                    className={lang === 'en' ? 'on' : ''}
                    aria-pressed={lang === 'en'}
                    onClick={() => setLang('en')}
                  >
                    EN
                  </button>
                </div>
                <div className="nav-extra">
                  <a className="ghost-pill" href="#/workbench">
                    {tr('WORKBENCH', '工作台')}
                  </a>
                  <a className="ghost-pill" href="#/guide">
                    {tr('HOW TO USE', '使用指南')}
                  </a>
                  <button type="button" className="ghost-pill" onClick={onStartPrefilled}>
                    {tr('SAMPLE REPORT', '示例成稿')}
                  </button>
                </div>
                <button type="button" className="pill" onClick={onStartSample}>
                  <span className="pill-long">{tr('START WITH SAMPLE DATA', '用示例数据开始分析')}</span>
                  <span className="pill-short">{tr('START', '开始分析')}</span>
                </button>
              </div>
            </nav>

            <div className="hero-label" id="heroLabel">
              {copy.label}
            </div>

            <div className="wordmark-w">
              <canvas id="wordmark" aria-label="COROLLARY" />
            </div>

            <button type="button" className="badge" id="badge" onClick={onStartSample}>
              {lang === 'en' ? (
                <>
                  START
                  <br />
                  ANALYSIS
                </>
              ) : (
                '开始分析'
              )}
            </button>

            <div className="info-row" id="infoRow">
              <div className="info-col">
                <div className="info-t">{tr('UPLOAD & AUTO-SCAN', '上传数据，自动扫描')}</div>
                <div className="info-s">{tr('MULTI-FORMAT · FIELD CHECKS', '多格式接入 · 字段校验')}</div>
              </div>
              <div className="info-col">
                <div className="info-t">{tr('AI DRAFTS INSIGHT CARDS', 'AI 起草洞察卡片')}</div>
                <div className="info-s">{tr('EVIDENCE · CONFIDENCE · SCOPE', '证据 · 置信 · 边界')}</div>
              </div>
              <div className="info-col">
                <div className="info-t">{tr('YOU REVIEW, THEN REPORT', '人工校验，再入报告')}</div>
                <div className="info-s">{tr('ACCEPT · FIX · TRACE', '可采纳 · 可修正 · 可溯源')}</div>
              </div>
            </div>
          </div>
        </div>

        {/* transition fx layer: stays pinned with the hero, never scales with it */}
        <div className="hero-fx">
          <div className="hero-wipe" aria-hidden="true" />
          <div className="hero-stages" id="heroStages">
            {STAGES.map((stage, i) => (
              <div className={`hero-stage${i === 0 ? ' on' : ''}`} data-stage={i} key={stage.key}>
                <p className="stage-eyebrow">
                  <b>{String(i + 1).padStart(2, '0')}</b> / {String(STAGES.length).padStart(2, '0')} {lang === 'en' ? stage.kicker.en : stage.kicker.zh}
                </p>
                <p className="stage-title">{lang === 'en' ? stage.title.en : stage.title.zh}</p>
                <p className="stage-sub">{lang === 'en' ? stage.sub.en : stage.sub.zh}</p>
              </div>
            ))}
            <div className="stage-bars" aria-hidden="true">
              {STAGES.map((stage) => (
                <i key={stage.key}>
                  <em />
                </i>
              ))}
            </div>
          </div>
        </div>

        <div className="intro-bg" id="introBg">
          <canvas id="introBgCanvas" aria-hidden="true" />
        </div>
        <div className="intro-over" id="introOver">
          <canvas id="introOverCanvas" aria-hidden="true" />
        </div>
      </div>

      {/* ================= SECTION 2 : PROLOGUE ================= */}
      <section className="prologue" id="prologue">
        <canvas className="slat" id="prologueCanvas" aria-hidden="true" />
        <p className="quote" id="quote">
          {copy.quote}
        </p>
        <div className="prologue-label" id="prologueLabel">
          <span className="dots">•••</span> {tr('PROLOGUE', '开篇')} <span className="dots">•••</span>
        </div>
      </section>

      <div className="band-strip" id="bandStrip">
        <canvas id="bandCanvas" aria-hidden="true" />
      </div>

      {/* ================= SECTION 3 : FINDING PREVIEW ================= */}
      <section className="sv-finding" id="example">
        <canvas className="slat" id="findingCanvas" aria-hidden="true" />
        <p className="sv-scene-label">
          <span className="dots">•••</span> {copy.sceneLabel} <span className="dots">•••</span>
        </p>
        <div className="sv-finding-inner">
          <ExampleFindingPreview onStartSample={onStartSample} />
        </div>
      </section>

      {/* ================= SECTION 4 : WHY / SIX-SCREEN TOUR ================= */}
      <section className="why" id="why">
        <div className="why-sticky">
          <canvas className="slat" id="whyCanvas" aria-hidden="true" />
          <div className="why-frame">
            <div className="why-label" id="whyLabel">
              <span className="dots">•••</span> {tr('WORKED EXAMPLE', '示例走查')} <span className="dots">•••</span>
            </div>
            <div className="why-title" id="whyTitle">
              <h2>
                <span>{copy.whyTitle[0]}</span>
                <span>{copy.whyTitle[1]}</span>
              </h2>
            </div>

            <div className="sv-tour-stage">
              {descentChapters.map((chapter, index) => (
                <article className="sv-tour-card" data-chapter={index} key={chapter.id}>
                  <p className="tour-eyebrow">{chapter.eyebrow[lang]}</p>
                  <h3 className="tour-title">{chapter.title[lang]}</h3>
                  <p className="tour-subtitle">{chapter.subtitle[lang]}</p>
                  <p className="tour-body">{chapter.body[lang]}</p>
                  <figure className="tour-figure">
                    <DescentExample id={chapter.id} />
                    <figcaption className="dd-figure-caption">{chapter.caption[lang]}</figcaption>
                  </figure>
                  <p className="tour-use">
                    <span>{tr('WHY IT MATTERS', '这一步的用处')}</span>
                    {chapter.use[lang]}
                  </p>
                  {chapter.id === 'cover' && (
                    <div className="tour-actions">
                      <a className="tour-link tour-link--ghost" href="#/configure">
                        {tr('Skip the example · set up the analysis', '不想看示例？直接去配置分析')}
                      </a>
                    </div>
                  )}
                  {chapter.id === 'receipt' && (
                    <div className="tour-actions">
                      <a className="tour-link" href="#/configure">
                        {tr('Set up the analysis', '配置这次分析')}
                      </a>
                      <span className="tour-actions-note">
                        {tr(
                          'Four choices next: compare time, questions, evidence, report format. Each step has a plain-language note.',
                          '下一步 4 个选择：对比时间 → 分析问题 → 证据 → 报告样式，每一步都有大白话说明。',
                        )}
                      </span>
                    </div>
                  )}
                </article>
              ))}
            </div>

            <nav className="sv-tour-rail" aria-label={tr('Worked example chapters', '示例走查章节')}>
              {descentChapters.map((chapter, index) => (
                <button
                  type="button"
                  key={chapter.id}
                  data-chapter={index}
                  className={index === 0 ? 'on' : ''}
                  aria-label={`${tr('Chapter', '章节')} ${index} — ${chapter.rail[lang]}`}
                >
                  <b>{String(index).padStart(2, '0')}</b>
                  {chapter.rail[lang]}
                </button>
              ))}
            </nav>
            <p className="sv-tour-count" aria-hidden="true">
              <span id="tourCount">01</span>
              <small>/ {String(descentChapters.length).padStart(2, '0')}</small>
            </p>
          </div>
        </div>
      </section>

      {/* ================= SECTION 5 : CTA / FOOTER ================= */}
      <section className="sv-cta" id="start">
        <div className="sv-cta-inner">
          <p className="sv-cta-label">{tr('READY WHEN YOU ARE', '准备好了就开始')}</p>
          <h2 className="sv-cta-title">{tr('Every conclusion should have a receipt.', '每个结论，都该有据可查。')}</h2>
          <p className="sv-cta-lede">
            {tr(
              'Upload your data, let AI scan it and draft insight cards bound to the raw rows, then review, accept or fix each finding before it enters a traceable report you can export as Markdown.',
              '上传数据，由 AI 扫描并起草绑定原始数据的洞察卡片；每一条结论先经你审核、采纳或修正，再写进可溯源的报告，并支持导出 Markdown。',
            )}
          </p>
          <div className="sv-cta-actions">
            <button type="button" className="sv-cta-btn" onClick={onStartSample}>
              {tr('Start with sample data', '用示例数据开始分析')}
            </button>
            <button type="button" className="sv-cta-btn sv-cta-btn--ghost" onClick={onStartUpload}>
              {tr('Upload your CSV', '上传自己的 CSV')}
            </button>
          </div>
          <div className="sv-cta-links">
            <button type="button" onClick={onStartPrefilled}>
              {tr('View a finished sample report', '查看示例成稿')}
            </button>
            <a href="#/guide">{tr('How to use', '怎么用')}</a>
            <a href="#/case-study">{tr('Product design case', '产品设计案例')}</a>
          </div>
          <div className="sv-foot">
            <span>{copy.footLeft}</span>
            <span>{tr('Prototype 01 · 2026', '原型 01 · 2026')}</span>
          </div>
        </div>
      </section>

      <button type="button" className="sound" id="sound" aria-label={tr('Toggle sound', '开关声音')} aria-pressed="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </button>
    </div>
  );
}

export default function SavarraHome(props: SavarraHomeProps) {
  const { lang } = useLanguage();
  return <SavarraHomeView key={lang} lang={lang} {...props} />;
}
