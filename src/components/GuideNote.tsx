import { useId, useState } from 'react';
import { CaretDown, Question } from '@phosphor-icons/react';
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
  collapsible?: boolean;
  defaultOpen?: boolean;
};

export default function GuideNote({
  title,
  items,
  className = '',
  showGuideLink = true,
  collapsible = false,
  defaultOpen = false,
}: GuideNoteProps) {
  const { lang } = useLanguage();
  const [open, setOpen] = useState(collapsible ? defaultOpen : true);
  const panelId = useId();
  const list = (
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
  );

  return (
    <section
      className={`guide-note${collapsible ? ' is-collapsible' : ''} ${className}`.trim()}
      aria-label={title}
    >
      <header className="guide-note-head">
        {collapsible ? (
          <button
            type="button"
            className="guide-note-toggle"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((value) => !value)}
          >
            <Question size={16} weight="bold" aria-hidden="true" />
            <span>{title}</span>
            <CaretDown size={14} weight="bold" aria-hidden="true" />
          </button>
        ) : (
          <p className="micro">{title}</p>
        )}
        {showGuideLink && (
          <a className="guide-note-link" href="#/guide">
            {t(lang, 'Full illustrated guide', '完整图文指南')} →
          </a>
        )}
      </header>
      {collapsible ? (
        <div id={panelId} className="guide-note-body" hidden={!open}>
          {list}
        </div>
      ) : (
        list
      )}
    </section>
  );
}
