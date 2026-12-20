// React Bits 移植共用工具。拆分后的片段保留原始空白（英文词尾空格、中文逐字），
// 片段 textContent 拼接后与原文逐字符一致，QA 与打印都能拿到完整文案。

export type SplitMode = 'words' | 'chars';

export function splitPieces(text: string, mode: SplitMode): string[] {
  if (mode === 'chars') return Array.from(text);
  const words = text.split(' ');
  return words.map((word, index) => (index < words.length - 1 ? `${word} ` : word));
}
