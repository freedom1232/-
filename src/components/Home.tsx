import { useMemo } from 'react';
import { ArrowRight, FileText, Play, UploadSimple } from '@phosphor-icons/react';
import Brand from './Brand';
import LanguageToggle from './LanguageToggle';
import ParticleBall from './ParticleBall';
import BlurText from './bits/BlurText';
import CountUp from './bits/CountUp';
import GlassSurface from './bits/GlassSurface';
import Magnet from './bits/Magnet';
import ScrollReveal from './bits/ScrollReveal';
import SpotlightCard from './bits/SpotlightCard';
import { prefersReducedMotion } from './bits/env';
import { t, tx, useLanguage } from '../lib/i18n';
import { dataset, insights } from '../lib/sample';
import '../styles/home.css';

type HomeProps = {
  onStartSample: () => void;
  onStartPrefilled: () => void;
  onStartUpload: () => void;
};

const flow = [
  { href: '#/configure', label: { en: 'Set up the analysis', zh: '配置分析' } },
  { href: '#/workbench', label: { en: 'Read and decide', zh: '核对并决定' } },
  { href: '#/report', label: { en: 'Assemble the report', zh: '成稿报告' } },
  { href: '#/guide', label: { en: 'How to use it', zh: '使用指南' } },
  { href: '#/case-study', label: { en: 'See one worked example', zh: '一个完整案例' } },
];

// The reading block shows the trend finding's key number — the same figure the
// workbench surfaces as its first insight. No invented metric, no decoration.
function ReadingBlock({ lang }: { lang: 'en' | 'zh' }) {
  const trend = insights.find((insight) => insight.id === 'trend');
  const title = trend ? tx(trend.title, lang) : '';
  const reduced = useMemo(() => prefersReducedMotion(), []);
  const inner = (
    <>
      <div className="reading-label">
        <span className="micro">
          {t(lang, 'Read-through · 4-week review', '阅读率 · 四周复盘')}
        </span>
        <span className="reading-old">36.1%</span>
      </div>
      <p className="reading-value">
        <CountUp to={32.7} decimals={1} suffix="%" duration={1.1} easing="easeOut" trigger="load" />
        <span className="reading-unit"> {t(lang, 'read-through', '阅读率')}</span>
      </p>
      <p className="reading-evidence">
        {t(lang, 'reads 2.19M → 2.23M · impressions 6.08M → 6.80M', '阅读 219 万 → 223 万 · 曝光 608 万 → 680 万')}
      </p>
      <div className="reading-meta">
        <span className="reading-source">
          {t(lang, 'SRC content-growth-weekly.csv', 'SRC content-growth-weekly.csv')}
        </span>
        <span className="reading-stamp">W12 · 2026-12-07</span>
        <span className="reading-owner">
          {t(lang, 'You check this in the workbench', '由你在工作台核对')}
        </span>
      </div>
    </>
  );

  if (reduced) {
    return (
      <article className="reading glass" aria-label={title}>
        {inner}
      </article>
    );
  }

  return (
    <GlassSurface
      as="article"
      className="reading reading-surface"
      ariaLabel={title}
      blur={10}
      borderWidth={0.06}
      brightness={50}
      opacity={0.92}
      distortionScale={-140}
      redOffset={0}
      greenOffset={8}
      blueOffset={16}
    >
      {inner}
    </GlassSurface>
  );
}

export default function Home({ onStartSample, onStartPrefilled, onStartUpload }: HomeProps) {
  const { lang } = useLanguage();
  const claim = t(lang, 'An evidence-first weekly review for content teams', '给内容运营做周报的分析工具');
  const support = t(
    lang,
    'Ask which weeks changed, then where the change came from, and write only the findings you checked into the report.',
    '先问哪几周在变，再问变化来自哪里，最后只把核对过的发现写进报告。',
  );

  return (
    <div className="home" data-dataset-source={dataset.sampleLabel.en}>
      <ParticleBall className="home-particle" />
      <header className="home-top glass-nav">
        <div className="home-top-left">
          <Brand lang={lang} />
        </div>
        <div className="home-top-right">
          <a className="home-top-link" href="#/guide">
            {t(lang, 'How to use', '使用指南')}
          </a>
          <a className="home-top-link" href="#/case-study">
            {t(lang, 'Product case', '产品案例')}
          </a>
          <LanguageToggle />
        </div>
      </header>

      <main className="home-main parallax-scene" id="main-content" tabIndex={-1}>
        <section className="home-brief parallax-layer" data-speed="0.2">
          <BlurText
            as="h1"
            className="home-claim"
            text={claim}
            animateBy={lang === 'zh' ? 'characters' : 'words'}
            effect="blur"
            blur={10}
            distance={16}
            delay={lang === 'zh' ? 45 : 70}
            stepDuration={0.55}
            trigger="view"
          />
          <ScrollReveal
            as="p"
            className="home-claim-support"
            text={support}
            splitBy="words"
            effect="rise"
            baseOpacity={0.25}
            stagger={0.03}
            duration={0.7}
            enableBlur={false}
            start="top 88%"
          />
        </section>

        <section className="home-entries glass reveal parallax-layer" data-speed="0.4" aria-label={t(lang, 'Choose how to start', '选择入口')}>
          <Magnet className="entry-magnet" magnetStrength={0.25} maxOffset={8} padding={24} scale={1}>
            <SpotlightCard
              className="entry-shell"
              spotlightColor="var(--color-neutral-3)"
              intensity={0.1}
              borderGlow={0.24}
              softness={0.8}
            >
              <button type="button" className="entry entry--primary" onClick={onStartSample}>
                <span className="entry-label">
                  <Play size={20} weight="fill" aria-hidden="true" />
                  {t(lang, 'Start with the sample', '用样例数据开始')}
                </span>
                <span className="entry-hint">
                  {t(lang, 'No file needed — set up the analysis first.', '无需上传文件，先配置分析。')}
                </span>
              </button>
            </SpotlightCard>
          </Magnet>
          <SpotlightCard
            className="entry-shell"
            spotlightColor="var(--color-accent-base)"
            intensity={0.12}
            borderGlow={0.3}
            softness={0.8}
          >
            <button type="button" className="entry" onClick={onStartPrefilled}>
              <span className="entry-label">
                <FileText size={20} aria-hidden="true" />
                {t(lang, 'Read the prefilled report', '查看预填样例报告')}
              </span>
              <span className="entry-hint">
                {t(
                  lang,
                  'Open a finished draft where every finding carries its evidence.',
                  '直接打开一份成稿，每条发现都带着证据。',
                )}
              </span>
            </button>
          </SpotlightCard>
          <SpotlightCard
            className="entry-shell"
            spotlightColor="var(--color-accent-base)"
            intensity={0.12}
            borderGlow={0.3}
            softness={0.8}
          >
            <button type="button" className="entry" onClick={onStartUpload}>
              <span className="entry-label">
                <UploadSimple size={20} aria-hidden="true" />
                {t(lang, 'Upload your own data', '上传自己的数据')}
              </span>
              <span className="entry-hint">
                {t(lang, 'CSV is parsed in this browser, never uploaded.', 'CSV 在本浏览器解析，不会上传。')}
              </span>
            </button>
          </SpotlightCard>
        </section>
      </main>

      <section className="home-reading reveal" aria-label={t(lang, 'Sample reading', '样例读数')}>
        <ReadingBlock lang={lang} />
      </section>

      <footer className="home-flow">
        <span className="micro flow-label">
          {t(lang, 'How a review moves', '一次复盘的流程')}
        </span>
        <nav className="flow-list glass" aria-label={t(lang, 'Analysis flow', '分析流程')}>
          {flow.map((item, index) => (
            <a className="flow-item" href={item.href} key={item.href}>
              <span className="flow-index">{(index + 1).toString().padStart(2, '0')}</span>
              <span>{tx(item.label, lang)}</span>
              <ArrowRight size={16} weight="light" aria-hidden="true" />
            </a>
          ))}
        </nav>
      </footer>
    </div>
  );
}
