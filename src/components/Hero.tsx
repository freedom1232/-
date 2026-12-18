import { ArrowDown, ArrowRight } from '@phosphor-icons/react';
import Brand from './Brand';
import LanguageToggle from './LanguageToggle';
import { t, useLanguage } from '../lib/i18n';
import { usePrefersReducedMotion } from '../lib/useReducedMotion';
import '../styles/hero.css';

type HeroProps = {
  onStartPrefilled: () => void;
  onStartUpload: () => void;
};

export default function Hero({ onStartPrefilled, onStartUpload }: HeroProps) {
  const { lang } = useLanguage();
  const reducedMotion = usePrefersReducedMotion();

  const scrollToExample = () => {
    const card = document.querySelector<HTMLElement>('#example-finding-preview .finding-card');
    if (!card) return;
    const top = window.scrollY + card.getBoundingClientRect().top - 24;
    window.scrollTo({
      top,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <section className="hero hero--ready">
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
          {t(lang, 'CONTENT OPERATIONS WEEKLY REVIEW TOOL', '内容运营周报分析工具')}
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
          {t(
            lang,
            'For content operators building the weekly report: compare two periods, find where lead changes concentrate by content and channel, and write checked findings into the report.',
            '给内容运营做周报：对比两个时间段，找出咨询量的变化集中在哪些内容和渠道，把核对过的发现写进报告。',
          )}
        </p>
        <div className="hero-actions">
          <div className="hero-actions-row">
            <button
              type="button"
              className="hero-primary"
              onClick={() => { window.location.hash = '#/configure?sample=1'; }}
            >
              {t(lang, 'Start with sample data', '用示例数据开始分析')}
              <ArrowRight size={18} weight="regular" aria-hidden="true" />
            </button>
            <button type="button" className="hero-process-button" onClick={scrollToExample}>
              <span className="hero-process-icon" aria-hidden="true">
                <ArrowDown size={14} weight="bold" />
              </span>
              <span>{t(lang, 'See the lead-drop breakdown', '看咨询降幅拆解示例')}</span>
            </button>
          </div>
          <p className="hero-primary-note">
            {t(lang, 'No file upload needed. Choose your analysis settings first.', '无需上传文件，先选择分析配置。')}
          </p>
          <div className="hero-secondary-links">
            <button type="button" onClick={onStartUpload}>
              {t(lang, 'Upload your CSV', '上传自己的 CSV')}
            </button>
            <a href="#/case-study">{t(lang, 'Product design case', '查看产品设计案例')}</a>
            <button type="button" onClick={onStartPrefilled}>
              {t(lang, 'View sample report (preset)', '查看示例成稿')}
            </button>
          </div>
        </div>
      </div>

      <footer className="hero-footer">
        <span className="hero-footer-author">
          {t(lang, 'An independent product study', '独立产品设计研究')}
        </span>
        <span className="hero-footer-meta">{t(lang, 'Prototype 01 · 2026', '原型 01 · 2026')}</span>
        <span className="hero-footer-hint">{t(lang, '01 / 04   Snow geese', '01 / 04　雪雁旋涡')}</span>
      </footer>

    </section>
  );
}
