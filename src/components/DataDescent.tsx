import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from 'react';
import { ArrowDown, ArrowRight } from '@phosphor-icons/react';
import Brand from './Brand';
import DataDescentScene from './DataDescentScene';
import DescentExample from './DescentExample';
import LanguageToggle from './LanguageToggle';
import { descentChapters } from '../lib/descent';
import { t, useLanguage } from '../lib/i18n';
import { usePrefersReducedMotion } from '../lib/useReducedMotion';
import '../styles/data-descent.css';

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export default function DataDescent() {
  const { lang } = useLanguage();
  const reducedMotion = usePrefersReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const progressRef = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const range = section.offsetHeight - window.innerHeight;
      const top = section.getBoundingClientRect().top;
      const progress = range > 0 ? clamp(-top / range, 0, 1) : 0;
      progressRef.current = progress;
      const next = Math.min(
        descentChapters.length - 1,
        Math.floor(progress * descentChapters.length),
      );
      setActiveIndex((previous) => (previous === next ? previous : next));
    };
    const requestUpdate = () => {
      if (frame) return;
      frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', requestUpdate);
      window.removeEventListener('resize', requestUpdate);
    };
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        setInView(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.01 },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  const scrollToTop = useCallback(() => {
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  }, [reducedMotion]);

  const handleBrandClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      event.preventDefault();
      scrollToTop();
    },
    [scrollToTop],
  );

  const scrollToChapter = useCallback(
    (index: number) => {
      const section = sectionRef.current;
      if (!section) return;
      const range = section.offsetHeight - window.innerHeight;
      const sectionTop = window.scrollY + section.getBoundingClientRect().top;
      const target = sectionTop + (index / descentChapters.length) * range;
      window.scrollTo({
        top: target,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    },
    [reducedMotion],
  );

  const activeChapter = descentChapters[activeIndex] ?? descentChapters[0];
  const accentStyle = { '--dd-accent': activeChapter.accent } as CSSProperties;
  const sectionStyle = {
    height: `${(descentChapters.length + 1) * 100}svh`,
  };
  const isCover = activeChapter.id === 'cover';

  return (
    <section
      className="dd"
      id="descent"
      ref={sectionRef}
      style={sectionStyle}
      aria-label={t(lang, 'Data descent', '数据下潜')}
    >
      <div className="dd-stage" style={accentStyle}>
        <DataDescentScene
          progressRef={progressRef}
          inView={inView}
          reducedMotion={reducedMotion}
        />
        <div className="dd-veil" aria-hidden="true" />
        <div className="dd-grain" aria-hidden="true" />

        <header className="dd-header">
          <Brand lang={lang} onClick={handleBrandClick} />
          <nav aria-label={lang === 'zh' ? '下潜导航' : 'Section navigation'}>
            <a className="dd-nav-link" href="#/workbench">
              {t(lang, 'Workbench', '工作台')}
            </a>
            <a className="dd-nav-link" href="#/guide">
              {t(lang, 'How to use', '怎么用')}
            </a>
            <LanguageToggle />
          </nav>
        </header>

        <div className="dd-copy-wrap">
          <div
            className={`dd-copy${isCover ? ' dd-copy--cover' : ''}`}
            key={activeChapter.id}
            aria-live="polite"
            aria-atomic="true"
          >
            <p className="dd-eyebrow">{activeChapter.eyebrow[lang]}</p>
            <h2 className="dd-title">{activeChapter.title[lang]}</h2>
            <p className="dd-subtitle">{activeChapter.subtitle[lang]}</p>
            <p className="dd-body">{activeChapter.body[lang]}</p>

            <figure className="dd-example">
              <DescentExample id={activeChapter.id} />
              <figcaption className="dd-figure-caption">{activeChapter.caption[lang]}</figcaption>
            </figure>

            <p className="dd-use">
              <span>{t(lang, 'Why this matters', '这一步的用处')}</span>
              {activeChapter.use[lang]}
            </p>

            {isCover && (
              <div className="dd-cover-actions">
                <a className="dd-skip" href="#/configure">
                  {t(lang, 'Skip the example and set up the analysis', '不想看示例？直接去配置分析')} →
                </a>
              </div>
            )}

            {activeChapter.id === 'receipt' && (
              <>
                <a
                  href="#/configure"
                  className="dd-cta"
                  aria-label={t(lang, 'Set up the analysis', '配置这次分析')}
                >
                  <span className="dd-cta-text">
                    {t(lang, 'Set up the analysis', '配置这次分析')}
                  </span>
                  <span className="dd-cta-circle" aria-hidden="true">
                    <ArrowRight size={22} weight="light" />
                  </span>
                </a>
                <p className="dd-next-hint">
                  {t(
                    lang,
                    'Next you will make four choices: compare time, questions, evidence and report format. Each one is explained in plain language.',
                    '下一步你会做 4 个选择：对比时间 → 分析问题 → 证据 → 报告样式。每一步都有大白话说明，不知道就保留默认。',
                  )}
                </p>
              </>
            )}
          </div>
        </div>

        <nav
          className="dd-rail"
          aria-label={t(lang, 'Descent chapters', '下潜章节')}
        >
          {descentChapters.map((chapter, index) => (
            <button
              key={chapter.id}
              type="button"
              className={`dd-rail-item${
                index === activeIndex ? ' dd-rail-item--active' : ''
              }`}
              aria-label={`${t(lang, 'Chapter', '章节')} ${index} — ${chapter.rail[lang]}`}
              aria-current={index === activeIndex ? 'step' : undefined}
              style={{ '--rail-accent': chapter.accent } as CSSProperties}
              onClick={() => scrollToChapter(index)}
            >
              <span className="dd-rail-index">
                {String(index).padStart(2, '0')}
              </span>
              <span className="dd-rail-label">{chapter.rail[lang]}</span>
              <span className="dd-rail-mark" aria-hidden="true" />
            </button>
          ))}
        </nav>

        {activeIndex < descentChapters.length - 1 && (
          <button
            type="button"
            className="dd-scroll-cue"
            onClick={() => scrollToChapter(activeIndex + 1)}
            onPointerEnter={() =>
              window.dispatchEvent(new CustomEvent('corollary:petal-scatter', { detail: true }))
            }
            onPointerLeave={() =>
              window.dispatchEvent(new CustomEvent('corollary:petal-scatter', { detail: false }))
            }
            onFocus={() =>
              window.dispatchEvent(new CustomEvent('corollary:petal-scatter', { detail: true }))
            }
            onBlur={() =>
              window.dispatchEvent(new CustomEvent('corollary:petal-scatter', { detail: false }))
            }
            aria-label={t(lang, 'Scroll down to the next screen', '向下滚动到下一屏')}
          >
            <span className="dd-scroll-cue-circle" aria-hidden="true">
              <ArrowDown size={25} weight="light" />
            </span>
            <span className="dd-scroll-cue-text">{t(lang, 'Scroll down', '向下滚动')}</span>
          </button>
        )}
      </div>

      <div className="sr-only">
        <h2>{t(lang, 'Data descent — text version', '数据下潜——文字版')}</h2>
        <ol>
          {descentChapters.map((chapter) => (
            <li key={chapter.id}>
              <h3>{chapter.title[lang]}</h3>
              <p>{chapter.subtitle[lang]}</p>
              <p>{chapter.body[lang]}</p>
              <p>{chapter.caption[lang]}</p>
              <p>{chapter.use[lang]}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
