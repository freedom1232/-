import { insights, raw } from '../lib/sample';
import { t, tx, useLanguage } from '../lib/i18n';
import type { Bi } from '../lib/i18n';

const contentLabels: Record<string, Bi> = {
  视频: { en: 'Video', zh: '视频' },
  问答: { en: 'Q&A', zh: '问答' },
  图文: { en: 'Image + text', zh: '图文' },
  直播: { en: 'Live', zh: '直播' },
};

function FlowExample() {
  const { lang } = useLanguage();
  const labels = [
    t(lang, 'Raw table', '原始表'),
    t(lang, 'Compare', '怎么比'),
    t(lang, 'Change breakdown', '变化来自哪里'),
    t(lang, 'Check anomaly', '查异常'),
    t(lang, '5 findings', '5 条发现'),
  ];
  const details = [
    t(lang, '768 rows', '768 行'),
    t(lang, '4 vs 4 weeks', '4 周 vs 4 周'),
    t(lang, '67% video', '视频占 67%'),
    '14.6% vs 31.9%',
    t(lang, 'with evidence', '带证据'),
  ];
  return (
    <svg className="dd-svg dd-svg--flow" viewBox="0 0 640 130" role="img" aria-label={t(lang, 'Five steps from raw table to five findings', '从原始表到 5 条发现的五个步骤')}>
      <defs>
        <marker id="dd-flow-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 Z" fill="currentColor" opacity="0.45" />
        </marker>
      </defs>
      {labels.map((label, index) => {
        const x = 8 + index * 128;
        return (
          <g key={label} transform={`translate(${x}, 20)`}>
            <rect width="108" height="88" rx="18" fill="rgba(255,255,255,0.34)" stroke="currentColor" strokeOpacity="0.18" />
            <circle cx="21" cy="24" r="12" fill="currentColor" opacity="0.1" />
            <text x="21" y="28" textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)" fill="currentColor">
              {String(index).padStart(2, '0')}
            </text>
            <text x="16" y="51" fontSize="15" fontWeight="600" fill="currentColor">{label}</text>
            <text x="16" y="71" fontSize="10.5" fill="currentColor" opacity="0.65">{details[index]}</text>
            {index < labels.length - 1 && (
              <line x1="110" y1="44" x2="121" y2="44" stroke="currentColor" strokeOpacity="0.4" markerEnd="url(#dd-flow-arrow)" />
            )}
          </g>
        );
      })}
    </svg>
  );
}

function RowsExample() {
  const { lang } = useLanguage();
  const rows = [
    { date: '2026-09-21', type: '图文', channel: '推荐', impressions: '60,563', reads: '24,842', leads: '280', spend: '¥498.31' },
    { date: '2026-09-21', type: '图文', channel: '推荐', impressions: '57,428', reads: '20,653', leads: '208', spend: '¥474.47' },
    { date: '2026-09-21', type: '图文', channel: '推荐', impressions: '57,502', reads: '19,199', leads: '180', spend: '¥487.94' },
  ];
  const typeLabel = (type: string) => (lang === 'en' ? 'Image + text' : type);
  const channelLabel = (channel: string) => (lang === 'en' ? 'Recommendation' : channel);
  return (
    <div className="dd-table-wrap" role="img" aria-label={t(lang, 'Three example rows from the raw data table', '原始数据表中的三行示例')}>
      <table className="dd-table">
        <thead>
          <tr>
            <th>{t(lang, 'Date', '日期')}</th>
            <th>{t(lang, 'Content', '内容')}</th>
            <th>{t(lang, 'Channel', '渠道')}</th>
            <th>{t(lang, 'Impressions', '曝光')}</th>
            <th>{t(lang, 'Reads', '阅读')}</th>
            <th>{t(lang, 'Leads', '咨询')}</th>
            <th>{t(lang, 'Spend', '花费')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              <td>{row.date}</td>
              <td>{typeLabel(row.type)}</td>
              <td>{channelLabel(row.channel)}</td>
              <td>{row.impressions}</td>
              <td>{row.reads}</td>
              <td>{row.leads}</td>
              <td>{row.spend}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function WindowExample() {
  const { lang } = useLanguage();
  const previous = raw.periods.previous.read_rate;
  const recent = raw.periods.recent.read_rate;
  const max = 0.4;
  const base = 126;
  const bar = (value: number) => (value / max) * 88;
  return (
    <svg className="dd-svg dd-svg--bars" viewBox="0 0 640 154" role="img" aria-label={t(lang, 'Read-through was 36.1% in the prior four weeks and 32.7% in the latest four weeks', '前 4 周阅读率为 36.1%，最近 4 周为 32.7%')}>
      <line x1="86" y1={base} x2="590" y2={base} stroke="currentColor" strokeOpacity="0.22" />
      <g transform="translate(125 0)">
        <rect x="0" y={base - bar(previous)} width="132" height={bar(previous)} rx="14" fill="#9cbfd8" />
        <text x="66" y={base - bar(previous) - 13} textAnchor="middle" fontSize="27" fontFamily="var(--font-display)" fill="currentColor">{`${(previous * 100).toFixed(1)}%`}</text>
        <text x="66" y="148" textAnchor="middle" fontSize="12" fill="currentColor" opacity="0.68">{t(lang, 'Prior 4 weeks', '前 4 周')}</text>
      </g>
      <g transform="translate(390 0)">
        <rect x="0" y={base - bar(recent)} width="132" height={bar(recent)} rx="14" fill="#355a98" />
        <text x="66" y={base - bar(recent) - 13} textAnchor="middle" fontSize="27" fontFamily="var(--font-display)" fill="currentColor">{`${(recent * 100).toFixed(1)}%`}</text>
        <text x="66" y="148" textAnchor="middle" fontSize="12" fill="currentColor" opacity="0.68">{t(lang, 'Latest 4 weeks', '最近 4 周')}</text>
      </g>
    </svg>
  );
}

function DriverExample() {
  const { lang } = useLanguage();
  const maxChange = Math.max(...raw.by_content.map((row) => Math.abs(row.change)));
  return (
    <svg className="dd-svg dd-svg--driver" viewBox="0 0 640 154" role="img" aria-label={t(lang, 'Video lost 2,190 leads, 67 percent of the total net decline; Q&A 616, image and text 467, live 12', '视频咨询减少 2,190 条，占全部咨询净降幅的 67%；问答 616 条，图文 467 条，直播 12 条')}>
      {raw.by_content.map((row, index) => {
        const y = 18 + index * 33;
        const width = (Math.abs(row.change) / maxChange) * 350;
        return (
          <g key={row.label}>
            <text x="6" y={y + 19} fontSize="14" fill="currentColor">{tx(contentLabels[row.label] ?? { en: row.label, zh: row.label }, lang)}</text>
            <rect x="110" y={y + 4} width="350" height="23" rx="11.5" fill="currentColor" opacity="0.07" />
            <rect x="110" y={y + 4} width={width} height="23" rx="11.5" fill={index === 0 ? '#566b16' : '#a6b89d'} />
            <text x="470" y={y + 20} fontSize="13" fill="currentColor" opacity="0.78">{`−${Math.abs(row.change).toLocaleString()}`}</text>
            {index === 0 && (
              <text x="571" y={y + 20} fontSize="12" fontWeight="700" fill="#566b16">67%</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function AnomalyExample() {
  const { lang } = useLanguage();
  const series = raw.anomaly.weekly;
  const values = series.map((point) => point.read_rate);
  const width = 560;
  const height = 112;
  const left = 52;
  const top = 14;
  const max = 0.4;
  const x = (index: number) => left + (index / (series.length - 1)) * width;
  const y = (value: number) => top + height - (value / max) * height;
  const line = values.map((value, index) => `${x(index).toFixed(1)},${y(value).toFixed(1)}`).join(' ');
  const index = series.findIndex((point) => point.date === '2026-11-23');
  const median = raw.anomaly.median;
  return (
    <svg className="dd-svg dd-svg--line" viewBox="0 0 640 164" role="img" aria-label={t(lang, 'Weekly video read-through on recommendation. It drops sharply on 23 November to 14.6 percent; the median is 31.9 percent.', '推荐渠道的视频阅读率按周变化；11 月 23 日跌到 14.6%，中位数为 31.9%')}>
      {[0.1, 0.2, 0.3, 0.4].map((tick) => (
        <g key={tick}>
          <line x1={left} y1={y(tick)} x2={left + width} y2={y(tick)} stroke="currentColor" strokeOpacity="0.1" />
          <text x="42" y={y(tick) + 4} textAnchor="end" fontSize="10" fill="currentColor" opacity="0.5">{`${Math.round(tick * 100)}%`}</text>
        </g>
      ))}
      <line x1={left} y1={y(median)} x2={left + width} y2={y(median)} stroke="#8b651b" strokeDasharray="6 6" strokeWidth="1.5" />
      <text x={left + width} y={y(median) - 7} textAnchor="end" fontSize="11" fill="#8b651b">{t(lang, 'median 31.9%', '中位数 31.9%')}</text>
      <polyline points={line} fill="none" stroke="#1f456b" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {series.map((point, i) => (
        <circle key={point.date} cx={x(i)} cy={y(point.read_rate)} r={i === index ? 6 : 2.5} fill={i === index ? '#bf4528' : '#1f456b'} />
      ))}
      <circle cx={x(index)} cy={y(values[index])} r="11" fill="none" stroke="#bf4528" strokeOpacity="0.4" />
      <text x={x(index)} y={y(values[index]) + 27} textAnchor="middle" fontSize="13" fontWeight="700" fill="#bf4528">14.6%</text>
      <text x={left} y="158" fontSize="10.5" fill="currentColor" opacity="0.55">21 Sep</text>
      <text x={x(index)} y="158" textAnchor="middle" fontSize="10.5" fill="#bf4528">23 Nov</text>
      <text x={left + width} y="158" textAnchor="end" fontSize="10.5" fill="currentColor" opacity="0.55">7 Dec</text>
    </svg>
  );
}

function ReceiptExample() {
  const { lang } = useLanguage();
  const insight = insights[0]!;
  return (
    <div className="dd-receipt-card" role="img" aria-label={t(lang, 'An example finding card with a conclusion, evidence, caveat and next check', '一张发现卡片示例，包含结论、证据、边界和下一步')}>
      <p className="dd-receipt-meta">
        {insight.index} · {tx(insight.typeLabel, lang)} · {t(lang, 'Recalculable from the source table', '可由原表复算')}
      </p>
      <h3>{tx(insight.title, lang)}</h3>
      <p className="dd-receipt-summary">{tx(insight.summary, lang)}</p>
      <dl className="dd-receipt-dl">
        <div>
          <dt>{t(lang, 'Evidence', '证据')}</dt>
          <dd>{insight.evidence.slice(0, 2).map((item) => `${tx(item.label, lang)} ${tx(item.value, lang)}`).join(' · ')}</dd>
        </div>
        <div>
          <dt>{t(lang, 'Caveat', '边界')}</dt>
          <dd>{tx(insight.caveat, lang)}</dd>
        </div>
      </dl>
      <p className="dd-receipt-next">
        <span>{t(lang, 'Next check', '下一步检查')}</span>
        {tx(insight.action, lang)}
      </p>
    </div>
  );
}

export default function DescentExample({ id }: { id: string }) {
  switch (id) {
    case 'cover':
      return <FlowExample />;
    case 'rows':
      return <RowsExample />;
    case 'window':
      return <WindowExample />;
    case 'driver':
      return <DriverExample />;
    case 'exception':
      return <AnomalyExample />;
    case 'receipt':
      return <ReceiptExample />;
    default:
      return null;
  }
}
