import { Component, type ReactNode } from 'react';
import { t, useLanguage } from '../lib/i18n';

class Boundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    // Keep the failure visible in the console for debugging; the UI stays calm.
    console.error(error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export default function WorkbenchBoundary({ children }: { children: ReactNode }) {
  const { lang } = useLanguage();
  return (
    <Boundary
      fallback={
        <div className="wb wb-error" role="alert" data-wb-error>
          <section className="wb-error-panel">
            <p className="micro">{t(lang, 'Workbench', '工作台')}</p>
            <h1 className="wb-error-title">
              {t(lang, 'This table could not be shown safely.', '这张表现在没能安全显示。')}
            </h1>
            <p className="wb-error-copy">
              {t(
                lang,
                'Nothing was changed or invented. Go back to Configure to adjust the analysis, or reload the workbench to try the same table again.',
                '数据没有被改动，也没有被编造。可以回配置调整分析，或重新载入工作台再试一次。',
              )}
            </p>
            <div className="wb-error-actions">
              <a className="wb-empty-action" href="#/configure">
                {t(lang, 'Adjust the analysis', '调整分析配置')}
              </a>
              <button
                type="button"
                className="wb-error-reload"
                onClick={() => window.location.reload()}
              >
                {t(lang, 'Reload the workbench', '重新载入工作台')}
              </button>
            </div>
          </section>
        </div>
      }
    >
      {children}
    </Boundary>
  );
}
