import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { CaretDown, GearSix, PaperPlaneRight, X } from '@phosphor-icons/react';
import {
  agentProviders,
  AgentError,
  askAgent,
  clearAgentSettings,
  loadAgentSettings,
  saveAgentSettings,
  type AgentSettings,
} from '../lib/agent';
import { t, type Lang } from '../lib/i18n';
import { suggestedQuestions, type AgentAnswer } from '../lib/rule-agent';
import RotatingText from './bits/RotatingText';
import type { ToolContext } from '../lib/tools';
import '../styles/agent.css';

type ChatEntry =
  | { id: number; role: 'user'; text: string }
  | { id: number; role: 'assistant'; answer: AgentAnswer };

type AgentDrawerProps = {
  open: boolean;
  onClose: () => void;
  ctx: ToolContext;
  lang: Lang;
};

const FOCUSABLE =
  'a[href], button:not([disabled]), select:not([disabled]), input:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

function fallbackNote(answer: AgentAnswer, lang: Lang): string {
  if (answer.fallbackReason === 'error') {
    const reason = answer.fallbackDetail?.trim();
    return reason
      ? t(
          lang,
          `The model call failed (${reason}) — answered with the local rule mode.`,
          `模型调用失败（${reason}），已用本地规则模式回答。`,
        )
      : t(
          lang,
          'The model call failed — answered with the local rule mode.',
          '模型调用失败，已用本地规则模式回答。',
        );
  }
  if (answer.fallbackReason === 'no-key') {
    return t(
      lang,
      'No key configured — answered with the local rule mode.',
      '未配置 Key，已用本地规则模式回答。',
    );
  }
  return '';
}

export default function AgentDrawer({ open, onClose, ctx, lang }: AgentDrawerProps) {
  const [messages, setMessages] = useState<ChatEntry[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [settings, setSettings] = useState<AgentSettings>(() => loadAgentSettings());
  const [draft, setDraft] = useState<AgentSettings>(settings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [savedNote, setSavedNote] = useState('');
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const idRef = useRef(0);

  const provider = agentProviders.find((item) => item.id === settings.provider) ?? agentProviders[0];
  const modelReady = !provider.keyRequired || settings.apiKey.trim() !== '';
  const modelName = settings.model.trim() || provider.defaultModel;
  const mode = modelReady ? 'model' : 'rule';
  const badge = modelReady
    ? t(lang, `Model · ${modelName}`, `模型 · ${modelName}`)
    : t(lang, 'Rule mode · no key', '规则模式 · 未配置 Key');

  // Opening moves focus into the drawer; closing cancels any in-flight call
  // and hands focus back to the button that opened it.
  useEffect(() => {
    if (!open) return;
    const active = document.activeElement;
    openerRef.current = active instanceof HTMLElement ? active : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const frame = window.requestAnimationFrame(() =>
      panelRef.current?.focus({ preventScroll: true }),
    );
    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      controllerRef.current?.abort();
      openerRef.current?.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [open, messages, busy]);

  const send = async (preset?: string) => {
    const question = (preset ?? input).trim();
    if (!question || busy) return;
    const history = messages.map((entry) =>
      entry.role === 'user'
        ? { role: 'user' as const, text: entry.text }
        : { role: 'assistant' as const, text: entry.answer.text },
    );
    idRef.current += 1;
    setMessages((previous) => [
      ...previous,
      { id: idRef.current, role: 'user' as const, text: question },
    ]);
    setInput('');
    setBusy(true);
    const controller = new AbortController();
    controllerRef.current = controller;
    try {
      const answer = await askAgent(question, ctx, settings, history, controller.signal);
      idRef.current += 1;
      setMessages((previous) => [
        ...previous,
        { id: idRef.current, role: 'assistant' as const, answer },
      ]);
    } catch (error) {
      // askAgent only throws when the caller aborts; the question stays in the list.
      if (!(error instanceof AgentError && error.code === 'aborted')) {
        // Nothing else is expected here: every other failure already fell back to rules.
      }
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null;
      setBusy(false);
      inputRef.current?.focus();
    }
  };

  const onPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab') return;
    const panel = panelRef.current;
    if (!panel) return;
    const focusable = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (element) => element.offsetParent !== null,
    );
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (!event.shiftKey && (active === last || active === panel)) {
      event.preventDefault();
      first.focus();
    } else if (event.shiftKey && (active === first || active === panel)) {
      event.preventDefault();
      last.focus();
    }
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    void send();
  };

  const patchDraft = (patch: Partial<AgentSettings>) => {
    setDraft((previous) => ({ ...previous, ...patch }));
    setSavedNote('');
  };

  const onProviderChange = (id: string) => {
    const next = agentProviders.find((item) => item.id === id) ?? agentProviders[0];
    setDraft((previous) => ({
      ...previous,
      provider: next.id,
      baseUrl: next.baseUrl,
      model: next.defaultModel,
    }));
    setSavedNote('');
  };

  const applySettings = () => {
    const next: AgentSettings = {
      provider: draft.provider,
      baseUrl: draft.baseUrl.trim(),
      model: draft.model.trim(),
      apiKey: draft.apiKey.trim(),
    };
    saveAgentSettings(next);
    setSettings(next);
    setDraft(next);
    setSavedNote(t(lang, 'Saved in this browser.', '已保存在本机浏览器。'));
  };

  const clearKey = () => {
    const next: AgentSettings = { ...draft, apiKey: '' };
    clearAgentSettings();
    saveAgentSettings(next);
    setDraft(next);
    setSettings(next);
    setSavedNote(t(lang, 'Key cleared — back to rule mode.', '已清除 Key，回到规则模式。'));
  };

  if (!open) return null;

  return (
    <div className="agent-root" data-agent-root>
      <div className="agent-scrim" data-agent-scrim onClick={onClose} aria-hidden="true" />
      <div
        className="agent-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="agent-title"
        ref={panelRef}
        tabIndex={-1}
        onKeyDown={onPanelKeyDown}
      >
        <header className="agent-head">
          <div className="agent-head-titles">
            <h2 id="agent-title" className="agent-title">
              {t(lang, 'Corollary assistant', '明析助手')}
            </h2>
            <span className="agent-mode" data-agent-mode={mode}>
              {badge}
            </span>
          </div>
          <div className="agent-head-actions">
            <button
              type="button"
              className="agent-icon-button"
              data-agent-settings-toggle
              aria-expanded={settingsOpen}
              aria-controls="agent-settings"
              aria-label={t(lang, 'Assistant settings', '助手设置')}
              onClick={() => setSettingsOpen((value) => !value)}
            >
              <CaretDown
                size={14}
                className={`agent-caret${settingsOpen ? ' is-open' : ''}`}
                aria-hidden="true"
              />
              <GearSix size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="agent-icon-button"
              data-agent-close
              aria-label={t(lang, 'Close assistant', '关闭助手')}
              onClick={onClose}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </header>

        {settingsOpen && (
          <section
            className="agent-settings"
            id="agent-settings"
            data-agent-settings
            aria-label={t(lang, 'Model settings', '模型设置')}
          >
            <p className="agent-settings-note">
              {t(
                lang,
                'The key stays in this browser and is never uploaded anywhere else; requests go straight from your browser to the endpoint you choose. Leave it empty, or if the call fails, answers switch to the local rule mode.',
                'Key 只保存在本机浏览器，不会上传到任何服务器；请求直接从浏览器发往你选择的端点。留空或调用失败时自动使用规则模式。',
              )}
            </p>
            <label className="agent-field">
              <span>{t(lang, 'Provider', '服务商')}</span>
              <select
                data-agent-provider
                value={draft.provider}
                onChange={(event) => onProviderChange(event.target.value)}
              >
                {agentProviders.map((item) => (
                  <option key={item.id} value={item.id}>
                    {lang === 'zh' ? item.labelZh : item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="agent-field">
              <span>Base URL</span>
              <input
                data-agent-base-url
                type="url"
                spellCheck={false}
                autoComplete="off"
                value={draft.baseUrl}
                onChange={(event) => patchDraft({ baseUrl: event.target.value })}
              />
            </label>
            <label className="agent-field">
              <span>{t(lang, 'Model', '模型')}</span>
              <input
                data-agent-model
                type="text"
                spellCheck={false}
                autoComplete="off"
                value={draft.model}
                onChange={(event) => patchDraft({ model: event.target.value })}
              />
            </label>
            <label className="agent-field">
              <span>API Key</span>
              <input
                data-agent-api-key
                type="password"
                autoComplete="off"
                spellCheck={false}
                value={draft.apiKey}
                placeholder={
                  provider.keyRequired
                    ? t(lang, 'Paste your key', '粘贴你的 Key')
                    : t(lang, 'Not needed for local Ollama', '本地 Ollama 可不填')
                }
                onChange={(event) => patchDraft({ apiKey: event.target.value })}
              />
            </label>
            <div className="agent-settings-actions">
              <button
                type="button"
                className="agent-button agent-button--primary"
                data-agent-save
                onClick={applySettings}
              >
                {t(lang, 'Save', '保存')}
              </button>
              <button type="button" className="agent-button" data-agent-clear onClick={clearKey}>
                {t(lang, 'Clear key', '清除 Key')}
              </button>
              {savedNote && (
                <span className="agent-saved" role="status">
                  {savedNote}
                </span>
              )}
            </div>
          </section>
        )}

        <div
          className="agent-messages"
          ref={listRef}
          aria-live="polite"
          data-agent-messages
        >
          {messages.length === 0 && (
            <div className="agent-empty">
              <p className="agent-empty-title">
                {t(lang, 'Ask the table a question.', '就这张表问一句。')}
              </p>
              <p className="agent-empty-note">
                {t(
                  lang,
                  'Answers come only from the read-only checks already on this page: totals, breakdowns, unusual weeks and the current findings. Nothing leaves the browser unless you configure a model key.',
                  '回答只来自页面上的只读分析：总览、拆分、异常周和已有结论。除非你配置了模型 Key，否则任何内容都不会离开浏览器。',
                )}
              </p>
              <p className="agent-empty-hint">
                <span className="agent-empty-hint-label">{t(lang, 'Try asking', '可以问我')}</span>
                <RotatingText
                  texts={suggestedQuestions(lang)}
                  rotationInterval={2800}
                  highlight
                  effect="slide"
                  className="agent-empty-rotate"
                />
              </p>
              <div className="agent-chips">
                {suggestedQuestions(lang).map((question) => (
                  <button
                    key={question}
                    type="button"
                    className="agent-chip"
                    onClick={() => void send(question)}
                  >
                    {question}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((entry) =>
            entry.role === 'user' ? (
              <div
                key={entry.id}
                className="agent-msg agent-msg--user"
                data-agent-message
                data-agent-role="user"
              >
                <p>{entry.text}</p>
              </div>
            ) : (
              <div
                key={entry.id}
                className="agent-msg agent-msg--assistant"
                data-agent-message
                data-agent-role="assistant"
              >
                <p className="agent-answer-text">{entry.answer.text}</p>
                {entry.answer.fallbackReason && (
                  <p
                    className="agent-fallback"
                    data-agent-fallback={entry.answer.fallbackReason}
                  >
                    {fallbackNote(entry.answer, lang)}
                  </p>
                )}
                {entry.answer.receipts.length > 0 && (
                  <details className="agent-receipts" data-agent-receipts>
                    <summary>
                      {t(
                        lang,
                        `Evidence · ${entry.answer.receipts.length}`,
                        `依据 · ${entry.answer.receipts.length} 条`,
                      )}
                    </summary>
                    <ul>
                      {entry.answer.receipts.map((receipt, index) => (
                        <li key={`${entry.id}-${receipt.tool}-${index}`}>
                          <code className="agent-receipt-tool">{receipt.tool}</code>
                          <p className="agent-receipt-summary">{receipt.summary}</p>
                          <code className="agent-receipt-args">
                            {JSON.stringify(receipt.args)}
                          </code>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            ),
          )}
          {busy && (
            <p className="agent-pending" role="status">
              {t(lang, 'Checking the table…', '正在查表…')}
            </p>
          )}
        </div>

        <form
          className="agent-compose"
          onSubmit={(event) => {
            event.preventDefault();
            void send();
          }}
        >
          <textarea
            id="agent-input"
            className="agent-input"
            data-agent-input
            ref={inputRef}
            rows={2}
            value={input}
            aria-label={t(lang, 'Ask a question about this table', '就这张表问一个问题')}
            placeholder={t(
              lang,
              'Ask about a week, a channel or a metric…',
              '问问哪一周、哪个渠道或某个指标…',
            )}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={onInputKeyDown}
          />
          <button
            type="submit"
            className="agent-send"
            data-agent-send
            disabled={busy || input.trim() === ''}
            aria-busy={busy ? true : undefined}
          >
            <PaperPlaneRight size={16} aria-hidden="true" />
            <span>{busy ? t(lang, 'Querying…', '查询中…') : t(lang, 'Send', '发送')}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
