import type { Bi } from './i18n';
import { dataset as sampleDatasetMeta } from './sample';
import sampleCsvText from '../../data/content-growth-weekly.csv?raw';

export type DatasetSource = 'sample' | 'upload';

export type FieldKey =
  | 'date'
  | 'contentType'
  | 'channel'
  | 'topic'
  | 'impressions'
  | 'reads'
  | 'engagements'
  | 'followers'
  | 'leads'
  | 'spend';

export type DataMapping = Record<FieldKey, number | null>;

export type DataRow = {
  date: string;
  week: number;
  contentType: string;
  channel: string;
  topic: string;
  impressions: number;
  reads: number;
  engagements: number;
  followers: number;
  leads: number;
  spend: number;
};

export type Dataset = {
  id: string;
  source: DatasetSource;
  name: string;
  title: Bi;
  rows: DataRow[];
  weeks: string[];
  columns: string[];
  fieldCount: number;
  dimensions: number;
  measures: number;
  hasEngagements: boolean;
  mapping: DataMapping;
};

export type DataIssue = {
  code: string;
  field?: FieldKey;
  row?: number;
  /** Row or cell excerpt, shown under the message so the reader can find it. */
  raw?: string;
  message: Bi;
};

export type CsvDelimiter = ',' | ';' | '\t' | '|';

export type CsvTable = {
  headers: string[];
  rows: string[][];
  delimiter: CsvDelimiter;
};

export type DataField = {
  key: FieldKey;
  label: Bi;
  required: boolean;
  aliases: string[];
};

export const MAX_UPLOAD_BYTES = 4_000_000;
export const MAX_UPLOAD_ROWS = 20_000;
export const MAX_WEEKS = 104;
export const MAX_CONTENT_TYPES = 8;
export const MAX_CHANNELS = 8;
export const MAX_TOPICS = 50;
export const MIN_WEEKS = 4;

export const dataFields: DataField[] = [
  {
    key: 'date',
    label: { en: 'Date', zh: '日期' },
    required: true,
    aliases: ['日期', 'date', 'week', '周', '周期'],
  },
  {
    key: 'contentType',
    label: { en: 'Content type', zh: '内容类型' },
    required: true,
    aliases: ['内容类型', '内容形式', '内容格式', 'content type', 'contenttype', 'format', 'type'],
  },
  {
    key: 'channel',
    label: { en: 'Channel', zh: '渠道' },
    required: true,
    aliases: ['渠道', '来源', 'channel', 'source'],
  },
  {
    key: 'topic',
    label: { en: 'Topic', zh: '话题方向' },
    required: false,
    aliases: ['话题方向', '话题', '主题', '方向', 'topic', 'theme'],
  },
  {
    key: 'impressions',
    label: { en: 'Impressions', zh: '曝光量' },
    required: true,
    aliases: ['曝光量', '曝光', '展示量', 'impressions', 'impression', 'imp'],
  },
  {
    key: 'reads',
    label: { en: 'Reads', zh: '阅读量' },
    required: true,
    aliases: ['阅读量', '阅读', 'reads', 'read', 'pageviews'],
  },
  {
    key: 'engagements',
    label: { en: 'Engagements', zh: '互动量' },
    required: false,
    aliases: ['互动量', '互动', '互动数', 'engagements', 'engagement', 'interactions'],
  },
  {
    key: 'followers',
    label: { en: 'New follows', zh: '新增关注' },
    required: false,
    aliases: ['新增关注', '新增关注量', '新增粉丝', 'new follows', 'newfollows', 'followers', 'follows'],
  },
  {
    key: 'leads',
    label: { en: 'Leads', zh: '引流咨询' },
    required: true,
    aliases: ['引流咨询', '咨询量', '咨询', 'leads', 'lead', 'inquiries', 'enquiries', 'conversions'],
  },
  {
    key: 'spend',
    label: { en: 'Spend', zh: '投放花费' },
    required: true,
    aliases: ['投放花费', '花费', '投放', '广告花费', 'spend', 'cost', 'adspend', 'mediaspend'],
  },
];

const currencyPattern = /^[¥￥$€£]\s*/;
const delimiterCandidates: CsvDelimiter[] = [',', ';', '\t', '|'];
let uploadSequence = 0;

function normalizeName(value: string) {
  return value
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[\s_\-./\\]+/g, '');
}

function detectDelimiter(source: string): CsvDelimiter {
  const lines = source
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '')
    .slice(0, 5);
  const counts = new Map<CsvDelimiter, number>(delimiterCandidates.map((delimiter) => [delimiter, 0]));
  for (const line of lines) {
    let quoted = false;
    for (const character of line) {
      if (character === '"') {
        quoted = !quoted;
        continue;
      }
      if (quoted) continue;
      if (counts.has(character as CsvDelimiter)) {
        counts.set(character as CsvDelimiter, (counts.get(character as CsvDelimiter) ?? 0) + 1);
      }
    }
  }
  let best: CsvDelimiter = ',';
  let bestCount = 0;
  for (const delimiter of delimiterCandidates) {
    const count = counts.get(delimiter) ?? 0;
    if (count > bestCount) {
      best = delimiter;
      bestCount = count;
    }
  }
  return best;
}

function parseDelimited(source: string, delimiter: CsvDelimiter): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (quoted) {
      if (character === '"') {
        if (source[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        field += character;
      }
      continue;
    }
    if (character === '"') {
      quoted = true;
    } else if (character === delimiter) {
      row.push(field);
      field = '';
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && source[index + 1] === '\n') index += 1;
      row.push(field);
      field = '';
      if (row.some((cell) => cell.trim() !== '')) rows.push(row);
      row = [];
    } else {
      field += character;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    if (row.some((cell) => cell.trim() !== '')) rows.push(row);
  }
  return rows;
}

function issue(
  code: string,
  en: string,
  zh: string,
  context: { field?: FieldKey; row?: number; raw?: string } = {},
): DataIssue {
  return { code, message: { en, zh }, ...context };
}

export function inspectCsv(text: string): { table: CsvTable | null; issues: DataIssue[] } {
  const source = text.replace(/^\uFEFF/, '');
  if (!source.trim()) {
    return {
      table: null,
      issues: [issue('empty-file', 'The file is empty.', '文件是空的。')],
    };
  }
  const delimiter = detectDelimiter(source);
  const parsed = parseDelimited(source, delimiter);
  if (parsed.length === 0) {
    return {
      table: null,
      issues: [issue('empty-file', 'The file has no readable rows.', '文件里没有可读取的行。')],
    };
  }
  const headers = parsed[0].map((cell) => cell.trim());
  const rows = parsed.slice(1);
  if (!headers.some(Boolean)) {
    return {
      table: null,
      issues: [issue('missing-header', 'The first row needs column names.', '第一行需要是字段名。')],
    };
  }
  if (rows.length === 0) {
    return {
      table: null,
      issues: [issue('no-rows', 'The CSV has a header but no data rows.', 'CSV 只有表头，没有数据行。')],
    };
  }
  const issues: DataIssue[] = [];
  if (rows.length > MAX_UPLOAD_ROWS) {
    issues.push(
      issue(
        'too-many-rows',
        `The table has ${rows.length} rows. This prototype accepts up to ${MAX_UPLOAD_ROWS}.`,
        `数据表有 ${rows.length} 行。这个原型最多接受 ${MAX_UPLOAD_ROWS} 行。`,
      ),
    );
  }
  if (issues.length > 0) return { table: null, issues };
  return { table: { headers, rows, delimiter }, issues: [] };
}

export function inferMapping(headers: string[]): DataMapping {
  const mapping = Object.fromEntries(
    dataFields.map((field) => [field.key, null]),
  ) as DataMapping;
  const used = new Set<number>();
  const normalizedHeaders = headers.map(normalizeName);

  for (const field of dataFields) {
    const aliases = field.aliases.map(normalizeName).filter(Boolean);
    const found = normalizedHeaders.findIndex(
      (header, index) => !used.has(index) && header !== '' && aliases.includes(header),
    );
    if (found >= 0) {
      mapping[field.key] = found;
      used.add(found);
    }
  }

  for (const field of dataFields) {
    if (mapping[field.key] !== null) continue;
    const aliases = field.aliases.map(normalizeName).filter(Boolean);
    const candidates: { index: number; score: number }[] = [];
    normalizedHeaders.forEach((header, index) => {
      if (used.has(index) || header === '') return;
      for (const alias of aliases) {
        if (header.length < 2 || alias.length < 2) continue;
        if (header.includes(alias) || alias.includes(header)) {
          candidates.push({ index, score: Math.min(header.length, alias.length) });
          break;
        }
      }
    });
    candidates.sort((left, right) => right.score - left.score);
    const match = candidates[0];
    if (match) {
      mapping[field.key] = match.index;
      used.add(match.index);
    }
  }
  return mapping;
}

function parseDateValue(value: string): string | null {
  const trimmed = value.trim();
  const match =
    /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ T]\d{1,2}:\d{2}(?::\d{2})?)?$/.exec(trimmed) ??
    /^(\d{4})年(\d{1,2})月(\d{1,2})日$/.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date.toISOString().slice(0, 10);
}

function parseMetricValue(value: string): number | null {
  let cleaned = value.trim();
  if (cleaned === '') return 0;
  cleaned = cleaned.replace(currencyPattern, '');
  cleaned = cleaned.replace(/[,\s]/g, '');
  if (cleaned.startsWith('(') && cleaned.endsWith(')')) {
    cleaned = `-${cleaned.slice(1, -1)}`;
  }
  if (!/^-?\d+(?:\.\d+)?$/.test(cleaned)) return null;
  const numeric = Number(cleaned);
  if (!Number.isFinite(numeric) || numeric < 0) return null;
  return numeric;
}

function startOfWeek(dateIso: string) {
  const date = new Date(`${dateIso}T00:00:00Z`);
  const offset = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - offset);
  return date.toISOString().slice(0, 10);
}

const uploadTitle: Bi = { en: 'Uploaded table', zh: '上传的数据表' };

export function buildDataset({
  table,
  mapping,
  name,
  source,
  id,
  title,
}: {
  table: CsvTable;
  mapping: DataMapping;
  name: string;
  source: DatasetSource;
  id?: string;
  title?: Bi;
}): { dataset: Dataset | null; issues: DataIssue[]; issueCount: number } {
  const issues: DataIssue[] = [];
  // Every problem is counted, but only the first MAX_ISSUE_MESSAGES are kept as
  // messages: the dialog previews six and can expand up to the render cap.
  const MAX_ISSUE_MESSAGES = 200;
  let issueCount = 0;
  const addIssue = (entry: DataIssue) => {
    issueCount += 1;
    if (issues.length < MAX_ISSUE_MESSAGES) issues.push(entry);
  };
  for (const field of dataFields) {
    if (field.required && mapping[field.key] === null) {
      addIssue(
        issue(
          'missing-mapping',
          `Map a column to ${field.label.en}.`,
          `为「${field.label.zh}」选择一列。`,
          { field: field.key },
        ),
      );
    }
  }
  const mappedColumns = dataFields
    .map((field) => mapping[field.key])
    .filter((column): column is number => column !== null);
  if (new Set(mappedColumns).size !== mappedColumns.length) {
    addIssue(
      issue(
        'duplicate-mapping',
        'The same CSV column is mapped to more than one field.',
        '同一个 CSV 列被映射给了多个字段。',
      ),
    );
  }
  if (issueCount > 0) return { dataset: null, issues, issueCount };

  type Parsed = Omit<DataRow, 'week'> & { weekStart: string };
  const parsedRows: Parsed[] = [];
  for (let index = 0; index < table.rows.length; index += 1) {
    const cells = table.rows[index];
    const value = (field: FieldKey) => {
      const column = mapping[field];
      return column === null ? '' : (cells[column] ?? '').trim();
    };
    // Row excerpt for the issue list: "日期=2026-09-28 · 内容类型=Video · …".
    const describeRow = () =>
      table.headers
        .map((header, column) => `${header || `#${column + 1}`}=${(cells[column] ?? '').trim()}`)
        .join(' · ')
        .slice(0, 220);
    const rowNumber = index + 2;

    const rawDate = value('date');
    const date = parseDateValue(rawDate);
    if (!date) {
      addIssue(
        issue(
          'invalid-date',
          rawDate
            ? `Row ${rowNumber}: “${rawDate}” is not a readable date. Use YYYY-MM-DD.`
            : `Row ${rowNumber}: the date is empty.`,
          rawDate
            ? `第 ${rowNumber} 行：「${rawDate}」不是可读日期。请使用 YYYY-MM-DD。`
            : `第 ${rowNumber} 行：日期为空。`,
          { field: 'date', row: rowNumber, raw: describeRow() },
        ),
      );
      continue;
    }

    const contentType = value('contentType');
    const channel = value('channel');
    if (!contentType) {
      addIssue(
        issue('empty-content-type', `Row ${rowNumber}: content type is empty.`, `第 ${rowNumber} 行：内容类型为空。`, {
          field: 'contentType',
          row: rowNumber,
          raw: describeRow(),
        }),
      );
      continue;
    }
    if (!channel) {
      addIssue(
        issue('empty-channel', `Row ${rowNumber}: channel is empty.`, `第 ${rowNumber} 行：渠道为空。`, {
          field: 'channel',
          row: rowNumber,
          raw: describeRow(),
        }),
      );
      continue;
    }

    const numericFields: FieldKey[] = [
      'impressions',
      'reads',
      'engagements',
      'followers',
      'leads',
      'spend',
    ];
    const numbers: Partial<Record<FieldKey, number>> = {};
    let rowValid = true;
    for (const field of numericFields) {
      if (mapping[field] === null) {
        if (field === 'impressions' || field === 'reads' || field === 'leads' || field === 'spend') {
          rowValid = false;
          break;
        }
        numbers[field] = 0;
        continue;
      }
      const raw = value(field);
      const label = dataFields.find((item) => item.key === field)?.label ?? { en: field, zh: field };
      const requiredMetric =
        field === 'impressions' || field === 'reads' || field === 'leads' || field === 'spend';
      // A blank required metric is missing data, not a zero: report it instead
      // of silently skewing read-through and cost per lead.
      if (raw === '' && requiredMetric) {
        addIssue(
          issue(
            'empty-number',
            `Row ${rowNumber}: ${label.en} is empty. Enter a number, or remove the row.`,
            `第 ${rowNumber} 行：「${label.zh}」为空。请填写数字，或删除这一行。`,
            { field, row: rowNumber, raw: describeRow() },
          ),
        );
        rowValid = false;
        break;
      }
      const numeric = parseMetricValue(raw);
      if (numeric === null) {
        addIssue(
          issue(
            'invalid-number',
            `Row ${rowNumber}: “${raw}” is not a non-negative number for ${label.en}.`,
            `第 ${rowNumber} 行：「${raw}」不是「${label.zh}」可用的非负数字。`,
            { field, row: rowNumber, raw: describeRow() },
          ),
        );
        rowValid = false;
        break;
      }
      numbers[field] = numeric;
    }
    if (!rowValid) continue;

    const topic = mapping.topic === null ? '' : value('topic');
    parsedRows.push({
      date,
      weekStart: startOfWeek(date),
      contentType,
      channel,
      topic: topic || 'Uncategorized',
      impressions: numbers.impressions ?? 0,
      reads: numbers.reads ?? 0,
      engagements: numbers.engagements ?? 0,
      followers: numbers.followers ?? 0,
      leads: numbers.leads ?? 0,
      spend: numbers.spend ?? 0,
    });
  }

  if (issueCount > 0) return { dataset: null, issues, issueCount };

  const weeks = [...new Set(parsedRows.map((row) => row.weekStart))].sort();
  if (weeks.length < MIN_WEEKS) {
    addIssue(
      issue(
        'too-few-weeks',
        `This table covers ${weeks.length} week${weeks.length === 1 ? '' : 's'}. At least ${MIN_WEEKS} complete weeks are needed.`,
        `这张表覆盖 ${weeks.length} 周。至少需要 ${MIN_WEEKS} 个完整周。`,
      ),
    );
  }
  if (weeks.length > MAX_WEEKS) {
    addIssue(
      issue(
        'too-many-weeks',
        `This table covers ${weeks.length} weeks. This prototype accepts up to ${MAX_WEEKS}.`,
        `这张表覆盖 ${weeks.length} 周。这个原型最多接受 ${MAX_WEEKS} 周。`,
      ),
    );
  }
  const contentTypes = new Set(parsedRows.map((row) => row.contentType));
  const channels = new Set(parsedRows.map((row) => row.channel));
  const topics = new Set(parsedRows.map((row) => row.topic));
  if (contentTypes.size > MAX_CONTENT_TYPES) {
    addIssue(
      issue(
        'too-many-content-types',
        `The table has ${contentTypes.size} content types. Keep this to ${MAX_CONTENT_TYPES} for a readable chart.`,
        `表里有 ${contentTypes.size} 种内容类型。为了让图表可读，最多保留 ${MAX_CONTENT_TYPES} 种。`,
      ),
    );
  }
  if (channels.size > MAX_CHANNELS) {
    addIssue(
      issue(
        'too-many-channels',
        `The table has ${channels.size} channels. Keep this to ${MAX_CHANNELS} for a readable chart.`,
        `表里有 ${channels.size} 个渠道。为了让图表可读，最多保留 ${MAX_CHANNELS} 个。`,
      ),
    );
  }
  if (topics.size > MAX_TOPICS) {
    addIssue(
      issue(
        'too-many-topics',
        `The table has ${topics.size} topics. Keep this to ${MAX_TOPICS}.`,
        `表里有 ${topics.size} 个话题。最多保留 ${MAX_TOPICS} 个。`,
      ),
    );
  }
  if (issueCount > 0) return { dataset: null, issues, issueCount };

  const weekIndex = new Map(weeks.map((week, index) => [week, index]));
  const rows: DataRow[] = parsedRows.map(({ weekStart, ...row }) => ({
    ...row,
    week: weekIndex.get(weekStart) ?? 0,
  }));
  const mappedCount = dataFields.filter((field) => mapping[field.key] !== null).length;
  const dimensions = 2 + (mapping.topic !== null ? 1 : 0);
  const measures =
    4 + (mapping.engagements !== null ? 1 : 0) + (mapping.followers !== null ? 1 : 0);

  return {
    dataset: {
      id: id ?? `upload-${Date.now()}-${uploadSequence++}`,
      source,
      name,
      title: title ?? (source === 'sample' ? sampleDatasetMeta.title : uploadTitle),
      rows,
      weeks,
      columns: table.headers,
      fieldCount: mappedCount,
      dimensions,
      measures,
      hasEngagements: mapping.engagements !== null,
      mapping,
    },
    issues: [],
    issueCount: 0,
  };
}

export function decodeCsvFile(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    try {
      return new TextDecoder('gb18030').decode(bytes);
    } catch {
      return new TextDecoder().decode(bytes);
    }
  }
}

function loadSampleDataset(): Dataset {
  const inspection = inspectCsv(sampleCsvText);
  if (!inspection.table) {
    throw new Error('The bundled sample table could not be parsed.');
  }
  const built = buildDataset({
    table: inspection.table,
    mapping: inferMapping(inspection.table.headers),
    name: sampleDatasetMeta.file,
    source: 'sample',
    id: 'sample',
    title: sampleDatasetMeta.title,
  });
  if (!built.dataset) {
    throw new Error('The bundled sample table failed schema validation.');
  }
  return built.dataset;
}

export const sampleDataset = loadSampleDataset();
export { sampleCsvText };
