import type { Lang } from '../lib/i18n';

export default function Loader({ lang, leaving }: { lang: Lang; leaving?: boolean }) {
  return (
    <div
      className={`loader${leaving ? ' loader--leaving' : ''}`}
      role="status"
      aria-live="polite"
    >
      <div className="loader-mark" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <p className="loader-copy">
        {lang === 'zh' ? '正在整理证据' : 'Assembling the evidence'}
      </p>
    </div>
  );
}
