import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { ArrowLeft, ArrowRight, FileText, Play, UploadSimple } from '@phosphor-icons/react';
import Brand from './Brand';
import LanguageToggle from './LanguageToggle';
import ReadingChart, { type ReadingChartKind } from './ReadingChart';
import BlurText from './bits/BlurText';
import CountUp from './bits/CountUp';
import GlassSurface from './bits/GlassSurface';
import Magnet from './bits/Magnet';
import ScrollReveal from './bits/ScrollReveal';
import SpotlightCard from './bits/SpotlightCard';
import { prefersCoarsePointer, prefersReducedMotion } from './bits/env';
import { t, tx, useLanguage } from '../lib/i18n';
import { dataset, insights, raw } from '../lib/sample';
import '../styles/home.css';

type HomeProps = {
  onStartSample: () => void;
  onStartPrefilled: () => void;
  onStartUpload: () => void;
};

const flow = [
  { href: '#/workbench', label: { en: 'Findings', zh: '发现' } },
  { href: '#/report', label: { en: 'Decision brief', zh: '决策简报' } },
  { href: '#/prd', label: { en: 'AI feature PRD', zh: 'AI 功能 PRD' } },
  { href: '#/eval', label: { en: 'AI quality', zh: 'AI 质量' } },
  { href: '#/guide', label: { en: 'How to use it', zh: '使用指南' } },
  { href: '#/case-study', label: { en: 'See one worked example', zh: '一个完整案例' } },
];

const workflowSteps = [
  {
    href: '#/workbench',
    label: { en: 'Findings', zh: '发现' },
    detail: {
      en: 'Read what moved, keep only the findings you can trace, and put the ones you trust into the evidence bag.',
      zh: '先读懂什么在变，只留下能追溯的发现，把愿意采用的放进证据袋。',
    },
  },
  {
    href: '#/report',
    label: { en: 'Decision brief', zh: '决策简报' },
    detail: {
      en: 'Turn the same evidence into one page of judgement, actions and limits you can defend in a meeting.',
      zh: '把同一组证据压缩成一页判断、周会动作与不能证明的边界。',
    },
  },
  {
    href: '#/prd',
    label: { en: 'AI feature PRD', zh: 'AI 功能 PRD' },
    detail: {
      en: 'Specify the AI feature that follows: its user, boundary, contract, acceptance tests, risks and rollout.',
      zh: '把值得投入的问题写成 AI 功能需求：能力边界、输出契约、验收标准、风险与上线回滚。',
    },
  },
  {
    href: '#/eval',
    label: { en: 'AI quality', zh: 'AI 质量' },
    detail: {
      en: 'Compare rule and model runs on fixed tasks, review user feedback and red-team the guardrails. Then go again.',
      zh: '用固定任务比较规则与模型，复核用户差评并跑红队检查；发现的问题回到下一轮发现。',
    },
  },
];

type LeavingKind = 'sample' | 'prefilled' | 'upload';
const TRANSITION_HOLD_MS = 1000;

type ReadingSlide = {
  kind: ReadingChartKind;
  title: string;
  typeLabel: string;
  peekLabel: string;
  value: number;
  from: number;
  decimals: number;
  prefix: string;
  suffix: string;
  unit: string;
  compareLabel: string;
  compareValue: string;
  strike?: boolean;
  delta?: string;
  detail: string;
  formula: string;
};

function signed(value: number, decimals = 1): string {
  return `${value < 0 ? '−' : '+'}${Math.abs(value).toFixed(decimals)}`;
}

function grouped(value: number): string {
  return Math.round(value).toLocaleString('en-US');
}

// The five cards are the five sample findings, not decorative slides. Values
// are read from the bundled analysis so the homepage cannot drift from the
// workbench; the two search-share constants are quoted from insight 04.
function buildReadingSlides(lang: 'en' | 'zh'): ReadingSlide[] {
  const typeLabel = (id: string): string => {
    const insight = insights.find((item) => item.id === id);
    return insight ? tx(insight.typeLabel, lang) : id;
  };
  const title = (id: string): string => {
    const insight = insights.find((item) => item.id === id);
    return insight ? tx(insight.title, lang) : '';
  };
  const video = raw.by_content.find((row) => row.label === '视频') ?? raw.by_content[0];
  const search = raw.by_channel.find((row) => row.label === '搜索') ?? raw.by_channel[0];
  const searchGrowth = (search.change / search.previous) * 100;
  const spendGrowth = raw.delta.spend * 100;
  const leadChange = raw.delta.leads * 100;
  const searchExposureShare = 22.4;
  const searchLeadShare = 31.2;

  return [
    {
      kind: 'trend',
      title: title('trend'),
      typeLabel: typeLabel('trend'),
      peekLabel: t(lang, 'Trend', '趋势'),
      value: Number((raw.periods.recent.read_rate * 100).toFixed(1)),
      from: Number((raw.periods.previous.read_rate * 100).toFixed(1)),
      decimals: 1,
      prefix: '',
      suffix: '%',
      unit: t(lang, 'read-through', '阅读率'),
      compareLabel: t(lang, 'prior', '前值'),
      compareValue: `${(raw.periods.previous.read_rate * 100).toFixed(1)}%`,
      strike: true,
      delta: `${signed(raw.delta.read_rate_pp)} ${t(lang, 'pp', '个百分点')}`,
      detail: t(
        lang,
        'reads 2.19M → 2.23M · impressions 6.08M → 6.80M',
        '阅读 219 万 → 223 万 · 曝光 608 万 → 680 万',
      ),
      formula: t(lang, 'reads ÷ impressions · last 4 weeks', '阅读量 ÷ 曝光量 · 最近 4 周'),
    },
    {
      kind: 'driver',
      title: title('driver'),
      typeLabel: typeLabel('driver'),
      peekLabel: t(lang, 'Drivers', '拆解变化'),
      value: Math.round(video.share_of_change * 100),
      from: 0,
      decimals: 0,
      prefix: '',
      suffix: '%',
      unit: t(lang, 'of net lead decline', '净降幅占比'),
      compareLabel: t(lang, 'video leads', '视频咨询'),
      compareValue: `${grouped(video.previous)} → ${grouped(video.recent)}`,
      delta: `${signed(video.change, 0)} ${t(lang, 'leads', '条')}`,
      detail: t(
        lang,
        'Contribution is arithmetic, not causation.',
        '贡献度只描述算术结构，不等于因果。',
      ),
      formula: t(
        lang,
        'video lead change ÷ total net lead decline',
        '视频咨询变化 ÷ 全部咨询净降幅',
      ),
    },
    {
      kind: 'anomaly',
      title: title('anomaly'),
      typeLabel: typeLabel('anomaly'),
      peekLabel: t(lang, 'Outlier', '异常'),
      value: Number((raw.anomaly.rate * 100).toFixed(1)),
      from: Number((raw.anomaly.median * 100).toFixed(1)),
      decimals: 1,
      prefix: '',
      suffix: '%',
      unit: t(lang, 'that week', '当周阅读率'),
      compareLabel: t(lang, '12-week median', '12 周中位数'),
      compareValue: `${(raw.anomaly.median * 100).toFixed(1)}%`,
      delta: `${signed(raw.anomaly.gap_pp)} ${t(lang, 'pp', '个百分点')}`,
      detail: t(
        lang,
        'Video × Recommendation · week of 23 Nov',
        '视频 × 推荐 · 11 月 23 日当周',
      ),
      formula: t(
        lang,
        'that week’s reads ÷ impressions',
        '当周阅读量 ÷ 当周曝光量',
      ),
    },
    {
      kind: 'structure',
      title: title('structure'),
      typeLabel: typeLabel('structure'),
      peekLabel: t(lang, 'Shape', '结构'),
      value: searchLeadShare,
      from: searchExposureShare,
      decimals: 1,
      prefix: '',
      suffix: '%',
      unit: t(lang, 'of leads', '搜索咨询占比'),
      compareLabel: t(lang, 'of impressions', '曝光占比'),
      compareValue: `${searchExposureShare.toFixed(1)}%`,
      detail: `${t(lang, 'search leads', '搜索咨询')} ${grouped(search.previous)} → ${grouped(search.recent)} (${signed(searchGrowth)}%)`,
      formula: t(lang, 'search leads ÷ all leads', '搜索咨询 ÷ 全部咨询'),
    },
    {
      kind: 'efficiency',
      title: title('efficiency'),
      typeLabel: typeLabel('efficiency'),
      peekLabel: t(lang, 'Cost', '效率'),
      value: Number(raw.periods.recent.cost_per_lead.toFixed(2)),
      from: Number(raw.periods.previous.cost_per_lead.toFixed(2)),
      decimals: 2,
      prefix: '¥',
      suffix: '',
      unit: t(lang, 'cost per lead', '单次咨询成本'),
      compareLabel: t(lang, 'prior', '前值'),
      compareValue: `¥${raw.periods.previous.cost_per_lead.toFixed(2)}`,
      strike: true,
      delta: `+${(raw.delta.cost_per_lead * 100).toFixed(1)}%`,
      detail: `${t(lang, 'spend', '花费')} ${signed(spendGrowth)}% · ${t(lang, 'leads', '咨询')} ${signed(leadChange)}%`,
      formula: t(lang, 'spend ÷ leads', '投放花费 ÷ 引流咨询'),
    },
  ];
}

// One ink report cover, five pages: each page is a real finding with the same
// large readout grammar and a small data figure. Manual prev / next, keyboard
// arrows and touch swipe all lead to the same state; nothing autoplays.
function ReadingBlock({ lang }: { lang: 'en' | 'zh' }) {
  const slides = useMemo(() => buildReadingSlides(lang), [lang]);
  const reduced = useMemo(() => prefersReducedMotion(), []);
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const coverRef = useRef<HTMLDivElement>(null);
  const swipeStart = useRef<{ x: number; y: number; id: number } | null>(null);
  const restoreFocus = useRef(false);

  useEffect(() => {
    if (!restoreFocus.current) return;
    restoreFocus.current = false;
    coverRef.current?.querySelector<HTMLElement>('.reading-value-wrap')?.focus({ preventScroll: true });
  }, [activeIndex]);

  const slide = slides[activeIndex];
  const spokenValue = `${slide.prefix}${slide.value.toFixed(slide.decimals)}${slide.suffix}`;
  const sourceNote = t(lang, '12 weeks · 768 rows · synthetic sample', '12 周 · 768 行 · 合成样本');
  const typeContext = `${slide.typeLabel} · ${t(lang, '4-week review', '四周复盘')}`;
  const readingAria =
    lang === 'zh'
      ? `${slide.unit} ${spokenValue}。${slide.formula}`
      : `${slide.unit} ${spokenValue}. ${slide.formula}`;
  const previousIndex = (activeIndex - 1 + slides.length) % slides.length;
  const nextIndex = (activeIndex + 1) % slides.length;
  const nextNextIndex = (activeIndex + 2) % slides.length;
  const previousSlide = slides[previousIndex];
  const nextSlide = slides[nextIndex];

  const restoreReadoutFocus = () => {
    const active = document.activeElement;
    return active instanceof HTMLElement && Boolean(active.closest('.reading-value-wrap'));
  };

  const focusIsOnPeekPage = () => {
    const active = document.activeElement;
    return active instanceof HTMLElement && Boolean(active.closest('.reading-paper'));
  };

  const goTo = (index: number, nextDirection?: 'next' | 'prev') => {
    if (index === activeIndex) return;
    restoreFocus.current = restoreReadoutFocus() || focusIsOnPeekPage();
    setDirection(nextDirection ?? (index > activeIndex ? 'next' : 'prev'));
    setActiveIndex(index);
  };

  const navigate = (delta: -1 | 1) => {
    goTo((activeIndex + delta + slides.length) % slides.length, delta > 0 ? 'next' : 'prev');
  };

  const jumpTo = (index: number) => goTo(index);

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      navigate(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      navigate(1);
    }
  };

  // Paper layers and the lens are pointer-only enhancements. They never write
  // React state; CSS variables keep the pointer loop entirely off the render path.
  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch' || prefersReducedMotion() || prefersCoarsePointer()) return;
    const cover = coverRef.current;
    if (!cover) return;
    const rect = cover.getBoundingClientRect();
    cover.style.setProperty('--reading-shift-x', (((event.clientX - rect.left) / rect.width - 0.5) * 2).toFixed(3));
    cover.style.setProperty('--reading-shift-y', (((event.clientY - rect.top) / rect.height - 0.5) * 2).toFixed(3));
    const value = cover.querySelector<HTMLElement>('.reading-value-wrap');
    if (value) {
      const valueRect = value.getBoundingClientRect();
      cover.style.setProperty('--reading-lens-x', `${(event.clientX - valueRect.left).toFixed(1)}px`);
      cover.style.setProperty('--reading-lens-y', `${(event.clientY - valueRect.top).toFixed(1)}px`);
    }
  };

  const resetPointer = () => {
    const cover = coverRef.current;
    if (cover) {
      cover.style.setProperty('--reading-shift-x', '0');
      cover.style.setProperty('--reading-shift-y', '0');
      cover.style.removeProperty('--reading-lens-x');
      cover.style.removeProperty('--reading-lens-y');
    }
    swipeStart.current = null;
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'touch') return;
    swipeStart.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.25) navigate(dx < 0 ? 1 : -1);
  };

  const inner = (
    <>
      <header className="reading-head">
        <span className="reading-label">{typeContext}</span>
        <span className="reading-seal">{t(lang, 'CHECKABLE', '可复算')}</span>
      </header>

      <div className="reading-slide" key={slide.kind} data-direction={direction}>
        <div className="reading-readout">
          <div className="reading-value-wrap" role="group" tabIndex={0} aria-label={readingAria}>
            <p className="reading-value">
              <CountUp
                from={slide.from}
                to={slide.value}
                decimals={slide.decimals}
                prefix={slide.prefix}
                suffix={slide.suffix}
                duration={0.82}
                delay={activeIndex === 0 ? 540 : 70}
                easing="expo"
                trigger="load"
              />
              <span className="reading-unit"> {slide.unit}</span>
            </p>
            <span className="reading-lens" aria-hidden="true" />
            <span className="reading-tip" role="note">
              {slide.formula}
            </span>
          </div>

          <div className="reading-prior">
            <span className="reading-old-label">{slide.compareLabel}</span>
            <span className={`reading-old${slide.strike ? ' reading-old--struck' : ''}`}>{slide.compareValue}</span>
            {slide.delta ? <span className="reading-delta">{slide.delta}</span> : null}
          </div>

          <p className="reading-evidence">{slide.detail}</p>
        </div>

        <figure className={`reading-figure reading-figure--${slide.kind}`} aria-hidden="true">
          <ReadingChart kind={slide.kind} lang={lang} />
        </figure>
      </div>

      {/* A quiet evidence rail: the reading and figure settle onto the same
          line before the source row. It no longer crosses the data figure. */}
      <div className="reading-rail">
        <svg
          className="reading-thread"
          viewBox="0 0 560 18"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <path className="reading-thread__ghost" d="M 2 9 H 558" />
          <path className="reading-thread__ink" pathLength={1} d="M 2 9 H 558" />
          <circle className="reading-thread__node" cx="2" cy="9" r="2.7" />
          <circle className="reading-thread__node reading-thread__node--end" cx="558" cy="9" r="2.7" />
        </svg>
        <span className="reading-rail-runner" aria-hidden="true" />
      </div>

      <div className="reading-meta">
        <span className="reading-source" title={sourceNote}>
          {t(lang, 'SRC content-growth-weekly.csv', 'SRC content-growth-weekly.csv')}
        </span>
        <span className="reading-stamp">W12 · 2026-12-07</span>
        <span className="reading-owner">
          {t(lang, 'You check this in the workbench', '由你在工作台核对')}
        </span>
      </div>

      <div className="reading-controls">
        <div
          className="reading-pages"
          role="group"
          aria-label={t(lang, 'Choose a finding figure', '选择发现图')}
        >
          {slides.map((item, index) => {
            const current = index === activeIndex;
            return (
              <button
                key={item.kind}
                type="button"
                className={`reading-page${current ? ' is-active' : ''}`}
                aria-label={t(lang, `Show ${index + 1}: ${item.typeLabel}`, `显示第 ${index + 1} 张：${item.typeLabel}`)}
                aria-current={current ? 'true' : undefined}
                onClick={() => jumpTo(index)}
              >
                {String(index + 1).padStart(2, '0')}
              </button>
            );
          })}
        </div>
        <div className="reading-arrows">
          <button
            type="button"
            className="reading-arrow"
            aria-label={t(
              lang,
              `Previous page ${previousIndex + 1}: ${previousSlide.typeLabel}`,
              `上一张，第 ${previousIndex + 1} 页：${previousSlide.typeLabel}`,
            )}
            onClick={() => navigate(-1)}
          >
            <ArrowLeft size={18} weight="regular" aria-hidden="true" />
            <span className="reading-arrow-tip" aria-hidden="true">
              {t(
                lang,
                `Previous · ${String(previousIndex + 1).padStart(2, '0')} ${previousSlide.typeLabel}`,
                `上一张 · ${String(previousIndex + 1).padStart(2, '0')} ${previousSlide.typeLabel}`,
              )}
            </span>
          </button>
          <button
            type="button"
            className="reading-arrow reading-arrow--next"
            aria-label={t(
              lang,
              `Next page ${nextIndex + 1}: ${nextSlide.typeLabel}`,
              `下一张，第 ${nextIndex + 1} 页：${nextSlide.typeLabel}`,
            )}
            onClick={() => navigate(1)}
          >
            <ArrowRight size={18} weight="regular" aria-hidden="true" />
            <span className="reading-arrow-tip" aria-hidden="true">
              {t(
                lang,
                `Next · ${String(nextIndex + 1).padStart(2, '0')} ${nextSlide.typeLabel}`,
                `下一张 · ${String(nextIndex + 1).padStart(2, '0')} ${nextSlide.typeLabel}`,
              )}
            </span>
          </button>
        </div>
      </div>

      <button type="button" className="reading-mobile-next" onClick={() => navigate(1)}>
        <span>{t(lang, 'Next', '下一张')}</span>
        <span className="reading-mobile-next__index">{String(nextIndex + 1).padStart(2, '0')}</span>
        <span>{nextSlide.peekLabel}</span>
        <ArrowRight size={16} weight="regular" aria-hidden="true" />
      </button>

      <p className="sr-only" aria-live="polite">
        {t(
          lang,
          `Slide ${activeIndex + 1} of ${slides.length}: ${slide.typeLabel}, ${slide.unit} ${spokenValue}`,
          `第 ${activeIndex + 1} 张，共 ${slides.length} 张：${slide.typeLabel}，${slide.unit} ${spokenValue}`,
        )}
      </p>
    </>
  );

  return (
    <div
      className="reading-cover"
      ref={coverRef}
      role="region"
      aria-roledescription={t(lang, 'carousel', '轮播图')}
      aria-label={t(lang, 'Sample evidence figures', '样例证据图册')}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPointer}
      onPointerCancel={resetPointer}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onKeyDown={handleKeyDown}
    >
      {reduced ? (
        <article className="reading glass" aria-label={slide.title}>
          {inner}
        </article>
      ) : (
        <GlassSurface
          as="article"
          className="reading reading-surface"
          ariaLabel={slide.title}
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
      )}
      {[
        { key: 'next', index: nextIndex, className: 'reading-paper--next' },
        { key: 'later', index: nextNextIndex, className: 'reading-paper--later' },
      ].map((peek) => (
        <button
          key={`${peek.key}-${activeIndex}`}
          type="button"
          className={`reading-paper ${peek.className}`}
          aria-label={t(
            lang,
            `Open page ${peek.index + 1}: ${slides[peek.index].typeLabel}`,
            `打开第 ${peek.index + 1} 页：${slides[peek.index].typeLabel}`,
          )}
          onClick={() => goTo(peek.index, 'next')}
        >
          <span className="reading-peek" aria-hidden="true">
            <span className="reading-peek__index">{String(peek.index + 1).padStart(2, '0')}</span>
            <span className="reading-peek__label">{slides[peek.index].peekLabel}</span>
            <ArrowRight className="reading-peek__arrow" size={14} weight="regular" aria-hidden="true" />
          </span>
        </button>
      ))}
    </div>
  );
}

export default function Home({ onStartSample, onStartPrefilled, onStartUpload }: HomeProps) {
  const { lang } = useLanguage();
  const claim = t(lang, 'From evidence to an AI feature, in one workflow', '从证据到 AI 功能，一条工作流做完');
  const support = t(
    lang,
    'Read what moved, decide in a decision brief, write the evidence into an AI feature PRD, then check quality with evaluation, feedback and red-team tests.',
    '读懂变化，用决策简报判断优先级，把依据写进 AI 功能 PRD，再用评测、反馈和红队验证质量。',
  );
  const [leavingKind, setLeavingKind] = useState<LeavingKind | null>(null);
  const leaving = leavingKind !== null;
  const leaveTimer = useRef<number | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [cueDismissed, setCueDismissed] = useState(false);
  const homeRef = useRef<HTMLDivElement>(null);

  useEffect(
    () => () => {
      if (leaveTimer.current !== null) window.clearTimeout(leaveTimer.current);
    },
    [],
  );

  useEffect(() => {
    let raf = 0;
    let alive = true;
    const measure = () => {
      if (!alive) return;
      setHasMore(document.documentElement.scrollHeight > window.innerHeight + 32);
      if (window.scrollY > 24) setCueDismissed(true);
    };
    const schedule = () => {
      if (!alive || raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        measure();
      });
    };
    setCueDismissed(false);
    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    if (document.fonts?.ready) void document.fonts.ready.then(schedule);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [lang]);

  // Ambient motion pauses when the main stage leaves the viewport or the tab
  // is hidden. It resumes in place; the reduced-motion CSS keeps it static.
  useEffect(() => {
    const root = homeRef.current;
    if (!root) return undefined;
    const main = root.querySelector<HTMLElement>('.home-main');
    let mainVisible = true;
    const sync = () => {
      root.dataset.ambientPaused = document.hidden || !mainVisible ? 'true' : 'false';
    };
    const observer =
      main && typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              mainVisible = entries[entries.length - 1]?.isIntersecting ?? true;
              sync();
            },
            { threshold: 0 },
          )
        : null;
    if (main && observer) observer.observe(main);
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  const beginLeaving = (kind: LeavingKind, action: () => void) => {
    if (leavingKind) return;
    if (prefersReducedMotion()) {
      action();
      return;
    }
    setLeavingKind(kind);
    leaveTimer.current = window.setTimeout(() => {
      leaveTimer.current = null;
      setLeavingKind(null);
      action();
    }, TRANSITION_HOLD_MS);
  };
  const handleStartSample = () => beginLeaving('sample', onStartSample);
  const handleStartPrefilled = () => beginLeaving('prefilled', onStartPrefilled);
  const handleStartUpload = () => beginLeaving('upload', onStartUpload);
  const transitionCopy =
    leavingKind === 'sample'
      ? {
          title: t(lang, 'Preparing the sample workbench…', '正在打开样例工作台…'),
          detail: t(lang, 'Sample data ready · 12 weeks · 768 rows · 5 candidate findings', '样例数据已准备好 · 12 周 · 768 行 · 5 条候选发现'),
        }
      : leavingKind === 'prefilled'
        ? {
            title: t(lang, 'Opening the prefilled decision brief…', '正在打开决策简报…'),
            detail: t(lang, 'Sample evidence ready · 5 findings already written', '样例已载入 · 5 条发现已写入'),
          }
        : leavingKind === 'upload'
          ? {
              title: t(lang, 'Opening the data setup…', '正在打开数据配置…'),
              detail: t(lang, 'Next: upload a CSV or check the required columns', '下一步：上传 CSV 或核对所需字段'),
            }
          : null;

  return (
    <div
      className={`home${leaving ? ' is-leaving' : ''}`}
      data-dataset-source={dataset.sampleLabel.en}
      data-leaving-kind={leavingKind ?? undefined}
      aria-busy={leaving}
      ref={homeRef}
    >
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

      <main className="home-main" id="main-content" tabIndex={-1}>
        <section className="home-hero">
          <div className="home-brief">
            <BlurText
              as="h1"
              className="home-claim"
              text={claim}
              animateBy={lang === 'zh' ? 'characters' : 'words'}
              effect="blur"
              blur={10}
              distance={16}
              delay={lang === 'zh' ? 42 : 55}
              stepDuration={0.55}
              trigger="load"
            />
            <ScrollReveal
              as="p"
              className="home-claim-support"
              text={support}
              splitBy={lang === 'zh' ? 'chars' : 'words'}
              effect="rise"
              baseOpacity={0.25}
              stagger={0.03}
              duration={0.6}
              enableBlur={false}
              start="top 92%"
            />
          </div>

          <ReadingBlock lang={lang} />
        </section>

        <section className="home-entries" aria-label={t(lang, 'Choose how to start', '选择入口')}>
          <span className="home-water home-water--lime" aria-hidden="true" />
          <span className="home-water home-water--sage" aria-hidden="true" />
          <span className="home-water home-water--sand" aria-hidden="true" />
          <Magnet className="entry-magnet" magnetStrength={0.25} maxOffset={8} padding={24} scale={1}>
            <SpotlightCard
              className="entry-shell entry-shell--primary"
              spotlightColor="var(--color-neutral-3)"
              intensity={0.1}
              borderGlow={0.24}
              softness={0.8}
            >
              <button
                type="button"
                className="entry entry--primary"
                onClick={handleStartSample}
                disabled={leaving}
                aria-busy={leavingKind === 'sample'}
              >
                <span className="entry-label">
                  <Play size={20} weight="fill" aria-hidden="true" />
                  {leavingKind === 'sample'
                    ? t(lang, 'Preparing the sample workbench…', '正在打开样例工作台…')
                    : t(lang, 'Start with the sample', '用样例数据开始')}
                </span>
                <span className="entry-tail" aria-hidden="true">
                  <span className="entry-meta">{t(lang, '768 rows', '768 行')}</span>
                  <span className="entry-cue">
                    {t(lang, 'Open workbench', '打开工作台')}
                    <ArrowRight size={16} weight="regular" />
                  </span>
                </span>
              </button>
            </SpotlightCard>
          </Magnet>

          <div className="home-secondary">
            <SpotlightCard
              className="entry-shell"
              spotlightColor="var(--color-accent-base)"
              intensity={0.12}
              borderGlow={0.3}
              softness={0.8}
            >
              <button
                type="button"
                className="entry"
                onClick={handleStartPrefilled}
                disabled={leaving}
                aria-busy={leavingKind === 'prefilled'}
              >
                <span className="entry-label">
                  <FileText size={20} aria-hidden="true" />
                  {leavingKind === 'prefilled'
                    ? t(lang, 'Opening the prefilled decision brief…', '正在打开决策简报…')
                    : t(lang, 'Read the prefilled report', '查看预填样例报告')}
                </span>
                <span className="entry-tail" aria-hidden="true">
                  <span className="entry-meta">{t(lang, `${insights.length} findings`, `${insights.length} 条发现`)}</span>
                  <span className="entry-cue">
                    {t(lang, 'Open the finished report', '直接看成品报告')}
                    <ArrowRight size={16} weight="regular" />
                  </span>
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
              <button
                type="button"
                className="entry"
                onClick={handleStartUpload}
                disabled={leaving}
                aria-busy={leavingKind === 'upload'}
              >
                <span className="entry-label">
                  <UploadSimple size={20} aria-hidden="true" />
                  {leavingKind === 'upload'
                    ? t(lang, 'Opening the data setup…', '正在打开数据配置…')
                    : t(lang, 'Upload your own data', '上传自己的数据')}
                </span>
                <span className="entry-tail" aria-hidden="true">
                  <span className="entry-meta">{t(lang, 'CSV · local', 'CSV · 本地')}</span>
                  <span className="entry-cue">
                    {t(lang, 'Stay in this browser', 'CSV 只在本机解析')}
                    <ArrowRight size={16} weight="regular" />
                  </span>
                </span>
              </button>
            </SpotlightCard>
          </div>
        </section>

        <section className="home-workflow" aria-labelledby="home-workflow-title" data-home-workflow>
          <header className="home-workflow-head">
            <p className="micro">{t(lang, 'One project · four connected stages', '一个项目 · 四个相连的阶段')}</p>
            <h2 id="home-workflow-title">
              {t(lang, 'Not four tools. One evidence-to-quality workflow.', '不是四个工具，而是一条从证据到质量的完整工作流。')}
            </h2>
            <p>
              {t(
                lang,
                'Every stage shares the selected findings, the project window and the same evidence bag. The next step is always visible; quality results come back as the next round of findings.',
                '每个阶段共用同一组已选发现、同一个项目窗口和同一个证据袋。下一步始终可见；质量结果回到下一轮发现，继续迭代。',
              )}
            </p>
          </header>
          <ol className="home-workflow-list">
            {workflowSteps.map((step, index) => (
              <li key={step.href}>
                <a href={step.href} className="home-workflow-step">
                  <span className="home-workflow-index" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="home-workflow-copy">
                    <strong>{tx(step.label, lang)}</strong>
                    <span>{tx(step.detail, lang)}</span>
                  </span>
                  <ArrowRight size={17} weight="regular" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ol>
          <div className="home-workflow-actions">
            <a className="home-workflow-primary" href="#/workbench">
              {t(lang, 'Open the project workflow', '打开项目工作流')}
              <span aria-hidden="true">→</span>
            </a>
            <a href="#/guide">{t(lang, 'Read the full guide', '看完整使用指南')}</a>
            <a href="#/case-study">{t(lang, 'Read the product case', '看产品案例')}</a>
          </div>
        </section>

        {hasMore ? (
          <div className={`home-scroll-cue${cueDismissed ? ' is-gone' : ''}`} aria-hidden="true">
            <span className="home-scroll-cue__line" />
          </div>
        ) : null}
      </main>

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

      {leaving && transitionCopy ? (
        <div
          className="home-transition"
          role="status"
          aria-live="polite"
          data-home-transition-kind={leavingKind ?? undefined}
        >
          <div className="home-transition-card">
            <p className="home-transition-title">{transitionCopy.title}</p>
            <p className="home-transition-detail">{transitionCopy.detail}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
