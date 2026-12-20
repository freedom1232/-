import type { CSSProperties } from 'react';
import type { Lang } from '../lib/i18n';
import type { Analysis } from '../lib/analysis';
import { channelLabels, contentLabels } from '../lib/sample';
import { formatCurrency, formatDay, formatInteger, formatPercent } from '../lib/format';

type Point = { x: number; y: number };

function pathFromPoints(points: Point[]): string {
  return points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(' ');
}

function Sparkline({
  values,
  color = 'var(--c-driver)',
  delay = 0,
}: {
  values: number[];
  color?: string;
  delay?: number;
}) {
  const width = 96;
  const height = 28;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const points: Point[] = values.map((value, index) => ({
    x: 2 + (index / Math.max(1, values.length - 1)) * (width - 4),
    y: 3 + (1 - (value - min) / range) * (height - 6),
  }));
  const last = points[points.length - 1];
  return (
    <svg
      className="sparkline"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      style={{ '--spark-delay': `${delay}ms` } as CSSProperties}
    >
      <path
        className="sparkline__line"
        pathLength={1}
        d={pathFromPoints(points)}
        fill="none"
        vectorEffect="non-scaling-stroke"
        style={{ stroke: color, strokeWidth: 1.25 }}
      />
      <circle className="sparkline__dot" cx={last.x} cy={last.y} r="1.6" style={{ fill: color }} />
    </svg>
  );
}

function chartTicks(min: number, max: number, count = 3): number[] {
  return Array.from({ length: count }, (_, index) => min + ((max - min) * index) / (count - 1));
}

function axisWeekIndices(length: number): number[] {
  if (length <= 1) return [0];
  if (length === 12) return [0, 3, 6, 9, 11];
  const count = length <= 4 ? 2 : length <= 7 ? 3 : length <= 9 ? 4 : Math.min(5, length);
  return Array.from({ length: count }, (_, index) =>
    Math.round((index / (count - 1)) * (length - 1)),
  );
}

function contentName(label: string, lang: Lang) {
  if (contentLabels[label]) return contentLabels[label][lang];
  return Object.values(contentLabels).find((item) => item.en === label || item.zh === label)?.[lang] ?? label;
}

function channelName(label: string, lang: Lang) {
  if (channelLabels[label]) return channelLabels[label][lang];
  return Object.values(channelLabels).find((item) => item.en === label || item.zh === label)?.[lang] ?? label;
}

function signed(value: number, lang: Lang) {
  return `${value < 0 ? '−' : value > 0 ? '+' : ''}${formatInteger(Math.abs(value), lang)}`;
}

function shortLabel(value: string, max = 14) {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function TrendChart({ analysis, lang }: { analysis: Analysis; lang: Lang }) {
  const width = 320;
  const height = 160;
  const pad = { left: 32, right: 12, top: 18, bottom: 26 };
  const data = analysis.weekly.map((week) => ({ date: week.date, value: week.read_rate }));
  const values = data.map((point) => point.value);
  const min = Math.min(...values) - 0.006;
  const max = Math.max(...values) + 0.004;
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const x = (index: number) => pad.left + (index / (data.length - 1)) * innerW;
  const y = (value: number) => pad.top + (1 - (value - min) / (max - min)) * innerH;
  const points: Point[] = data.map((point, index) => ({ x: x(index), y: y(point.value) }));
  const recentStart = analysis.window.recentStart;
  const recentX = x(recentStart);
  const lastPoint = points[points.length - 1];
  const firstValue = values[0] ?? 0;
  const lastValue = values[values.length - 1] ?? 0;

  return (
    <svg
      className="chart"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={
        lang === 'zh'
          ? `${data.length} 周阅读率走势：从 ${formatPercent(firstValue, lang)} 到 ${formatPercent(lastValue, lang)}，最近 ${analysis.window.recentCount} 周高亮显示。`
          : `Read-through across ${data.length} weeks: from ${formatPercent(firstValue, lang)} to ${formatPercent(lastValue, lang)}, with the latest ${analysis.window.recentCount} weeks highlighted.`
      }
    >
      <rect
        x={recentX - 4}
        y={pad.top - 8}
        width={width - pad.right - recentX + 8}
        height={innerH + 16}
        rx="3"
        style={{ fill: 'var(--chart-band)' }}
      />
      {chartTicks(min, max, 3).map((tick) => (
        <g key={tick}>
          <line
            x1={pad.left}
            x2={width - pad.right}
            y1={y(tick)}
            y2={y(tick)}
            style={{ stroke: 'var(--chart-grid)', strokeWidth: 1 }}
          />
          <text x={pad.left - 7} y={y(tick) + 3} textAnchor="end" className="chart-axis">
            {formatPercent(tick, lang, 0)}
          </text>
        </g>
      ))}
      {axisWeekIndices(data.length).map((index) => (
        <text key={index} x={x(index)} y={height - 9} textAnchor="middle" className="chart-axis">
          {formatDay(data[index].date, lang)}
        </text>
      ))}
      <path
        d={pathFromPoints(points)}
        fill="none"
        vectorEffect="non-scaling-stroke"
        style={{ stroke: 'var(--c-trend)', strokeWidth: 1.6 }}
      />
      {points.map((point, index) => (
        <circle
          key={index}
          cx={point.x}
          cy={point.y}
          r={index >= recentStart ? 2.2 : 1.5}
          style={{
            fill: index >= recentStart ? 'var(--c-trend)' : 'var(--chart-muted)',
            opacity: index >= recentStart ? 1 : 0.55,
          }}
        />
      ))}
      <circle cx={lastPoint.x} cy={lastPoint.y} r="5" fill="none" style={{ stroke: 'var(--c-trend)', strokeWidth: 1, opacity: 0.45 }} />
    </svg>
  );
}

function DriverChart({ analysis, lang }: { analysis: Analysis; lang: Lang }) {
  const width = 320;
  const pad = { left: 78, right: 70, top: 22, bottom: 8 };
  const rows = [...analysis.by_content].sort((left, right) => left.change - right.change);
  const innerW = width - pad.left - pad.right;
  const height = Math.max(160, pad.top + pad.bottom + rows.length * 28);
  const innerH = height - pad.top - pad.bottom;
  const rowH = innerH / Math.max(rows.length, 1);
  const rawMin = Math.min(0, ...rows.map((row) => row.change));
  const rawMax = Math.max(0, ...rows.map((row) => row.change));
  const rawRange = rawMax - rawMin;
  const range = rawRange || 1;
  const padding = range * 0.12;
  const domainMin = rawRange === 0 ? -1 : rawMin - (rawMin < 0 ? padding : 0);
  const domainMax = rawRange === 0 ? 1 : rawMax + (rawMax > 0 ? padding : 0);
  const x = (value: number) =>
    pad.left + ((value - domainMin) / (domainMax - domainMin)) * innerW;
  const zeroX = x(0);
  const highlight = analysis.highlights.driverContent;
  const hasNegative = rows.some((row) => row.change < 0);
  const aria = rows
    .map((row) => `${contentName(row.label, lang)} ${signed(row.change, lang)}`)
    .join(lang === 'zh' ? '，' : ', ');

  return (
    <svg
      className="chart"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={
        lang === 'zh'
          ? `各内容类型的咨询变化：${aria}。`
          : `Lead change by content type: ${aria}.`
      }
    >
      {rows.map((row, index) => {
        const barY = pad.top + index * rowH + 8;
        const barH = Math.min(20, rowH - 16);
        const valueX = x(row.change);
        const barX = Math.min(valueX, zeroX);
        const barW = Math.abs(zeroX - valueX);
        const isHighlight = row.label === highlight;
        const label = shortLabel(contentName(row.label, lang), lang === 'zh' ? 6 : 13);
        return (
          <g key={row.label}>
            <text x={pad.left - 10} y={barY + barH / 2 + 3.5} textAnchor="end" className="chart-label">
              {label}
            </text>
            <rect
              x={barX}
              y={barY}
              width={barW}
              height={barH}
              rx="1.5"
              style={{
                fill: isHighlight ? 'var(--c-driver)' : 'var(--chart-muted)',
                opacity: isHighlight ? 1 : 0.55,
              }}
            />
            <text
              x={row.change < 0 ? zeroX + 6 : valueX + 6}
              y={barY + barH / 2 + 3.5}
              textAnchor="start"
              className="chart-value"
            >
              {signed(row.change, lang)}
            </text>
          </g>
        );
      })}
      <text x={zeroX} y={height - 4} textAnchor="end" className="chart-axis">
        {lang === 'zh' ? '0' : '0'}
      </text>
      {hasNegative && (
        <text x={zeroX} y={pad.top - 9} textAnchor="end" className="chart-caption">
          {lang === 'zh' ? '变化量 · 咨询数' : 'Δ leads'}
        </text>
      )}
    </svg>
  );
}

function AnomalyChart({ analysis, lang }: { analysis: Analysis; lang: Lang }) {
  const width = 320;
  const height = 160;
  const pad = { left: 32, right: 14, top: 20, bottom: 26 };
  const data = analysis.anomaly.weekly;
  const values = data.map((point) => point.read_rate);
  const min = Math.min(...values) - 0.02;
  const max = Math.max(...values) + 0.015;
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const x = (index: number) => pad.left + (index / (data.length - 1)) * innerW;
  const y = (value: number) => pad.top + (1 - (value - min) / (max - min)) * innerH;
  const points: Point[] = data.map((point, index) => ({ x: x(index), y: y(point.read_rate) }));
  const anomalyIndex = Math.max(0, data.findIndex((point) => point.date === analysis.anomaly.date));
  const anomalyPoint = points[anomalyIndex];
  const median = analysis.anomaly.median;
  const content = contentName(analysis.anomaly.contentType, lang);
  const channel = channelName(analysis.anomaly.channel, lang);
  const below = analysis.anomaly.rate < median;
  const significant = analysis.anomaly.significant;
  const thresholdPp = analysis.anomaly.thresholdPp;
  const markColor = significant ? 'var(--c-anomaly)' : 'var(--chart-muted)';

  return (
    <svg
      className="chart"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={
        significant
          ? lang === 'zh'
            ? `${channel}渠道里的${content}每周阅读率走势，${formatDay(analysis.anomaly.date, lang)} 当周异常${below ? '下降' : '上升'}至 ${formatPercent(analysis.anomaly.rate, lang)}。`
            : `Weekly read-through for ${content} on ${channel}, with an outlier on ${formatDay(analysis.anomaly.date, lang)} at ${formatPercent(analysis.anomaly.rate, lang)}.`
          : lang === 'zh'
            ? `${channel}渠道里的${content}每周阅读率走势：没有一周超过 ${thresholdPp} 个百分点的门槛，偏离最大的是 ${formatDay(analysis.anomaly.date, lang)} 当周，${formatPercent(analysis.anomaly.rate, lang)}。`
            : `Weekly read-through for ${content} on ${channel}: no week passes the ${thresholdPp}-point bar; the largest gap is ${formatDay(analysis.anomaly.date, lang)} at ${formatPercent(analysis.anomaly.rate, lang)}.`
      }
    >
      <line
        x1={pad.left}
        x2={width - pad.right}
        y1={y(median)}
        y2={y(median)}
        strokeDasharray="3 4"
        style={{ stroke: 'var(--chart-muted)', strokeWidth: 1, opacity: 0.7 }}
      />
      <text x={width - pad.right} y={y(median) - 5} textAnchor="end" className="chart-axis">
        {lang === 'zh' ? `中位数 ${formatPercent(median, lang)}` : `median ${formatPercent(median, lang)}`}
      </text>
      {chartTicks(min, max, 3).map((tick) => (
        <g key={tick}>
          <line
            x1={pad.left}
            x2={width - pad.right}
            y1={y(tick)}
            y2={y(tick)}
            style={{ stroke: 'var(--chart-grid)', strokeWidth: 1 }}
          />
          <text x={pad.left - 7} y={y(tick) + 3} textAnchor="end" className="chart-axis">
            {formatPercent(tick, lang, 0)}
          </text>
        </g>
      ))}
      {axisWeekIndices(data.length).map((index) => (
        <text key={index} x={x(index)} y={height - 9} textAnchor="middle" className="chart-axis">
          {formatDay(data[index].date, lang)}
        </text>
      ))}
      <path
        d={pathFromPoints(points)}
        fill="none"
        vectorEffect="non-scaling-stroke"
        style={{ stroke: 'var(--chart-line)', strokeWidth: 1.5 }}
      />
      {points.map((point, index) => (
        <circle
          key={index}
          cx={point.x}
          cy={point.y}
          r={index === anomalyIndex ? 3.8 : 1.7}
          style={{ fill: index === anomalyIndex ? markColor : 'var(--chart-muted)' }}
        />
      ))}
      <circle
        cx={anomalyPoint.x}
        cy={anomalyPoint.y}
        r="8"
        fill="none"
        style={{ stroke: markColor, strokeWidth: 1, opacity: significant ? 0.4 : 0.25 }}
      />
      <text
        x={anomalyPoint.x}
        y={anomalyPoint.y + 21}
        textAnchor="middle"
        className="chart-value"
        style={{ fill: markColor }}
      >
        {formatPercent(analysis.anomaly.rate, lang)}
      </text>
    </svg>
  );
}

function StructureChart({ analysis, lang }: { analysis: Analysis; lang: Lang }) {
  const width = 320;
  const pad = { left: 92, right: 22, top: 16, bottom: 16 };
  const rows = [...analysis.by_channel].sort((left, right) => right.recent - left.recent);
  const max = Math.max(...rows.flatMap((row) => [row.previous, row.recent]), 1);
  const innerW = width - pad.left - pad.right;
  const height = Math.max(168, pad.top + pad.bottom + rows.length * 26);
  const rowH = (height - pad.top - pad.bottom) / Math.max(rows.length, 1);
  const highlight = analysis.highlights.structureChannel;
  const priorLabel = lang === 'zh' ? `前 ${analysis.window.previousCount} 周` : `prior ${analysis.window.previousCount}w`;
  const recentLabel = lang === 'zh' ? `近 ${analysis.window.recentCount} 周` : `recent ${analysis.window.recentCount}w`;
  const aria = rows
    .map((row) => `${channelName(row.label, lang)} ${formatInteger(row.recent, lang)}`)
    .join(lang === 'zh' ? '，' : ', ');

  return (
    <svg
      className="chart"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={
        lang === 'zh'
          ? `各渠道咨询数：${aria}。${priorLabel}对比${recentLabel}。`
          : `Leads by channel: ${aria}. ${priorLabel} versus ${recentLabel}.`
      }
    >
      {rows.map((row, index) => {
        const label = shortLabel(channelName(row.label, lang), lang === 'zh' ? 8 : 15);
        const isHighlight = row.label === highlight;
        const baseY = pad.top + index * rowH;
        const barH = 5;
        return (
          <g key={row.label}>
            <text x={pad.left - 10} y={baseY + 15} textAnchor="end" className="chart-label">
              {label}
            </text>
            <rect
              x={pad.left}
              y={baseY + 2}
              width={(row.previous / max) * innerW}
              height={barH}
              rx="1"
              style={{ fill: 'var(--chart-muted)', opacity: 0.5 }}
            />
            <rect
              x={pad.left}
              y={baseY + 12}
              width={(row.recent / max) * innerW}
              height={barH}
              rx="1"
              style={{
                fill: isHighlight ? 'var(--c-structure)' : 'var(--chart-muted)',
                opacity: isHighlight ? 1 : 0.8,
              }}
            />
            <text x={pad.left + (Math.max(row.previous, row.recent) / max) * innerW + 5} y={baseY + 13} className="chart-value">
              {row.recent.toLocaleString(lang === 'zh' ? 'zh-CN' : 'en-US')}
            </text>
          </g>
        );
      })}
      <g transform={`translate(${pad.left} ${height - 5})`}>
        <rect x="0" y="-4" width="8" height="2" style={{ fill: 'var(--chart-muted)', opacity: 0.5 }} />
        <text x="12" y="0" className="chart-axis">{priorLabel}</text>
        <rect x="74" y="-4" width="8" height="2" style={{ fill: 'var(--chart-muted)' }} />
        <text x="86" y="0" className="chart-axis">{recentLabel}</text>
      </g>
    </svg>
  );
}

function EfficiencyChart({ analysis, lang }: { analysis: Analysis; lang: Lang }) {
  const width = 320;
  const height = 160;
  const pad = { left: 34, right: 14, top: 18, bottom: 26 };
  const data = analysis.weekly.map((week) => ({
    date: week.date,
    value: week.spend / Math.max(week.leads, 1),
  }));
  const values = data.map((point) => point.value);
  const min = Math.min(...values) - 0.1;
  const max = Math.max(...values) + 0.1;
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const x = (index: number) => pad.left + (index / (data.length - 1)) * innerW;
  const y = (value: number) => pad.top + (1 - (value - min) / (max - min)) * innerH;
  const points: Point[] = data.map((point, index) => ({ x: x(index), y: y(point.value) }));
  const recentStart = analysis.window.recentStart;
  const recentX = x(recentStart);
  const average = (weeks: number[]) =>
    weeks.reduce((sum, week) => sum + (data[week]?.value ?? 0), 0) / Math.max(weeks.length, 1);
  const recentAvg = average(analysis.window.recentWeeks);
  const priorAvg = average(analysis.window.previousWeeks);

  return (
    <svg
      className="chart"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={
        lang === 'zh'
          ? `每周单次咨询成本走势，最近 ${analysis.window.recentCount} 周均值约 ${formatCurrency(recentAvg, lang)}，前 ${analysis.window.previousCount} 周均值约 ${formatCurrency(priorAvg, lang)}。`
          : `Weekly cost per lead, recent ${analysis.window.recentCount}-week average about ${formatCurrency(recentAvg, lang)} versus about ${formatCurrency(priorAvg, lang)} for the prior ${analysis.window.previousCount} weeks.`
      }
    >
      <rect
        x={recentX - 4}
        y={pad.top - 8}
        width={width - pad.right - recentX + 8}
        height={innerH + 16}
        rx="3"
        style={{ fill: 'var(--chart-band)' }}
      />
      {chartTicks(min, max, 3).map((tick) => (
        <g key={tick}>
          <line
            x1={pad.left}
            x2={width - pad.right}
            y1={y(tick)}
            y2={y(tick)}
            style={{ stroke: 'var(--chart-grid)', strokeWidth: 1 }}
          />
          <text x={pad.left - 7} y={y(tick) + 3} textAnchor="end" className="chart-axis">
            ¥{tick.toFixed(1)}
          </text>
        </g>
      ))}
      {axisWeekIndices(data.length).map((index) => (
        <text key={index} x={x(index)} y={height - 9} textAnchor="middle" className="chart-axis">
          {formatDay(data[index].date, lang)}
        </text>
      ))}
      <path
        d={pathFromPoints(points)}
        fill="none"
        vectorEffect="non-scaling-stroke"
        style={{ stroke: 'var(--c-efficiency)', strokeWidth: 1.6 }}
      />
      {points.map((point, index) => (
        <circle key={index} cx={point.x} cy={point.y} r="1.8" style={{ fill: index >= recentStart ? 'var(--c-efficiency)' : 'var(--chart-muted)' }} />
      ))}
    </svg>
  );
}

export function InsightChart({
  id,
  lang,
  analysis,
}: {
  id: string;
  lang: Lang;
  analysis: Analysis;
}) {
  switch (id) {
    case 'trend':
      return <TrendChart lang={lang} analysis={analysis} />;
    case 'driver':
      return <DriverChart lang={lang} analysis={analysis} />;
    case 'anomaly':
      return <AnomalyChart lang={lang} analysis={analysis} />;
    case 'structure':
      return <StructureChart lang={lang} analysis={analysis} />;
    case 'efficiency':
      return <EfficiencyChart lang={lang} analysis={analysis} />;
    default:
      return null;
  }
}

export { Sparkline };
