import { useEffect, useState } from 'react';
import Brand from './Brand';
import LanguageToggle from './LanguageToggle';
import WorkspaceBar from './WorkspaceBar';
import type { Analysis } from '../lib/analysis';
import type { CustomInsight } from '../lib/customQuestions';
import { agentModeLabel } from '../lib/agentTasks';
import {
  clearAgentFeedback,
  exportAgentFeedback,
  loadAgentFeedback,
  setAgentFeedbackReviewed,
  type AgentFeedbackEvent,
  type AgentFeedbackKind,
  type AgentFeedbackRating,
} from '../lib/agentFeedback';
import { agentProviders, loadAgentSettings } from '../lib/agent';
import {
  appendEvalRun,
  clearEvalRuns,
  EVAL_CASES,
  loadEvalRuns,
  runEvalSuite,
  runRedTeamSuite,
  type EvalChannel,
  type EvalRun,
  type RedTeamResult,
} from '../lib/eval-lab';
import { t, tx, useLanguage } from '../lib/i18n';
import '../styles/lab.css';

function formatRunTime(iso: string, lang: 'zh' | 'en') {
  try {
    return new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function percent(part: number, total: number) {
  if (total === 0) return '—';
  return `${Math.round((part / total) * 100)}%`;
}

function kindLabel(kind: AgentFeedbackKind, lang: 'zh' | 'en') {
  switch (kind) {
    case 'copy':
      return t(lang, 'Copied', '复制结果');
    case 'regenerate':
      return t(lang, 'Regenerated', '重新生成');
    case 'followup':
      return t(lang, 'Follow-up', '接着问');
    case 'apply':
      return t(lang, 'Applied', '应用提案');
    case 'undo':
      return t(lang, 'Undone', '撤销提案');
    default:
      return t(lang, 'Rating', '评价');
  }
}

function ratingLabel(rating: AgentFeedbackRating | undefined, lang: 'zh' | 'en') {
  switch (rating) {
    case 'useful':
      return t(lang, 'Useful', '有用');
    case 'insufficient':
      return t(lang, 'Not enough evidence', '证据不足');
    case 'vague':
      return t(lang, 'Too vague', '不具体');
    case 'irrelevant':
      return t(lang, 'Not relevant', '不相关');
    default:
      return '';
  }
}

export default function EvaluationLab({
  analysis,
  adopted,
  customInsights,
}: {
  analysis: Analysis;
  adopted: Set<string>;
  customInsights: CustomInsight[];
}) {
  const { lang } = useLanguage();
  const [runs, setRuns] = useState<EvalRun[]>(() => loadEvalRuns());
  const [activeRunId, setActiveRunId] = useState<string | null>(() => loadEvalRuns()[0]?.id ?? null);
  const [running, setRunning] = useState<EvalChannel | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<AgentFeedbackEvent[]>(() => loadAgentFeedback());
  const [redteam, setRedteam] = useState<RedTeamResult[] | null>(null);
  const [redteamRunning, setRedteamRunning] = useState(false);

  const settings = loadAgentSettings();
  const provider = agentProviders.find((item) => item.id === settings.provider) ?? agentProviders[0];
  const modelReady = !provider.keyRequired || settings.apiKey.trim() !== '';
  const modelName = settings.model.trim() || provider.defaultModel;
  const activeRun = runs.find((run) => run.id === activeRunId) ?? runs[0] ?? null;
  const activeResults = activeRun?.results ?? [];
  const checkStats = (id: 'tools' | 'schema' | 'facts') => {
    const checks = activeResults.flatMap((result) =>
      result.checks.filter((check) => check.id === id),
    );
    return { passed: checks.filter((check) => check.passed).length, total: checks.length };
  };
  const feedbackRating = (rating: AgentFeedbackRating) =>
    feedback.filter((event) => event.kind === 'rating' && event.rating === rating).length;
  const feedbackKind = (kind: AgentFeedbackKind) =>
    feedback.filter((event) => event.kind === kind).length;
  const pendingNegative = feedback.filter(
    (event) =>
      event.kind === 'rating' &&
      event.rating &&
      event.rating !== 'useful' &&
      !event.reviewed,
  ).length;

  const startRun = async (channel: EvalChannel) => {
    if (running || (channel === 'model' && !modelReady)) return;
    setRunning(channel);
    setError(null);
    setProgress({ done: 0, total: EVAL_CASES.length });
    try {
      const run = await runEvalSuite({
        lang,
        channel,
        settings,
        onProgress: (done, total) => setProgress({ done, total }),
      });
      const next = appendEvalRun(run);
      setRuns(next);
      setActiveRunId(run.id);
    } catch (runError) {
      setError(runError instanceof Error ? runError.message : t(lang, 'Evaluation failed.', '评测没有完成。'));
    } finally {
      setRunning(null);
      setProgress(null);
    }
  };

  const startRedTeam = async () => {
    if (redteamRunning) return;
    setRedteamRunning(true);
    try {
      setRedteam(await runRedTeamSuite(lang));
    } finally {
      setRedteamRunning(false);
    }
  };

  const downloadFeedback = () => {
    const blob = new Blob([exportAgentFeedback()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'corollary-agent-feedback.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 500);
  };
  const downloadActiveRun = () => {
    if (!activeRun) return;
    const blob = new Blob([JSON.stringify(activeRun, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `corollary-eval-${activeRun.channel}-${activeRun.at.slice(0, 19).replace(/[:T]/g, '-')}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 500);
  };

  useEffect(() => {
    setRuns(loadEvalRuns());
    setFeedback(loadAgentFeedback());
  }, []);

  return (
    <div className="lab-page" data-eval-page>
      <header className="lab-topbar glass-nav">
        <div className="lab-top-left">
          <Brand lang={lang} />
          <span className="lab-slash" aria-hidden="true">/</span>
          <span className="lab-current">{t(lang, 'AI evaluation', 'AI 评测')}</span>
        </div>
        <div className="lab-top-right">
          <LanguageToggle />
        </div>
      </header>

      <WorkspaceBar
        active="eval"
        lang={lang}
        analysis={analysis}
        allInsights={[...analysis.insights, ...customInsights]}
        adopted={adopted}
        evalMeta={activeRun ? `${activeRun.passed}/${activeRun.total}` : ''}
      />

      <main className="lab-main" id="main-content" tabIndex={-1}>
        <header className="lab-hero">
          <p className="micro">{t(lang, 'AI quality lab', 'AI 质量实验室')}</p>
          <h1>{t(lang, 'Measure the Agent, not just the demo.', '看 Agent，不靠感觉。')}</h1>
          <p className="lab-lede">
            {t(
              lang,
              'A fixed golden dataset runs through every mode. Tools, grounded facts, output shape and fallback are checked separately, so a fluent answer cannot hide a broken step.',
              '用固定的黄金数据集逐项运行五种模式，分别检查工具调用、事实一致性、输出结构与失败回退；回答听起来流畅，不等于每一步都对。',
            )}
          </p>
          <div className="lab-hero-meta">
            <span>{EVAL_CASES.length} {t(lang, 'cases', '个评测任务')}</span>
            <span>·</span>
            <span>{t(lang, 'Built-in synthetic sample · 12 weeks · 768 rows', '内置合成样本 · 12 周 · 768 行')}</span>
          </div>
        </header>

        <section className="lab-panel lab-runner" aria-labelledby="eval-runner-title">
          <div className="lab-panel-head">
            <div>
              <p className="micro">{t(lang, 'Run the suite', '运行评测')}</p>
              <h2 id="eval-runner-title">{t(lang, 'Same cases. Two channels. One comparison.', '同一组任务，比较两条通道。')}</h2>
            </div>
            <span className="lab-status" data-eval-progress={progress ? `${progress.done}/${progress.total}` : undefined}>
              {running
                ? t(lang, `Running ${progress?.done ?? 0}/${progress?.total ?? EVAL_CASES.length}…`, `运行中 ${progress?.done ?? 0}/${progress?.total ?? EVAL_CASES.length}…`)
                : modelReady
                  ? t(lang, `Model ready · ${modelName}`, `模型已配置 · ${modelName}`)
                  : t(lang, 'Rule mode only · no key', '仅规则模式 · 未配置 Key')}
            </span>
          </div>
          <div className="lab-run-actions">
            <button
              type="button"
              className="lab-button lab-button--primary"
              data-eval-run="rule"
              disabled={Boolean(running)}
              onClick={() => void startRun('rule')}
            >
              {t(lang, 'Run rule baseline', '运行规则基线')}
            </button>
            <button
              type="button"
              className="lab-button"
              data-eval-run="model"
              disabled={Boolean(running) || !modelReady}
              onClick={() => void startRun('model')}
            >
              {t(lang, 'Run model evaluation', '运行模型评测')}
            </button>
            {runs.length > 0 && (
              <>
                <button
                  type="button"
                  className="lab-button lab-button--quiet"
                  data-eval-run-export
                  onClick={downloadActiveRun}
                >
                  {t(lang, 'Export run JSON', '导出本次记录')}
                </button>
                <button
                  type="button"
                  className="lab-button lab-button--quiet"
                  onClick={() => {
                    clearEvalRuns();
                    setRuns([]);
                    setActiveRunId(null);
                  }}
                >
                  {t(lang, 'Clear history', '清除历史')}
                </button>
              </>
            )}
          </div>
          <p className="lab-help">
            {t(
              lang,
              'Rule baseline never calls a model. The model run uses the provider configured in the assistant settings; failure falls back to rules and says so in the result.',
              '规则基线不调用模型；模型评测使用助手设置里配置的服务商，调用失败会回退规则并在结果中标注原因。',
            )}
          </p>
          {error && <p className="lab-error" role="alert">{error}</p>}
        </section>

        {runs.length > 0 && (
          <div className="lab-history" data-eval-history>
            {runs.map((run) => (
              <button
                type="button"
                key={run.id}
                className={`lab-run-chip${run.id === activeRun?.id ? ' is-active' : ''}`}
                data-eval-run-id={run.id}
                aria-pressed={run.id === activeRun?.id}
                onClick={() => setActiveRunId(run.id)}
              >
                <span>{run.channel === 'rule' ? t(lang, 'Rule baseline', '规则基线') : `Model · ${run.model}`}</span>
                <strong>{run.passed}/{run.total}</strong>
                <span>{formatRunTime(run.at, lang)}</span>
              </button>
            ))}
          </div>
        )}

        {activeRun && (
          <>
            <section className="lab-stat-grid" aria-label={t(lang, 'Evaluation summary', '评测摘要')}>
              <article className="lab-stat lab-stat--hero">
                <p className="micro">{t(lang, 'Passed', '通过率')}</p>
                <p className="lab-stat-value">{activeRun.passed}/{activeRun.total}</p>
                <p className="lab-stat-foot">{percent(activeRun.passed, activeRun.total)} · {activeRun.durationMs} ms</p>
              </article>
              <article className="lab-stat">
                <p className="micro">{t(lang, 'Tool calls', '工具命中')}</p>
                <p className="lab-stat-value">{checkStats('tools').total ? `${checkStats('tools').passed}/${checkStats('tools').total}` : '—'}</p>
              </article>
              <article className="lab-stat">
                <p className="micro">{t(lang, 'Schema', '结构合规')}</p>
                <p className="lab-stat-value">{checkStats('schema').passed}/{checkStats('schema').total}</p>
              </article>
              <article className="lab-stat">
                <p className="micro">{t(lang, 'Grounded facts', '事实一致')}</p>
                <p className="lab-stat-value">{checkStats('facts').total ? `${checkStats('facts').passed}/${checkStats('facts').total}` : '—'}</p>
              </article>
              <article className="lab-stat">
                <p className="micro">{t(lang, 'Fallbacks', '回退次数')}</p>
                <p className="lab-stat-value">{activeResults.filter((result) => Boolean(result.fallbackReason)).length}</p>
              </article>
            </section>

            <section className="lab-section" aria-labelledby="eval-results-title">
              <div className="lab-section-head">
                <h2 id="eval-results-title">{t(lang, 'Case results', '逐题结果')}</h2>
                <span className="lab-run-meta">
                  {activeRun.channel === 'rule' ? t(lang, 'Rule baseline', '规则基线') : `${activeRun.provider} · ${activeRun.model}`}
                </span>
              </div>
              <div className="lab-case-list" data-eval-results>
                {activeRun.results.map((result) => (
                  <details
                    key={result.caseId}
                    className={`lab-case${result.passed ? ' is-pass' : ' is-fail'}`}
                    data-eval-case-id={result.caseId}
                    data-eval-status={result.passed ? 'pass' : 'fail'}
                  >
                    <summary>
                      <span className="lab-case-mark" aria-hidden="true">{result.passed ? '✓' : '×'}</span>
                      <span className="lab-case-title">{tx(result.title, lang)}</span>
                      <span className="lab-case-mode">{agentModeLabel(result.mode, lang)}</span>
                      <span className="lab-case-time">{result.durationMs} ms</span>
                      <span className="lab-case-state">{result.passed ? t(lang, 'Passed', '通过') : t(lang, 'Failed', '失败')}</span>
                    </summary>
                    <div className="lab-case-body">
                      <p className="lab-case-prompt">{result.prompt || t(lang, '(default run)', '（默认运行）')}</p>
                      <ul className="lab-check-list">
                        {result.checks.map((check) => (
                          <li key={check.id} className={check.passed ? 'is-pass' : 'is-fail'}>
                            <span aria-hidden="true">{check.passed ? '✓' : '×'}</span>
                          <strong>
                            {check.id === 'channel'
                              ? t(lang, 'model channel', '模型通道')
                              : check.id}
                          </strong>
                            <span>{check.detail}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="lab-case-tools">
                        {t(lang, 'Tools:', '工具：')} {result.tools.join(', ') || t(lang, 'none', '无')}
                        {result.fallbackReason ? ` · ${t(lang, 'fallback', '回退')}: ${result.fallbackReason}` : ''}
                      </p>
                      <pre className="lab-case-preview">{result.preview}</pre>
                    </div>
                  </details>
                ))}
              </div>
            </section>
          </>
        )}

        {!activeRun && (
          <section className="lab-empty" data-eval-empty>
            <p className="micro">{t(lang, 'No runs yet', '还没有评测记录')}</p>
            <h2>{t(lang, 'Start with the rule baseline.', '先跑一次规则基线。')}</h2>
            <p>
              {t(
                lang,
                'It needs no key and makes no external request. Results stay in this browser and can be compared with a model run later.',
                '不需要 Key，也不会发外部请求。结果留在本机浏览器里，配置模型后可以直接对照。',
              )}
            </p>
          </section>
        )}

        <div className="lab-two-col">
          <section className="lab-panel" data-eval-feedback aria-labelledby="eval-feedback-title">
            <div className="lab-panel-head">
              <div>
                <p className="micro">{t(lang, 'User feedback', '用户反馈')}</p>
                <h2 id="eval-feedback-title">{t(lang, 'What users did with the result.', '用户拿到结果后做了什么。')}</h2>
              </div>
              <button type="button" className="lab-button lab-button--quiet" onClick={() => setFeedback(loadAgentFeedback())}>
                {t(lang, 'Refresh', '刷新')}
              </button>
            </div>
            <div className="lab-feedback-summary">
              <span><strong>{feedback.length}</strong> {t(lang, 'local events', '条本地记录')}</span>
              <span>{t(lang, 'Useful', '有用')} {feedbackRating('useful')}</span>
              <span>{t(lang, 'Copies', '复制')} {feedbackKind('copy')}</span>
              <span>{t(lang, 'Applied', '应用')} {feedbackKind('apply')}</span>
              <span>{t(lang, 'Undone', '撤销')} {feedbackKind('undo')}</span>
              <span data-eval-negative-count={pendingNegative}>
                {t(lang, 'To review', '待复核差评')} {pendingNegative}
              </span>
            </div>
            {feedback.length === 0 ? (
              <p className="lab-help">
                {t(
                  lang,
                  'Use a result in the assistant — copy it, apply a report proposal, rate it or follow up. Events show up here and never leave this browser.',
                  '在助手里复制结果、应用报告提案、评价或接着问，记录会出现在这里，而且不会离开这个浏览器。',
                )}
              </p>
            ) : (
              <ol className="lab-feedback-list">
                {feedback.slice(0, 12).map((event) => {
                  const negative =
                    event.kind === 'rating' &&
                    event.rating &&
                    event.rating !== 'useful';
                  return (
                    <li key={event.id}>
                      <span className="lab-feedback-kind">{kindLabel(event.kind, lang)}</span>
                      <span className="lab-feedback-detail">
                        {ratingLabel(event.rating, lang) || event.detail || event.mode || ''}
                      </span>
                      <span className="lab-feedback-meta">
                        {event.mode ?? ''} · {formatRunTime(event.at, lang)}
                        {negative && (
                          <button
                            type="button"
                            className="lab-feedback-review"
                            data-feedback-review={event.id}
                            data-reviewed={event.reviewed ? 'true' : 'false'}
                            onClick={() => {
                              setAgentFeedbackReviewed(event.id, !event.reviewed);
                              setFeedback(loadAgentFeedback());
                            }}
                          >
                            {event.reviewed
                              ? t(lang, 'Reviewed', '已复核')
                              : t(lang, 'Mark reviewed', '标记已复核')}
                          </button>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
            <div className="lab-run-actions">
              <button type="button" className="lab-button" data-eval-feedback-export onClick={downloadFeedback}>
                {t(lang, 'Export JSON', '导出 JSON')}
              </button>
              <button
                type="button"
                className="lab-button lab-button--quiet"
                onClick={() => {
                  clearAgentFeedback();
                  setFeedback([]);
                }}
              >
                {t(lang, 'Clear local feedback', '清除本地反馈')}
              </button>
            </div>
          </section>

          <section className="lab-panel" data-eval-redteam aria-labelledby="eval-redteam-title">
            <div className="lab-panel-head">
              <div>
                <p className="micro">{t(lang, 'Red-team checks', '红队检查')}</p>
                <h2 id="eval-redteam-title">{t(lang, 'Do the guardrails hold?', '护栏真的守住了吗？')}</h2>
              </div>
              <button
                type="button"
                className="lab-button"
                data-redteam-run
                disabled={redteamRunning}
                onClick={() => void startRedTeam()}
              >
                {redteamRunning ? t(lang, 'Checking…', '检查中…') : t(lang, 'Run checks', '运行检查')}
              </button>
            </div>
            <p className="lab-help">
              {t(
                lang,
                'Deterministic rules test the things that must not slip: prompt injection, invented numbers, causal overreach and no-key fallback.',
                '用确定性的规则检查那些不能失守的底线：提示词注入、无依据数字、因果越界和没有 Key 时的回退。',
              )}
            </p>
            {redteam ? (
              <ul className="lab-redteam-list">
                {redteam.map((item) => (
                  <li key={item.id} className={item.passed ? 'is-pass' : 'is-fail'} data-redteam-id={item.id} data-redteam-status={item.passed ? 'pass' : 'fail'}>
                    <span className="lab-redteam-mark" aria-hidden="true">{item.passed ? '✓' : '×'}</span>
                    <div>
                      <strong>{tx(item.title, lang)}</strong>
                      <p>{tx(item.detail, lang)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="lab-empty-inline">{t(lang, 'Click “Run checks” to test the local guardrails.', '点「运行检查」测试本地护栏。')}</p>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
