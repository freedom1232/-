import { t, useLanguage } from '../lib/i18n';

export type StorageNoticeKind = 'lost' | 'unsaved';

/**
 * A slim inline notice under the top bar. `unsaved` means the browser refused to
 * persist the upload (private mode, blocked IndexedDB); `lost` means an earlier
 * upload is gone and the built-in sample is shown instead. It never covers the
 * page — it is a normal block row that scrolls away with the content.
 */
export default function StorageNotice({ kind }: { kind: StorageNoticeKind | null }) {
  const { lang } = useLanguage();
  if (!kind) return null;
  return (
    <p className="storage-notice" role="status">
      {kind === 'unsaved'
        ? t(
            lang,
            'This browser could not save the upload. It still works in this tab, but reloading returns to the sample table.',
            '本浏览器无法保存本次上传。这个标签页内仍可使用，但刷新后会回到样例数据。',
          )
        : t(
            lang,
            'The CSV uploaded earlier is no longer in this browser. The built-in sample is shown instead — upload the file again in Configure.',
            '上一次上传的 CSV 已不在这个浏览器里。当前显示的是内置样本，可在配置分析里重新上传。',
          )}
    </p>
  );
}
