import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight } from '@phosphor-icons/react';
import Brand from './Brand';
import HeroPetals from './HeroPetals';
import LanguageToggle from './LanguageToggle';
import Loader from './Loader';
import { t, useLanguage } from '../lib/i18n';
import { usePrefersReducedMotion } from '../lib/useReducedMotion';
import skyImage from '../assets/hero-sky.jpg';
import '../styles/hero.css';

export default function Hero() {
  const { lang } = useLanguage();
  const reducedMotion = usePrefersReducedMotion();
  const [petalsReady, setPetalsReady] = useState(false);
  const [skyReady, setSkyReady] = useState(false);
  const [showLoader, setShowLoader] = useState(true);
  const [loaderLeaving, setLoaderLeaving] = useState(false);
  const [dispersing, setDispersing] = useState(false);
  const loaderStartedAt = useRef<number>(0);

  useEffect(() => {
    loaderStartedAt.current = performance.now();
  }, []);

  const handlePetalsReady = useCallback(() => {
    setPetalsReady(true);
  }, []);

  const sceneReady = petalsReady && skyReady;

  useEffect(() => {
    if (!sceneReady) return;
    const minimum = reducedMotion ? 150 : 800;
    const elapsed = performance.now() - loaderStartedAt.current;
    const wait = Math.max(0, minimum - elapsed);
    let hideTimer = 0;
    const leaveTimer = window.setTimeout(() => {
      setLoaderLeaving(true);
      hideTimer = window.setTimeout(
        () => setShowLoader(false),
        reducedMotion ? 0 : 950,
      );
    }, wait);
    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(hideTimer);
    };
  }, [sceneReady, reducedMotion]);

  const scatterOn = () => setDispersing(true);
  const scatterOff = () => setDispersing(false);

  const hint =
    lang === 'zh' ? '悬停箭头，让花瓣散开' : 'Hover the arrow to scatter the petals';
  const ctaLabel = lang === 'zh' ? '向下滚动' : 'Scroll to descend';

  const scrollToDescent = () => {
    const section = document.getElementById('what-it-does');
    if (!section) return;
    const top = window.scrollY + section.getBoundingClientRect().top;
    window.scrollTo({
      top,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <section
      className={`hero${!showLoader ? ' hero--ready' : ''}${showLoader ? ' hero--loading' : ''}`}
      aria-busy={showLoader}
    >
      <img
        className="hero-sky"
        src={skyImage}
        alt=""
        aria-hidden="true"
        draggable={false}
        onLoad={() => setSkyReady(true)}
        onError={() => setSkyReady(true)}
      />
      <div className="hero-sunwash" aria-hidden="true" />
      <div className="hero-mist" aria-hidden="true" />
      <HeroPetals
        dispersed={dispersing}
        reducedMotion={reducedMotion}
        onReady={handlePetalsReady}
      />
      <div className="hero-grain" aria-hidden="true" />

      <header className="hero-nav">
        <Brand lang={lang} />
        <nav aria-label={lang === 'zh' ? '主导航' : 'Primary navigation'}>
          <a className="hero-nav-link" href="#/case-study">
            {t(lang, 'Product case', '产品案例')}
          </a>
          <a className="hero-nav-link" href="#/guide">
            {t(lang, 'How to use', '怎么用')}
          </a>
          <LanguageToggle />
        </nav>
      </header>

      <div className="hero-content">
        <p className="hero-kicker">
          {t(lang, 'AN EVIDENCE-FIRST AI ANALYST', '一位有据可查的 AI 分析师')}
        </p>
        <h1 className={`hero-h1 hero-h1--${lang}`}>
          {lang === 'en' ? (
            <>
              <span className="hero-line">Every conclusion</span>
              <span className="hero-line">
                has a <em>receipt.</em>
              </span>
            </>
          ) : (
            <>
              <span className="hero-line">每个结论，</span>
              <span className="hero-line">
                都有<span className="hero-accent">据</span>可查。
              </span>
            </>
          )}
        </h1>
        <p className="hero-lede">
          {lang === 'en'
            ? 'Upload a table. Get the changes, the causes and the caveats — every number traceable to its source.'
            : '上传一张表，拿到变化、原因和需要留意的地方——每个数字都能追回它的出处。'}
        </p>
        <button
          type="button"
          className="hero-cta"
          aria-label={t(lang, 'Scroll down to see what this page can do', '向下滚动，看看这个网页能帮你做什么')}
          aria-controls="what-it-does"
          onPointerEnter={scatterOn}
          onPointerLeave={scatterOff}
          onFocus={scatterOn}
          onBlur={scatterOff}
          onClick={scrollToDescent}
        >
          <span className="hero-cta-circle" aria-hidden="true">
            <ArrowDown size={25} weight="light" />
          </span>
          <span className="hero-cta-text">{ctaLabel}</span>
        </button>
        <a className="hero-help-link" href="#/guide">
          {t(lang, 'First time here? See the illustrated guide', '第一次用？看图文上手指南')}
          <ArrowRight size={13} weight="regular" aria-hidden="true" />
        </a>
      </div>

      <footer className="hero-footer">
        <span className="hero-footer-author">
          {t(lang, 'An independent product study', '独立产品设计研究')}
        </span>
        <span className="hero-footer-meta">{t(lang, 'Prototype 01 · 2026', '原型 01 · 2026')}</span>
        <span className="hero-footer-hint">{hint}</span>
      </footer>

      {showLoader && <Loader lang={lang} leaving={loaderLeaving} />}
    </section>
  );
}
