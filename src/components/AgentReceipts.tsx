import { t, type Lang } from '../lib/i18n';
import type { ToolReceipt } from '../lib/tools';

export default function AgentReceipts({
  receipts,
  lang,
  idPrefix = 'agent',
}: {
  receipts: ToolReceipt[];
  lang: Lang;
  idPrefix?: string;
}) {
  if (receipts.length === 0) return null;
  return (
    <details className="agent-receipts" data-agent-receipts>
      <summary>
        {t(
          lang,
          `Evidence · ${receipts.length}`,
          `依据 · ${receipts.length} 条`,
        )}
      </summary>
      <ul>
        {receipts.map((receipt, index) => (
          <li key={`${idPrefix}-${receipt.tool}-${index}`}>
            <code className="agent-receipt-tool">{receipt.tool}</code>
            <p className="agent-receipt-summary">{receipt.summary}</p>
            <code className="agent-receipt-args">
              {JSON.stringify(receipt.args)}
            </code>
          </li>
        ))}
      </ul>
    </details>
  );
}
