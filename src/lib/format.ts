import type { Lang } from './i18n';

function locale(lang: Lang) {
  return lang === 'zh' ? 'zh-CN' : 'en-US';
}

export function formatCompact(value: number, lang: Lang, digits = 1): string {
  return new Intl.NumberFormat(locale(lang), {
    notation: 'compact',
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatInteger(value: number, lang: Lang): string {
  return new Intl.NumberFormat(locale(lang), {
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(value: number, lang: Lang, digits = 1): string {
  return new Intl.NumberFormat(locale(lang), {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number, lang: Lang, digits = 1): string {
  return new Intl.NumberFormat(locale(lang), {
    style: 'percent',
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
}

export function formatDeltaPercent(value: number, lang: Lang, digits = 1): string {
  const formatted = formatPercent(Math.abs(value), lang, digits);
  const sign = value > 0 ? '+' : value < 0 ? '−' : '±';
  return `${sign}${formatted}`;
}

export function formatSignedPercent(value: number, lang: Lang, digits = 1): string {
  const formatted = formatPercent(Math.abs(value), lang, digits);
  return `${value < 0 ? '−' : value > 0 ? '+' : '±'}${formatted}`;
}

export function formatPp(value: number, lang: Lang, digits = 1): string {
  const formatted = formatNumber(Math.abs(value), lang, digits);
  const unit = lang === 'zh' ? '个百分点' : ' pp';
  return `${value < 0 ? '−' : value > 0 ? '+' : '±'}${formatted}${unit}`;
}

export function formatCurrency(value: number, lang: Lang, digits = 2): string {
  return new Intl.NumberFormat(locale(lang), {
    style: 'currency',
    currency: 'CNY',
    currencyDisplay: 'narrowSymbol',
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
}

export function formatCurrencyCompact(value: number, lang: Lang, digits = 1): string {
  if (lang === 'zh') {
    return `¥${formatCompact(value, lang, digits)}`;
  }
  return new Intl.NumberFormat(locale(lang), {
    style: 'currency',
    currency: 'CNY',
    currencyDisplay: 'narrowSymbol',
    notation: 'compact',
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatDay(value: string, lang: Lang): string {
  const date = new Date(`${value}T00:00:00`);
  return new Intl.DateTimeFormat(locale(lang), {
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatLongDate(value: string, lang: Lang): string {
  const date = new Date(`${value}T00:00:00`);
  return new Intl.DateTimeFormat(locale(lang), {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}
