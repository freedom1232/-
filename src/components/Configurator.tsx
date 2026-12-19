import { useMemo, useState } from 'react';
import { ArrowRight, Check, UploadSimple } from '@phosphor-icons/react';
import Brand from './Brand';
import DataImportDialog from './DataImportDialog';
import EvidenceArtifact from './EvidenceArtifact';
import GuideNote from './GuideNote';
import LanguageToggle from './LanguageToggle';
import {
  type AnalysisRequest,
  configSkillOrder,
  configSteps,
  coverageInWindow,
  evidenceOptions,
  evidenceRowsPerSkill,
  getWindowOptions,
  reportOptions,
  resolveWindowId,
  rowsInWindow,
  skillChoices,
  type EvidenceId,
  type ReportId,
  type WindowId,
} from '../lib/configurator';
import { sampleDataset, type Dataset } from '../lib/dataset';
import { t, tx, useLanguage } from '../lib/i18n';
import { configStepGuides } from '../lib/guide';
import type { InsightType } from '../lib/sample';
import { usePrefersReducedMotion } from '../lib/useReducedMotion';
import '../styles/configurator.css';

type ConfiguratorProps = {
  initialRequest: AnalysisRequest;
  initialDataset: Dataset;
  onFinish: (request: AnalysisRequest, dataset: Dataset) => Promise<void> | void;
  uploadLost?: boolean;
};

function formatIndex(index: number) {
  return String(index + 1).padStart(2, '0');
}

export default function Configurator({
  initialRequest,
  initialDataset,
  onFinish,
  uploadLost = false,
}: ConfiguratorProps) {
  const { lang } = useLanguage();
  const reducedMotion = usePrefersReducedMotion();
  const [step, setStep] = useState(0);
  const [dataset, setDataset] = useState<Dataset>(initialDataset);
  const [windowId, setWindowId] = useState<WindowId>(() =>
    resolveWindowId(initialDataset.weeks.length, initialRequest.windowId),
  );
  const [evidenceId, setEvidenceId] = useState<EvidenceId>(initialRequest.evidenceMode);
  const [reportId, setReportId] = useState<ReportId>(initialRequest.reportMode);
  const [importOpen, setImportOpen] = useState(() =>
    typeof window !== 'undefined' && window.location.hash.includes('upload=1'),
  );
  const [selectedSkills, setSelectedSkills] = useState<Set<InsightType>>(
    () => new Set(initialRequest.skills),
  );
  const [submitError, setSubmitError] = useState(false);

  const currentStep = configSteps[step];
  const windowOptions = useMemo(
    () => getWindowOptions(dataset.weeks.length),
    [dataset.weeks.length],
  );
  const windowOption = useMemo(
    () => windowOptions.find((option) => option.id === windowId) ?? windowOptions[0]!,
    [windowId, windowOptions],
  );
  const evidenceOption = useMemo(
    () => evidenceOptions.find((option) => option.id === evidenceId) ?? evidenceOptions[0],
    [evidenceId],
  );
  const reportOption = useMemo(
    () => reportOptions.find((option) => option.id === reportId) ?? reportOptions[0],
    [reportId],
  );
  const skillLabels = selectedSkills.size
    ? configSkillOrder
        .filter((skillId) => selectedSkills.has(skillId))
        .map((skillId) => skillChoices.find((choice) => choice.id === skillId)?.label)
        .filter((label): label is NonNullable<typeof label> => Boolean(label))
    : [];

  const stepKpi = useMemo(() => {
    switch (currentStep.id) {
      case 'window':
        return {
          value: String(rowsInWindow(windowOption, dataset)),
          label: t(lang, 'rows compared', '对比行数'),
          sub: t(
            lang,
            `This run uses ${windowOption.weeks.length} of ${dataset.weeks.length} weeks · ${rowsInWindow(windowOption, dataset)} rows`,
            `本次使用 ${windowOption.weeks.length}/${dataset.weeks.length} 周，共 ${rowsInWindow(windowOption, dataset)} 行`,
          ),
          text: false,
        };
      case 'skills':
        return {
          value: `${selectedSkills.size} / ${configSkillOrder.length}`,
          label: t(lang, 'questions selected', '已选择的分析问题'),
          sub: t(
            lang,
            'Each selected question will be answered for this request.',
            '每个勾选的问题都会在这次分析里回答。',
          ),
          text: false,
        };
      case 'evidence':
        return {
          value: String(selectedSkills.size * evidenceRowsPerSkill[evidenceId]),
          label: t(lang, 'evidence items', '证据条目'),
          sub:
            evidenceId === 'full'
              ? t(
                  lang,
                  'Three evidence items and a caveat for each question.',
                  '每个问题保留三条证据和一条边界说明。',
                )
              : evidenceId === 'headline'
                ? t(
                    lang,
                    'One key number for each question.',
                    '每个问题只留一个关键数字。',
                  )
                : t(
                    lang,
                    'Three evidence items per question, with the caveat first.',
                    '每个问题保留三条证据，边界说明放在前面。',
                  ),
          text: false,
        };
      case 'report':
        return {
          value: tx(reportOption.label, lang),
          label: t(lang, 'report format', '报告样式'),
          sub: t(
            lang,
            'The summary panel previews this format before the workbench.',
            '进入工作台前，汇总面板会预览这个样式。',
          ),
          text: true,
        };
      default:
        return { value: '', label: '', sub: '', text: false };
    }
  }, [currentStep.id, dataset, evidenceId, lang, reportOption, selectedSkills.size, windowOption]);

  const toggleSkill = (id: InsightType) => {
    setSelectedSkills((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const goNext = async () => {
    if (selectedSkills.size === 0) return;
    if (step < configSteps.length - 1) {
      setStep((previous) => previous + 1);
      setSubmitError(false);
      return;
    }
    setSubmitError(false);
    try {
      await onFinish({
        windowId: windowOption.id,
        skills: [...selectedSkills],
        evidenceMode: evidenceId,
        reportMode: reportId,
      }, dataset);
    } catch {
      setSubmitError(true);
    }
  };

  const applyDataset = (next: Dataset) => {
    setDataset(next);
    setWindowId((current) => resolveWindowId(next.weeks.length, current));
    setImportOpen(false);
  };

  const kpiKey = `${currentStep.id}-${dataset.id}-${windowId}-${evidenceId}-${reportId}-${selectedSkills.size}`;

  return (
    <div
      className="cf"
      data-source={dataset.source}
      data-window={windowOption.id}
      data-dataset={dataset.name}
    >
      <header className="cf-top glass-nav">
        <div className="cf-top-left">
          <Brand lang={lang} />
          <span className="cf-slash" aria-hidden="true">
            /
          </span>
          <span className="cf-current">{t(lang, 'Set up the analysis', '配置分析')}</span>
        </div>
        <nav className="cf-top-right" aria-label={t(lang, 'Related pages', '相关页面')}>
          <span className="cf-chip">
            {dataset.source === 'sample'
              ? t(lang, 'Local processing · fixed sample', '本地处理 · 固定样本')
              : t(lang, 'Local processing · uploaded CSV', '本地处理 · 上传文件')}
          </span>
          <a className="cf-top-link" href="#/guide">
            {t(lang, 'How to use', '怎么用')}
          </a>
          <LanguageToggle />
        </nav>
      </header>

      <main className="cf-main" id="main-content" tabIndex={-1}>
        <p className="sr-only" role="status">
          {t(
            lang,
            `Step ${step + 1} of ${configSteps.length}`,
            `第 ${step + 1} 步，共 ${configSteps.length} 步`,
          )}
          : {tx(currentStep.title, lang)}
        </p>

        <div className={`cf-reanalysis${uploadLost && dataset.source === 'sample' ? ' has-lost' : ''}`} role="status">
          <p>
            {uploadLost && dataset.source === 'sample'
              ? t(
                  lang,
                  'The CSV uploaded earlier is no longer in this browser. The built-in sample shown here is not your previous upload. Choose your CSV again, or cancel to return.',
                  '上一次上传的 CSV 已不在这个浏览器里。当前显示的是内置样本，不是你上次上传的数据。请重新选择 CSV，或取消返回。',
                )
              : t(
                  lang,
                  'Your current result is kept and changes only after you press Re-analyse. Hand-edited report titles and summaries are preserved and flagged for review.',
                  '当前结果会保留，点击“重新分析”后才会更新。已手改的报告标题和导语会保留，并提示你核对。',
                )}
          </p>
          <a className="cf-cancel-link" href="#/workbench">
            {t(lang, 'Cancel, return to current result', '取消，返回原结果')}
          </a>
        </div>

        <nav className="cf-steps glass" aria-label={t(lang, 'Configuration steps', '配置步骤')}>
          {configSteps.map((item, index) => (
            <button
              type="button"
              className={`cf-step-tab${index === step ? ' is-current' : ''}${index < step ? ' is-done' : ''}`}
              key={item.id}
              aria-current={index === step ? 'step' : undefined}
              onClick={() => setStep(index)}
            >
              <span className="cf-step-index">{formatIndex(index)}</span>
              <span className="cf-step-label">{tx(item.label, lang)}</span>
            </button>
          ))}
        </nav>

        <div className="cf-grid">
          <section className="cf-panel glass" aria-labelledby="cf-step-title">
            <div className="cf-step-body" key={step}>
              <p className="micro cf-eyebrow">
                {t(lang, 'Configurator', '配置器')} · {formatIndex(step)} / {formatIndex(configSteps.length - 1)}
              </p>
              <h1 id="cf-step-title" className="cf-step-title">
                {tx(currentStep.title, lang)}
              </h1>
              <p className="cf-step-lede">{tx(currentStep.description, lang)}</p>
              <GuideNote
                className="cf-guide-note"
                title={t(lang, 'What do I do in this step?', '这一步要做什么？')}
                items={[configStepGuides[currentStep.id]]}
              />

              {currentStep.id === 'window' && (
                <div className="cf-source">
                  <div className="cf-source-copy">
                    <p className="micro">{t(lang, 'Data source', '数据源')}</p>
                    <p
                      className="cf-source-name"
                      title={dataset.source === 'upload' ? dataset.name : undefined}
                    >
                      {dataset.source === 'sample'
                        ? t(lang, 'Synthetic sample', '合成样本')
                        : dataset.name}
                    </p>
                    <p className="cf-source-meta">
                      {t(
                        lang,
                        `${dataset.rows.length} rows · ${dataset.weeks.length} weeks`,
                        `${dataset.rows.length} 行 · ${dataset.weeks.length} 周`,
                      )}
                    </p>
                  </div>
                  <div className="cf-source-actions">
                    <button
                      type="button"
                      className="cf-source-button"
                      onClick={() => setImportOpen(true)}
                    >
                      <UploadSimple size={13} weight="bold" aria-hidden="true" />
                      <span>
                        {dataset.source === 'upload'
                          ? t(lang, 'Replace CSV', '更换 CSV')
                          : t(lang, 'Upload CSV', '上传 CSV')}
                      </span>
                    </button>
                    {dataset.source === 'upload' && (
                      <button
                        type="button"
                        className="cf-source-link"
                        onClick={() => applyDataset(sampleDataset)}
                      >
                        {t(lang, 'Use sample', '使用样本')}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {currentStep.id === 'window' && (
                <fieldset className="cf-options">
                  <legend className="sr-only">{t(lang, 'Choose the weeks to compare', '选择对比时间')}</legend>
                  {windowOptions.map((option) => (
                    <label
                      className={`cf-option${windowOption.id === option.id ? ' is-selected' : ''}`}
                      key={option.id}
                    >
                      <input
                        className="sr-only"
                        type="radio"
                        name="cf-window"
                        value={option.id}
                        checked={windowOption.id === option.id}
                        onChange={() => setWindowId(option.id)}
                      />
                      <span className="cf-option-mark" aria-hidden="true" />
                      <span className="cf-option-copy">
                        <span className="cf-option-label">{tx(option.label, lang)}</span>
                        <span className="cf-option-desc">{tx(option.description, lang)}</span>
                      </span>
                    </label>
                  ))}
                </fieldset>
              )}

              {currentStep.id === 'skills' && (
                <fieldset className="cf-options cf-options--skills">
                  <legend className="sr-only">{t(lang, 'Choose the questions', '选择分析问题')}</legend>
                  {skillChoices.map((choice) => {
                    const checked = selectedSkills.has(choice.id);
                    return (
                      <label
                        className={`cf-option cf-option--skill${checked ? ' is-selected' : ''}`}
                        key={choice.id}
                      >
                        <input
                          className="sr-only"
                          type="checkbox"
                          name="cf-skills"
                          value={choice.id}
                          checked={checked}
                          onChange={() => toggleSkill(choice.id)}
                        />
                        <span
                          className="cf-skill-dot"
                          style={{ background: choice.color.css }}
                          aria-hidden="true"
                        />
                        <span className="cf-option-copy">
                          <span className="cf-option-label">{tx(choice.label, lang)}</span>
                          <span className="cf-option-desc">{tx(choice.description, lang)}</span>
                        </span>
                        <span className="cf-skill-check" aria-hidden="true">
                          {checked && <Check size={12} weight="bold" />}
                        </span>
                      </label>
                    );
                  })}
                </fieldset>
              )}

              {currentStep.id === 'evidence' && (
                <fieldset className="cf-options">
                  <legend className="sr-only">{t(lang, 'Choose evidence depth', '选择证据深度')}</legend>
                  {evidenceOptions.map((option) => (
                    <label
                      className={`cf-option${evidenceId === option.id ? ' is-selected' : ''}`}
                      key={option.id}
                    >
                      <input
                        className="sr-only"
                        type="radio"
                        name="cf-evidence"
                        value={option.id}
                        checked={evidenceId === option.id}
                        onChange={() => setEvidenceId(option.id)}
                      />
                      <span className="cf-option-mark" aria-hidden="true" />
                      <span className="cf-option-copy">
                        <span className="cf-option-label">{tx(option.label, lang)}</span>
                        <span className="cf-option-desc">{tx(option.description, lang)}</span>
                      </span>
                    </label>
                  ))}
                </fieldset>
              )}

              {currentStep.id === 'report' && (
                <fieldset className="cf-options">
                  <legend className="sr-only">{t(lang, 'Choose a report format', '选择报告样式')}</legend>
                  {reportOptions.map((option) => (
                    <label
                      className={`cf-option${reportId === option.id ? ' is-selected' : ''}`}
                      key={option.id}
                    >
                      <input
                        className="sr-only"
                        type="radio"
                        name="cf-report"
                        value={option.id}
                        checked={reportId === option.id}
                        onChange={() => setReportId(option.id)}
                      />
                      <span className="cf-option-mark" aria-hidden="true" />
                      <span className="cf-option-copy">
                        <span className="cf-option-label">{tx(option.label, lang)}</span>
                        <span className="cf-option-desc">{tx(option.description, lang)}</span>
                      </span>
                    </label>
                  ))}
                </fieldset>
              )}
            </div>

            <footer className="cf-footer">
              <div className="cf-footer-copy">
                <span className="cf-footer-count">
                  {formatIndex(step)} <span aria-hidden="true">/</span> {formatIndex(configSteps.length - 1)}
                </span>
                {selectedSkills.size === 0 && (
                  <span className="cf-footer-warning" role="status">
                    {t(lang, 'Select at least one question.', '至少选择 1 个分析问题。')}
                  </span>
                )}
                {submitError && (
                  <span className="cf-submit-error" role="alert">
                    {t(
                      lang,
                      'Re-analysis failed. The current result and these inputs are still here. Check the data and press Re-analyse to retry.',
                      '重新分析失败。原结果和本次输入都未改动，请检查数据后点“重新分析”重试。',
                    )}
                  </span>
                )}
                <a className="cf-cancel-link cf-cancel-link--footer" href="#/workbench">
                  {t(lang, 'Cancel, return to current result', '取消，返回原结果')}
                </a>
              </div>
              <button
                type="button"
                className="cf-next"
                onClick={() => void goNext()}
                disabled={selectedSkills.size === 0 || (uploadLost && dataset.source === 'sample')}
              >
                <span>{step === configSteps.length - 1 ? t(lang, 'Re-analyse', '重新分析') : t(lang, 'Next', '下一步')}</span>
                <span className="cf-next-circle" aria-hidden="true">
                  <ArrowRight size={18} weight="light" />
                </span>
              </button>
            </footer>
          </section>

          <section className="cf-stage" aria-label={t(lang, 'Live evidence artifact', '实时证据体')}>
            <div className="cf-artifact-lens" data-step={step}>
              <div className="cf-artifact-window">
                <EvidenceArtifact
                  step={step}
                  weeks={windowOption.weeks}
                  totalWeeks={dataset.weeks.length}
                  totalRows={dataset.rows.length}
                  datasetKey={dataset.id}
                  selectedSkills={[...selectedSkills]}
                  evidenceMode={evidenceId}
                  reportMode={reportId}
                  reducedMotion={reducedMotion}
                />
                <span className="cf-circle-reveal" key={`circle-${step}`} aria-hidden="true" />
              </div>
              {step === configSteps.length - 1 && (
                <div className="cf-finish glass" key="finish">
                  <div className="cf-finish-head">
                    <span className="micro">{t(lang, 'Request', '请求')}</span>
                    <span className="cf-finish-status">{t(lang, 'Ready', '就绪')}</span>
                  </div>
                  <p className="cf-finish-title">
                    {t(lang, 'Ready for the workbench.', '可以进入工作台了。')}
                  </p>
                  <dl className="cf-finish-grid">
                    <div>
                      <dt>{t(lang, 'Compare time', '对比时间')}</dt>
                      <dd>{tx(windowOption.label, lang)}</dd>
                    </div>
                    <div>
                      <dt>{t(lang, 'Questions', '分析问题')}</dt>
                      <dd>
                        {selectedSkills.size} / {configSkillOrder.length}
                      </dd>
                    </div>
                    <div>
                      <dt>{t(lang, 'Evidence', '证据')}</dt>
                      <dd>{tx(evidenceOption.label, lang)}</dd>
                    </div>
                    <div>
                      <dt>{t(lang, 'Report', '报告')}</dt>
                      <dd>{tx(reportOption.label, lang)}</dd>
                    </div>
                  </dl>
                  <p className="cf-finish-note">
                    {dataset.source === 'sample'
                      ? t(
                          lang,
                          'These choices are computed locally from the fixed sample and opened in the workbench.',
                          '这些选择会在本地针对固定样本计算，并在工作台里打开。',
                        )
                      : t(
                          lang,
                          'These choices are computed locally from your uploaded CSV. Entering the workbench saves this table in this browser.',
                          '这些选择会在本地针对你上传的 CSV 计算；进入工作台后，这张表会保存在这个浏览器里。',
                        )}
                  </p>
                </div>
              )}
            </div>
          </section>

          <aside className="cf-kpi glass" aria-live="polite" aria-atomic="true">
            <div className="cf-kpi-head">
              <span className="cf-live-dot" aria-hidden="true" />
              <span className="micro">{t(lang, 'Live preview', '实时预览')}</span>
            </div>
            <p className={`cf-kpi-value${stepKpi.text ? ' is-text' : ''}`} key={kpiKey}>
              {stepKpi.value}
            </p>
            <p className="cf-kpi-label">{stepKpi.label}</p>
            <p className="cf-kpi-sub">{stepKpi.sub}</p>

            <div className="cf-request">
              <p className="micro">{t(lang, 'Current request', '当前请求')}</p>
              <dl>
                <div>
                  <dt>{t(lang, 'Compare time', '对比时间')}</dt>
                  <dd>{tx(windowOption.label, lang)}</dd>
                </div>
                <div>
                  <dt>{t(lang, 'Questions', '分析问题')}</dt>
                  <dd>
                    {selectedSkills.size > 0
                      ? skillLabels.map((label) => tx(label, lang)).join(' · ')
                      : t(lang, 'None selected', '未选择')}
                  </dd>
                </div>
                <div>
                  <dt>{t(lang, 'Evidence', '证据')}</dt>
                  <dd>{tx(evidenceOption.label, lang)}</dd>
                </div>
                <div>
                  <dt>{t(lang, 'Report', '报告')}</dt>
                  <dd>{tx(reportOption.label, lang)}</dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      </main>
      {importOpen && (
        <DataImportDialog onClose={() => setImportOpen(false)} onApply={applyDataset} />
      )}
    </div>
  );
}
