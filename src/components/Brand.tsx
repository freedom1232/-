import type { MouseEvent } from 'react';
import type { Lang } from '../lib/i18n';

export function Mark({ className = '' }: { className?: string }) {
  return (
    <svg
      className={`mark ${className}`}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="8" cy="24.5" r="2.7" fill="currentColor" />
      <circle cx="16" cy="8" r="2.7" fill="currentColor" />
      <circle cx="24" cy="24.5" r="2.7" fill="currentColor" />
    </svg>
  );
}

export default function Brand({
  lang,
  asLink = true,
  onClick,
}: {
  lang: Lang;
  asLink?: boolean;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  const content = (
    <>
      <Mark />
      <span className="brand-name">COROLLARY</span>
      <span className="brand-cn" lang="zh-CN">
        明析
      </span>
    </>
  );

  if (!asLink) {
    return (
      <span className="brand" aria-label={lang === 'zh' ? '明析 Corollary' : 'Corollary 明析'}>
        {content}
      </span>
    );
  }

  return (
    <a
      href="#/"
      className="brand"
      aria-label={lang === 'zh' ? '明析 Corollary，返回首页' : 'Corollary 明析, back to home'}
      onClick={onClick}
    >
      {content}
    </a>
  );
}
