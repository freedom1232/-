import { useLanguage } from '../lib/i18n';

export default function LanguageToggle() {
  const { lang, setLang } = useLanguage();
  return (
    <div className="lang-toggle" role="group" aria-label="Language / 语言">
      <button
        type="button"
        className={lang === 'zh' ? 'is-active' : ''}
        aria-pressed={lang === 'zh'}
        onClick={() => setLang('zh')}
      >
        中
      </button>
      <button
        type="button"
        className={lang === 'en' ? 'is-active' : ''}
        aria-pressed={lang === 'en'}
        onClick={() => setLang('en')}
      >
        EN
      </button>
    </div>
  );
}
