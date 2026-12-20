import {
  anomalySensitivityIds,
  configSkillOrder,
  type AnalysisRequest,
  type AnomalySensitivity,
} from './configurator';
import { MIN_WEEKS, type DataRow, type Dataset } from './dataset';
import type { Bi } from './i18n';
import type { InsightType } from './sample';
import type { ManualQuestion } from './customQuestions';

const DB_NAME = 'corollary-design-draft';
const DB_VERSION = 1;
const STORE_NAME = 'session';
const SESSION_KEY = 'current';
const OPEN_TIMEOUT_MS = 1500;
const SAVED_SESSION_VERSION = 1;

export type SavedSession = {
  version: typeof SAVED_SESSION_VERSION;
  dataset: Dataset;
  request: AnalysisRequest;
  adopted: string[];
  customQuestions: ManualQuestion[];
};

const insightIds = new Set<string>(configSkillOrder);
const windowIds = ['review', 'full', 'latest'];
const evidenceIds = ['full', 'headline', 'caveat'];
const reportIds = ['memo', 'brief', 'full'];
const metricKeys = ['impressions', 'reads', 'engagements', 'followers', 'leads', 'spend'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isBi(value: unknown): value is Bi {
  return (
    isRecord(value) &&
    typeof value.en === 'string' &&
    typeof value.zh === 'string'
  );
}

function isInsightId(value: unknown): value is InsightType {
  return typeof value === 'string' && insightIds.has(value);
}

function isManualQuestion(value: unknown): value is ManualQuestion {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    value.id.startsWith('custom-') &&
    value.id.length <= 40 &&
    typeof value.text === 'string' &&
    value.text.trim().length > 0 &&
    value.text.length <= 120
  );
}

function isDataRow(value: unknown, weekCount: number): value is DataRow {
  if (!isRecord(value)) return false;
  return (
    typeof value.date === 'string' &&
    typeof value.week === 'number' &&
    Number.isInteger(value.week) &&
    value.week >= 0 &&
    value.week < weekCount &&
    typeof value.contentType === 'string' &&
    typeof value.channel === 'string' &&
    typeof value.topic === 'string' &&
    metricKeys.every((key) => {
      const metric = value[key];
      return typeof metric === 'number' && Number.isFinite(metric) && metric >= 0;
    })
  );
}

function isUploadedDataset(value: unknown): value is Dataset {
  if (!isRecord(value)) return false;
  if (
    value.source !== 'upload' ||
    typeof value.id !== 'string' ||
    typeof value.name !== 'string' ||
    !isBi(value.title) ||
    !Array.isArray(value.rows) ||
    !Array.isArray(value.weeks) ||
    !Array.isArray(value.columns) ||
    value.weeks.length < MIN_WEEKS ||
    !value.weeks.every((week) => typeof week === 'string') ||
    !value.columns.every((column) => typeof column === 'string') ||
    typeof value.fieldCount !== 'number' ||
    typeof value.dimensions !== 'number' ||
    typeof value.measures !== 'number' ||
    typeof value.hasEngagements !== 'boolean' ||
    !isRecord(value.mapping) ||
    value.rows.length === 0
  ) {
    return false;
  }
  const rows = value.rows as unknown[];
  const weeks = value.weeks as unknown[];
  return rows.every((row) => isDataRow(row, weeks.length));
}

function normalizeRequest(value: unknown): AnalysisRequest | null {
  if (!isRecord(value)) return null;
  const { windowId, skills, evidenceMode, reportMode } = value;
  if (
    typeof windowId !== 'string' ||
    !windowIds.includes(windowId) ||
    typeof evidenceMode !== 'string' ||
    !evidenceIds.includes(evidenceMode) ||
    typeof reportMode !== 'string' ||
    !reportIds.includes(reportMode) ||
    !Array.isArray(skills) ||
    skills.length === 0 ||
    !skills.every(isInsightId)
  ) {
    return null;
  }
  // Saved before 0.2.0 there is no sensitivity in the stored request: it falls
  // back to standard rather than discarding the whole session. A stored value
  // that is not one of the three settings still invalidates the request.
  const rawSensitivity = value.anomalySensitivity;
  const sensitivity: AnomalySensitivity | null =
    rawSensitivity === undefined || rawSensitivity === null
      ? 'standard'
      : typeof rawSensitivity === 'string' &&
          anomalySensitivityIds.includes(rawSensitivity as AnomalySensitivity)
        ? (rawSensitivity as AnomalySensitivity)
        : null;
  if (!sensitivity) return null;
  return {
    windowId: windowId as AnalysisRequest['windowId'],
    skills: skills as InsightType[],
    evidenceMode: evidenceMode as AnalysisRequest['evidenceMode'],
    reportMode: reportMode as AnalysisRequest['reportMode'],
    anomalySensitivity: sensitivity,
  };
}

function normalizeSavedSession(value: unknown): SavedSession | null {
  if (!isRecord(value) || value.version !== SAVED_SESSION_VERSION) return null;
  if (!isUploadedDataset(value.dataset)) return null;
  const request = normalizeRequest(value.request);
  if (!request) return null;
  const customQuestions = Array.isArray(value.customQuestions)
    ? value.customQuestions.filter(isManualQuestion).slice(0, 8)
    : [];
  const customIds = new Set(customQuestions.map((question) => question.id));
  const adopted = Array.isArray(value.adopted)
    ? value.adopted.filter(
        (id): id is string =>
          isInsightId(id) || (typeof id === 'string' && customIds.has(id)),
      )
    : [];
  return {
    version: SAVED_SESSION_VERSION,
    dataset: value.dataset,
    request,
    adopted: Array.from(new Set(adopted)),
    customQuestions,
  };
}

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is unavailable.'));
  }
  return new Promise((resolve, reject) => {
    let settled = false;
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    const timer = setTimeout(() => {
      settled = true;
      reject(new Error('Timed out opening the local session store.'));
    }, OPEN_TIMEOUT_MS);
    const fail = (error: unknown) => {
      clearTimeout(timer);
      if (settled) return;
      settled = true;
      reject(error);
    };
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME);
      }
    };
    request.onerror = () => fail(request.error);
    request.onblocked = () => fail(new Error('The local session store is blocked.'));
    request.onsuccess = () => {
      clearTimeout(timer);
      if (settled) {
        request.result.close();
        return;
      }
      settled = true;
      resolve(request.result);
    };
  });
}

async function readStoredSession(): Promise<unknown> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const request = transaction.objectStore(STORE_NAME).get(SESSION_KEY);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

async function writeStoredSession(value: SavedSession | null): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      if (value === null) {
        store.delete(SESSION_KEY);
      } else {
        store.put(value, SESSION_KEY);
      }
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

let writeQueue: Promise<void> = Promise.resolve();

function enqueueWrite(operation: () => Promise<void>): Promise<void> {
  const run = writeQueue.then(operation, operation);
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export async function loadSavedSession(): Promise<SavedSession | null> {
  try {
    const stored = await readStoredSession();
    if (stored === undefined || stored === null) return null;
    const session = normalizeSavedSession(stored);
    if (!session) {
      await clearSavedSession().catch(() => undefined);
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function saveSavedSession(session: SavedSession): Promise<void> {
  return enqueueWrite(() => writeStoredSession(session));
}

export function clearSavedSession(): Promise<void> {
  return enqueueWrite(() => writeStoredSession(null));
}
