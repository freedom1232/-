import { useEffect, useMemo, useState } from 'react';
import Configurator from './components/Configurator';
import CaseStudy from './components/CaseStudy';
import Daylight from './components/Daylight';
import Guide from './components/Guide';
import Home from './components/Home';
import Report from './components/Report';
import SakuraOverlay from './components/SakuraOverlay';
import Workbench from './components/Workbench';
import { LanguageProvider, t, useLanguage } from './lib/i18n';
import { buildAnalysis, buildReportCopyWithAdopted } from './lib/analysis';
import {
  defaultRequest,
  resolveWindowId,
  type AnalysisRequest,
} from './lib/configurator';
import { sampleDataset, type Dataset } from './lib/dataset';
import {
  clearSavedSession,
  saveSavedSession,
  type SavedSession,
} from './lib/persistence';
import type { InsightType } from './lib/sample';
import { useHashRoute, type Route } from './lib/useHashRoute';

function AppRouter({ initialSession }: { initialSession: SavedSession | null }) {
  const route = useHashRoute();
  const { lang } = useLanguage();
  const [request, setRequest] = useState<AnalysisRequest>(() =>
    initialSession
      ? {
          ...initialSession.request,
          windowId: resolveWindowId(
            initialSession.dataset.weeks.length,
            initialSession.request.windowId,
          ),
        }
      : defaultRequest,
  );
  const [dataset, setDataset] = useState<Dataset>(
    () => initialSession?.dataset ?? sampleDataset,
  );
  const [adopted, setAdopted] = useState<Set<InsightType>>(() => {
    if (!initialSession) return new Set(defaultRequest.skills);
    const activeSkills = new Set(initialSession.request.skills);
    return new Set(initialSession.adopted.filter((skill) => activeSkills.has(skill)));
  });
  const analysis = useMemo(
    () => buildAnalysis({ windowId: request.windowId, skills: request.skills, dataset }),
    [dataset, request.windowId, request.skills],
  );
  const reportCopy = useMemo(
    () => buildReportCopyWithAdopted(analysis, adopted),
    [adopted, analysis],
  );

  const finishConfigurator = async (next: AnalysisRequest, nextDataset: Dataset) => {
    const nextRequest: AnalysisRequest = {
      ...next,
      windowId: resolveWindowId(nextDataset.weeks.length, next.windowId),
    };
    const nextAdopted = new Set<InsightType>();
    for (const skill of next.skills) {
      if (adopted.has(skill) || !request.skills.includes(skill)) {
        nextAdopted.add(skill);
      }
    }
    if (nextDataset.source === 'upload') {
      await saveSavedSession({
        version: 1,
        dataset: nextDataset,
        request: nextRequest,
        adopted: [...nextAdopted],
      }).catch(() => undefined);
    } else {
      await clearSavedSession().catch(() => undefined);
    }
    setAdopted(nextAdopted);
    setRequest(nextRequest);
    setDataset(nextDataset);
    window.location.hash = '#/workbench';
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [route]);

  useEffect(() => {
    if (dataset.source !== 'upload') return;
    void saveSavedSession({
      version: 1,
      dataset,
      request,
      adopted: [...adopted],
    }).catch(() => undefined);
  }, [adopted, dataset, request]);

  useEffect(() => {
    const titles: Record<Route, { en: string; zh: string }> = {
      home: {
        en: 'Corollary — Every conclusion has a receipt.',
        zh: '明析 Corollary — 每个结论，都有据可查。',
      },
      configure: {
        en: 'Corollary — Set up the analysis',
        zh: '明析 Corollary — 配置分析',
      },
      workbench: { en: 'Corollary — Workbench', zh: '明析 Corollary — 工作台' },
      report: { en: 'Corollary — Report', zh: '明析 Corollary — 报告' },
      guide: { en: 'Corollary — How to use', zh: '明析 Corollary — 使用指南' },
      'case-study': { en: 'Corollary — Product case', zh: '明析 Corollary — 产品案例' },
    };
    document.title = titles[route][lang];
  }, [route, lang]);

  return (
    <>
      <Daylight />
      {route !== 'home' && <SakuraOverlay />}
      <a className="skip-link" href="#main-content">
        {t(lang, 'Skip to content', '跳到主要内容')}
      </a>
      {route === 'home' && <Home />}
      {route === 'configure' && (
        <Configurator
          initialRequest={request}
          initialDataset={dataset}
          onFinish={finishConfigurator}
        />
      )}
      {route === 'workbench' && (
        <Workbench
          adopted={adopted}
          setAdopted={setAdopted}
          request={request}
          analysis={analysis}
          reportCopy={reportCopy}
        />
      )}
      {route === 'report' && (
        <Report
          adopted={adopted}
          request={request}
          analysis={analysis}
          reportCopy={reportCopy}
        />
      )}
      {route === 'guide' && <Guide />}
      {route === 'case-study' && <CaseStudy />}
    </>
  );
}

export default function App({ initialSession = null }: { initialSession?: SavedSession | null }) {
  return (
    <LanguageProvider>
      <AppRouter initialSession={initialSession} />
    </LanguageProvider>
  );
}
