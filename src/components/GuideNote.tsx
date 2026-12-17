import type { Bi } from '../lib/i18n';
import type { GuideCopy } from '../lib/guide';
import { t, tx, useLanguage } from '../lib/i18n';
import '../styles/guide-note.css';

export type GuideNoteItem = GuideCopy & { id?: string; label?: Bi };

type GuideNoteProps = {
  title: string;
  items: GuideNoteItem[];
  className?: string;
  showGuideLink?: boolean;
};

export default function GuideNote({
  title,
  items,
  className = '',
  showGuideLink = true,
}: GuideNoteProps) {
  const { lang } = useLanguage();
  return (
    <section className={`guide-note ${className}`.trim()} aria-label={title}>
      <header className="guide-note-head">
        <p className="micro">{title}</p>
        {showGuideLink && (
          <a className="guide-note-link" href="#/guide">
            {t(lang, 'Full illustrated guide', '完整图文指南')} →
          </a>
        )}
      </header>
      <ol className="guide-note-list">
        {items.map((item, index) => (
          <li key={item.id ?? index}>
            {item.label && <h3>{tx(item.label, lang)}</h3>}
            <dl>
              <div>
                <dt>{t(lang, 'Do', '做什么')}</dt>
                <dd>{tx(item.what, lang)}</dd>
              </div>
              <div>
                <dt>{t(lang, 'Why', '为什么')}</dt>
                <dd>{tx(item.why, lang)}</dd>
              </div>
              <div>
                <dt>{t(lang, 'You get', '结果')}</dt>
                <dd>{tx(item.result, lang)}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ol>
    </section>
  );
}
