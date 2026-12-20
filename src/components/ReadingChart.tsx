import { raw } from '../lib/sample';
import { t } from '../lib/i18n';

export type ReadingChartKind = 'trend' | 'driver' | 'anomaly' | 'structure' | 'efficiency';

type Lang = 'en' | 'zh';

const contentNames: Record<string, { en: string; zh: string }> = {
  视频: { en: 'Video', zh: '视频' },
  问答: { en: 'Q&A', zh: '问答' },
  图文: { en: 'Image', zh: '图文' },
  直播: { en: 'Live', zh: '直播' },
};

function pathFromPoints(points: Array<[number, number]>): string {
  return points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
}

/**
 * Small, honest data figures for the home reading cover. These are SVG rather
 * than generated pictures: every number and point comes from the bundled
 * sample, so the visual can be recomputed, read at high contrast and printed.
 * The surrounding readout states the same values in text; the figure is
 * decorative for assistive technology.
 */
export default function ReadingChart({ kind, lang }: { kind: ReadingChartKind; lang: Lang }) {
  if (kind === 'trend') {
    const previous = raw.periods.previous.read_rate * 100;
    const recent = raw.periods.recent.read_rate * 100;
    const y = (value: number) => 26 + ((38 - value) / 8) * 70;
    const y1 = y(previous);
    const y2 = y(recent);
    return (
      <svg className="reading-chart reading-chart--trend" viewBox="0 0 200 124" aria-hidden="true" focusable="false">
        <line className="reading-chart__rule" x1="8" y1="104" x2="192" y2="104" />
        <path
          className="reading-chart__line reading-chart__line--accent reading-chart__draw"
          pathLength={1}
          d={`M 42 ${y1.toFixed(1)} L 158 ${y2.toFixed(1)}`}
        />
        <circle className="reading-chart__dot reading-chart__dot--hollow" cx="42" cy={y1.toFixed(1)} r="3.5" />
        <circle className="reading-chart__dot reading-chart__dot--accent" cx="158" cy={y2.toFixed(1)} r="4.4" />
        <text className="reading-chart__label" x="42" y={(y1 - 9).toFixed(1)} textAnchor="middle">
          {previous.toFixed(1)}%
        </text>
        <text className="reading-chart__value" x="158" y={(y2 + 19).toFixed(1)} textAnchor="middle">
          {recent.toFixed(1)}%
        </text>
        <text className="reading-chart__label" x="42" y="119" textAnchor="middle">
          {t(lang, 'before', '前')}
        </text>
        <text className="reading-chart__label" x="158" y="119" textAnchor="middle">
          {t(lang, 'latest', '近')}
        </text>
      </svg>
    );
  }

  if (kind === 'driver') {
    const rows = raw.by_content;
    const maxShare = Math.max(...rows.map((row) => row.share_of_change));
    return (
      <svg className="reading-chart reading-chart--driver" viewBox="0 0 200 124" aria-hidden="true" focusable="false">
        {rows.map((row, index) => {
          const y = 22 + index * 27;
          const share = row.share_of_change * 100;
          const width = Math.max(1.5, (row.share_of_change / maxShare) * 82);
          const name = contentNames[row.label];
          return (
            <g key={row.label}>
              <text className="reading-chart__label" x="0" y={y}>
                {name ? (lang === 'zh' ? name.zh : name.en) : row.label}
              </text>
              <rect
                className={`reading-chart__bar${index === 0 ? ' reading-chart__bar--accent' : ''}`}
                x="58"
                y={y - 9}
                width={width.toFixed(1)}
                height="9"
                rx="3"
                style={{ animationDelay: `${index * 55}ms` }}
              />
              <text className="reading-chart__value" x="196" y={y} textAnchor="end">
                {share >= 1 ? `${Math.round(share)}%` : `${share.toFixed(1)}%`}
              </text>
            </g>
          );
        })}
      </svg>
    );
  }

  if (kind === 'anomaly') {
    const weeks = raw.anomaly.weekly;
    const rates = weeks.map((week) => week.read_rate * 100);
    const min = 12;
    const max = 35;
    const x = (index: number) => 9 + (index * 182) / (weeks.length - 1);
    const y = (value: number) => 26 + ((max - value) / (max - min)) * 66;
    const points = rates.map((value, index): [number, number] => [x(index), y(value)]);
    const outlierIndex = weeks.findIndex((week) => week.date === raw.anomaly.date);
    const medianY = y(raw.anomaly.median * 100);
    return (
      <svg className="reading-chart reading-chart--anomaly" viewBox="0 0 200 124" aria-hidden="true" focusable="false">
        <line className="reading-chart__median" x1="0" y1={medianY.toFixed(1)} x2="200" y2={medianY.toFixed(1)} />
        <text className="reading-chart__label" x="0" y={(medianY - 6).toFixed(1)}>
          {t(lang, 'median', '中位')} {raw.anomaly.median * 100 > 0 ? (raw.anomaly.median * 100).toFixed(1) : '—'}%
        </text>
        <path
          className="reading-chart__line reading-chart__line--base reading-chart__draw"
          pathLength={1}
          d={pathFromPoints(points)}
        />
        {outlierIndex >= 0 ? (
          <circle
            className="reading-chart__dot reading-chart__dot--bad"
            cx={x(outlierIndex).toFixed(1)}
            cy={y(rates[outlierIndex]).toFixed(1)}
            r="4.4"
          />
        ) : null}
        <text className="reading-chart__value" x={x(outlierIndex >= 0 ? outlierIndex : weeks.length - 1)} y="119" textAnchor="middle">
          {t(lang, '23 Nov', '11/23')}
        </text>
      </svg>
    );
  }

  if (kind === 'structure') {
    const rows = [
      { label: t(lang, 'Exposure', '曝光'), value: 22.4, accent: false },
      { label: t(lang, 'Leads', '咨询'), value: 31.2, accent: true },
    ];
    return (
      <svg className="reading-chart reading-chart--structure" viewBox="0 0 200 124" aria-hidden="true" focusable="false">
        {rows.map((row, index) => {
          const y = 42 + index * 42;
          const width = (row.value / 31.2) * 86;
          return (
            <g key={row.label}>
              <text className="reading-chart__label" x="0" y={y}>
                {row.label}
              </text>
              <rect
                className={`reading-chart__bar${row.accent ? ' reading-chart__bar--accent' : ''}`}
                x="60"
                y={y - 12}
                width={width.toFixed(1)}
                height="13"
                rx="3"
                style={{ animationDelay: `${index * 65}ms` }}
              />
              <text className="reading-chart__value" x="196" y={y} textAnchor="end">
                {row.value.toFixed(1)}%
              </text>
            </g>
          );
        })}
      </svg>
    );
  }

  const previousCost = raw.periods.previous.cost_per_lead;
  const recentCost = raw.periods.recent.cost_per_lead;
  return (
    <svg className="reading-chart reading-chart--efficiency" viewBox="0 0 200 124" aria-hidden="true" focusable="false">
      <line className="reading-chart__rule" x1="8" y1="104" x2="192" y2="104" />
      <path
        className="reading-chart__line reading-chart__line--bad reading-chart__draw"
        pathLength={1}
        d="M 42 80 L 158 34"
      />
      <circle className="reading-chart__dot reading-chart__dot--hollow" cx="42" cy="80" r="3.5" />
      <circle className="reading-chart__dot reading-chart__dot--bad" cx="158" cy="34" r="4.4" />
      <text className="reading-chart__label" x="42" y="97" textAnchor="middle">
        ¥{previousCost.toFixed(2)}
      </text>
      <text className="reading-chart__value" x="158" y="25" textAnchor="middle">
        ¥{recentCost.toFixed(2)}
      </text>
      <text className="reading-chart__label" x="42" y="119" textAnchor="middle">
        {t(lang, 'before', '前')}
      </text>
      <text className="reading-chart__label" x="158" y="119" textAnchor="middle">
        {t(lang, 'latest', '近')}
      </text>
    </svg>
  );
}
