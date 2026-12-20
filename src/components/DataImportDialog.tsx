import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
} from 'react';
import { Check, FileCsv, UploadSimple, WarningCircle, X } from '@phosphor-icons/react';
import {
  dataFields,
  buildDataset,
  decodeCsvFile,
  inferMapping,
  inspectCsv,
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_ROWS,
  sampleCsvText,
  type CsvDelimiter,
  type CsvTable,
  type DataIssue,
  type DataMapping,
  type Dataset,
  type FieldKey,
} from '../lib/dataset';
import { getWindowOptions } from '../lib/configurator';
import { t, tx, useLanguage } from '../lib/i18n';
import '../styles/data-import.css';

type DataImportDialogProps = {
  onClose: () => void;
  onApply: (dataset: Dataset) => void;
};

const allowedExtensions = ['csv', 'tsv', 'txt'];
function localIssue(en: string, zh: string, code = 'file'): DataIssue {
  return { code, message: { en, zh } };
}

function delimiterName(delimiter: CsvDelimiter) {
  if (delimiter === '\t') return { en: 'tab', zh: '制表符' };
  if (delimiter === ';') return { en: 'semicolon', zh: '分号' };
  if (delimiter === '|') return { en: 'pipe', zh: '竖线' };
  return { en: 'comma', zh: '逗号' };
}

export default function DataImportDialog({ onClose, onApply }: DataImportDialogProps) {
  const { lang } = useLanguage();
  const [fileName, setFileName] = useState('');
  const [table, setTable] = useState<CsvTable | null>(null);
  const [mapping, setMapping] = useState<DataMapping | null>(null);
  const [parseIssues, setParseIssues] = useState<DataIssue[]>([]);
  const [showAllIssues, setShowAllIssues] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const result = useMemo(() => {
    if (!table || !mapping) return null;
    return buildDataset({
      table,
      mapping,
      name: fileName,
      source: 'upload',
    });
  }, [fileName, mapping, table]);

  const issues = [...parseIssues, ...(result?.issues ?? [])];
  const issueCount = parseIssues.length + (result?.issueCount ?? 0);
  const visibleIssues = showAllIssues ? issues.slice(0, 200) : issues.slice(0, 6);
  const hiddenIssues = Math.max(0, issueCount - visibleIssues.length);
  const dataset = result?.dataset ?? null;
  const requiredFields = dataFields.filter((field) => field.required);
  const optionalFields = dataFields.filter((field) => !field.required);
  const mappedRequired = mapping
    ? requiredFields.filter((field) => mapping[field.key] !== null).length
    : 0;
  const mappedOptional = mapping
    ? optionalFields.filter((field) => mapping[field.key] !== null).length
    : 0;
  const availableWindows = dataset ? getWindowOptions(dataset.weeks.length) : [];

  useEffect(() => {
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const frame = window.requestAnimationFrame(() => panelRef.current?.focus());
    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      openerRef.current?.focus();
    };
  }, []);

  useEffect(() => {
    if (table) panelRef.current?.focus();
  }, [parseIssues, table]);

  const loadFile = async (file: File) => {
    if (busy) return;
    setShowAllIssues(false);
    setFileName(file.name);
    setTable(null);
    setMapping(null);
    setParseIssues([]);
    const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
    const mimeAllowed =
      file.type === '' ||
      ['text/csv', 'text/tab-separated-values', 'text/plain'].includes(file.type);
    if (!allowedExtensions.includes(extension) && !mimeAllowed) {
      setParseIssues([
        localIssue(
          'Use a .csv, .tsv or .txt file.',
          '请选择 .csv、.tsv 或 .txt 文件。',
          'wrong-file-type',
        ),
      ]);
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setParseIssues([
        localIssue(
          `The file is too large. Keep it under ${(MAX_UPLOAD_BYTES / 1_000_000).toFixed(0)} MB.`,
          `文件太大。请控制在 ${(MAX_UPLOAD_BYTES / 1_000_000).toFixed(0)} MB 以内。`,
          'too-large',
        ),
      ]);
      return;
    }
    setBusy(true);
    try {
      const buffer = await file.arrayBuffer();
      const text = decodeCsvFile(buffer);
      const inspection = inspectCsv(text);
      setParseIssues(inspection.issues);
      if (inspection.table) {
        setTable(inspection.table);
        setMapping(inferMapping(inspection.table.headers));
      }
    } catch {
      setParseIssues([
        localIssue(
          'This file could not be read. Try exporting it as CSV again.',
          '无法读取这个文件。请重新导出为 CSV 后再试。',
          'read-failed',
        ),
      ]);
    } finally {
      setBusy(false);
    }
  };

  const onFileChange = (file: File | undefined) => {
    if (file) void loadFile(file);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragOver(false);
    onFileChange(event.dataTransfer.files?.[0]);
  };

  const setFieldMapping = (field: FieldKey, column: number | null) => {
    setShowAllIssues(false);
    setMapping((previous) => (previous ? { ...previous, [field]: column } : previous));
  };

  const focusField = (field: FieldKey) => {
    const target = document.getElementById(`di-select-${field}`);
    if (!target) return;
    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
    target.focus({ preventScroll: true });
  };

  const downloadSample = () => {
    const blob = new Blob([sampleCsvText], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'content-growth-weekly-template.csv';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 500);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab') return;
    const panel = panelRef.current;
    if (!panel) return;
    const focusable = Array.from(
      panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), select:not([disabled]), input:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) => element.offsetParent !== null);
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

  const renderMappingField = (field: (typeof dataFields)[number]) => {
    const value = mapping?.[field.key] ?? null;
    const fieldIssue = issues.find((item) => item.field === field.key);
    const labelId = `di-field-${field.key}`;
    return (
      <div
        className={`di-field${fieldIssue ? ' has-issue' : ''}`}
        key={field.key}
      >
        <div className="di-field-head">
          <label id={labelId} htmlFor={`di-select-${field.key}`}>
            {tx(field.label, lang)}
          </label>
          <span className={field.required ? 'di-required' : 'di-optional'}>
            {field.required ? t(lang, 'Required', '必需') : t(lang, 'Optional', '可选')}
          </span>
        </div>
        <select
          id={`di-select-${field.key}`}
          aria-labelledby={labelId}
          aria-invalid={Boolean(fieldIssue)}
          aria-required={field.required}
          value={value === null ? '' : String(value)}
          onChange={(event) =>
            setFieldMapping(field.key, event.target.value === '' ? null : Number(event.target.value))
          }
        >
          <option value="">{t(lang, 'Choose a column…', '选择一列…')}</option>
          {table?.headers.map((header, index) => (
            <option key={`${index}-${header}`} value={index}>
              {header || `${t(lang, 'Column', '列')} ${index + 1}`}
            </option>
          ))}
        </select>
      </div>
    );
  };

  return (
    <div
      className="di-scrim"
      onKeyDown={onKeyDown}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="di-panel paper-scope"
        role="dialog"
        aria-modal="true"
        aria-labelledby="di-title"
        aria-describedby="di-description"
        ref={panelRef}
        tabIndex={-1}
      >
        <header className="di-head">
          <div>
            <p className="micro">{t(lang, 'Data source', '数据源')}</p>
            <h2 id="di-title">{t(lang, 'Bring your own table.', '换上你的表。')}</h2>
            <p id="di-description" className="di-lede">
              {t(
                lang,
                `Import a CSV or TSV, up to ${(MAX_UPLOAD_BYTES / 1_000_000).toFixed(0)} MB and ${MAX_UPLOAD_ROWS.toLocaleString('en-US')} rows. The file stays in this browser and is saved once you enter the workbench.`,
                `导入 CSV 或 TSV，最大 ${(MAX_UPLOAD_BYTES / 1_000_000).toFixed(0)} MB、${MAX_UPLOAD_ROWS.toLocaleString('zh-CN')} 行。文件只留在这个浏览器里，进入工作台后会自动保存。`,
              )}
            </p>
          </div>
          <button
            type="button"
            className="di-close"
            aria-label={t(lang, 'Close data import', '关闭数据导入')}
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="di-body">
          <section className="di-source" aria-labelledby="di-source-title">
            <div className="di-section-head">
              <div>
                <p className="micro">{t(lang, 'File', '文件')}</p>
                <h3 id="di-source-title">{t(lang, 'Choose a table', '选择一张表')}</h3>
              </div>
              <button type="button" className="di-text-button" onClick={downloadSample}>
                {t(lang, 'Download CSV template (with sample data)', '下载 CSV 模板（含示例数据）')}
              </button>
            </div>

            {!table && (
              <div
                className={`di-drop${dragOver ? ' is-dragging' : ''}`}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
              >
                <div className="di-drop-icon" aria-hidden="true">
                  <UploadSimple size={22} />
                </div>
                <div className="di-drop-copy">
                  <p>{t(lang, 'Drop a CSV here.', '把 CSV 拖到这里。')}</p>
                  <span>
                    {t(
                      lang,
                      'The first row is used as the header. Dates are grouped into Monday–Sunday weeks.',
                      '第一行会作为表头。日期按周一到周日归入各周。',
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  className="di-button di-button--ghost"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={busy}
                >
                  <UploadSimple size={14} aria-hidden="true" />
                  {busy ? t(lang, 'Reading…', '读取中…') : t(lang, 'Choose CSV', '选择 CSV')}
                </button>
                <input
                  ref={fileInputRef}
                  className="sr-only"
                  type="file"
                  accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain"
                  tabIndex={-1}
                  onChange={(event) => {
                    onFileChange(event.target.files?.[0]);
                    event.target.value = '';
                  }}
                />
              </div>
            )}

            {table && (
              <div className="di-file">
                <div className="di-file-icon" aria-hidden="true">
                  <FileCsv size={20} />
                </div>
                <div className="di-file-copy">
                  <p>{fileName}</p>
                  <span>
                    {t(
                      lang,
                      `${table.rows.length.toLocaleString('en-US')} rows · ${table.headers.length} columns · ${delimiterName(table.delimiter).en}-separated`,
                      `${table.rows.length.toLocaleString('zh-CN')} 行 · ${table.headers.length} 列 · ${delimiterName(table.delimiter).zh}分隔`,
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  className="di-button di-button--ghost"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={busy}
                >
                  <UploadSimple size={14} aria-hidden="true" />
                  {busy ? t(lang, 'Reading…', '读取中…') : t(lang, 'Replace file', '更换文件')}
                </button>
                <input
                  ref={fileInputRef}
                  className="sr-only"
                  type="file"
                  accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain"
                  tabIndex={-1}
                  onChange={(event) => {
                    onFileChange(event.target.files?.[0]);
                    event.target.value = '';
                  }}
                />
              </div>
            )}
          </section>

          {table && mapping && (
            <section className="di-schema" aria-labelledby="di-schema-title">
              <div className="di-section-head">
                <div>
                  <p className="micro">{t(lang, 'Schema', '字段')}</p>
                  <h3 id="di-schema-title">{t(lang, 'Inferred fields', '已推断的字段')}</h3>
                </div>
                <p className="di-count">
                  {t(
                    lang,
                    `${mappedRequired}/${requiredFields.length} required · ${mappedOptional}/${optionalFields.length} optional`,
                    `必需 ${mappedRequired}/${requiredFields.length} · 可选 ${mappedOptional}/${optionalFields.length}`,
                  )}
                </p>
              </div>
              <p className="di-schema-lede">
                {t(
                  lang,
                  'Headers were matched automatically. Correct any field that was missed.',
                  '表头已经自动匹配。如有遗漏，可以在这里纠正。',
                )}
              </p>
              <div className="di-map-groups">
                <fieldset className="di-map-group">
                  <legend>{t(lang, 'Required', '必需')}</legend>
                  <div className="di-map-grid">
                    {requiredFields.map(renderMappingField)}
                  </div>
                </fieldset>
                <fieldset className="di-map-group">
                  <legend>{t(lang, 'Optional', '可选')}</legend>
                  <div className="di-map-grid di-map-grid--optional">
                    {optionalFields.map(renderMappingField)}
                  </div>
                </fieldset>
              </div>
            </section>
          )}

          {!table && (
            <section className="di-note" aria-label={t(lang, 'Required fields', '需要字段')}>
              <p>
                {t(
                  lang,
                  'Required: date, content type, channel, impressions, reads, leads, spend. Optional: topic, engagements, new follows.',
                  '必需字段：日期、内容类型、渠道、曝光量、阅读量、引流咨询、投放花费。可选字段：话题方向、互动量、新增关注。',
                )}
              </p>
              <p>
                {t(
                  lang,
                  'At least four complete weeks are required for a comparison.',
                  '至少需要 4 个完整周才能做对比。',
                )}
              </p>
            </section>
          )}

          {visibleIssues.length > 0 && (
            <section className="di-issues" role="alert" aria-live="assertive">
              <div className="di-issues-head">
                <WarningCircle size={16} aria-hidden="true" />
                <p>{t(lang, 'Check these before importing', '导入前请检查')}</p>
              </div>
              <ul>
                {visibleIssues.map((item, index) => {
                  const body = (
                    <>
                      <span className="di-issue-text">{tx(item.message, lang)}</span>
                      {item.raw && <span className="di-issue-raw">{item.raw}</span>}
                    </>
                  );
                  return (
                    <li key={`${item.code}-${item.row ?? index}-${index}`}>
                      {item.field ? (
                        <button
                          type="button"
                          className="di-issue"
                          onClick={() => focusField(item.field as FieldKey)}
                          title={t(lang, 'Go to the matching field', '跳到对应的字段')}
                        >
                          {body}
                          <span className="di-issue-jump" aria-hidden="true">→</span>
                        </button>
                      ) : (
                        <span className="di-issue di-issue--static">{body}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
              {(hiddenIssues > 0 || showAllIssues) && (
                <div className="di-issues-foot">
                  {hiddenIssues > 0 && (
                    <p className="di-issues-more">
                      {showAllIssues
                        ? t(
                            lang,
                            `${hiddenIssues} more issues are not listed.`,
                            `另有 ${hiddenIssues} 个问题未列出。`,
                          )
                        : t(lang, `${hiddenIssues} more issues.`, `还有 ${hiddenIssues} 个问题。`)}
                    </p>
                  )}
                  {issues.length > 6 && (
                    <button
                      type="button"
                      className="di-text-button di-issues-toggle"
                      aria-expanded={showAllIssues}
                      onClick={() => setShowAllIssues((value) => !value)}
                    >
                      {showAllIssues ? t(lang, 'Show fewer', '收起') : t(lang, 'Show all issues', '展开全部')}
                    </button>
                  )}
                </div>
              )}
            </section>
          )}

          {dataset && (
            <section className="di-ready" role="status">
              <Check size={15} weight="bold" aria-hidden="true" />
              <div>
                <p>
                  {t(
                    lang,
                    `${dataset.weeks.length} weeks · ${dataset.rows.length.toLocaleString('en-US')} rows ready`,
                    `已就绪：${dataset.weeks.length} 周 · ${dataset.rows.length.toLocaleString('zh-CN')} 行`,
                  )}
                </p>
                <span>
                  {t(
                    lang,
                    `${availableWindows.length} comparison window${availableWindows.length === 1 ? '' : 's'} available.`,
                    `可用 ${availableWindows.length} 种对比口径。`,
                  )}
                </span>
              </div>
            </section>
          )}
        </div>

        <footer className="di-foot">
          <p>
            {t(
              lang,
              'Dates use Monday–Sunday weeks. Rows may contain several dates in the same week.',
              '日期按周一到周日归周。同一周内可以有多天数据。',
            )}
          </p>
          <div className="di-actions">
            <button type="button" className="di-button di-button--ghost" onClick={onClose}>
              {t(lang, 'Cancel', '取消')}
            </button>
            <button
              type="button"
              className="di-button di-button--primary"
              disabled={!dataset}
              onClick={() => {
                if (dataset) onApply(dataset);
              }}
            >
              {t(lang, 'Use this table', '使用这张表')}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
