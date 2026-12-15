import { serializeStats, type Store } from '@qt/core';
export const cleanName = (n: string) => n.trim().replace(/[^\w \-]/g, '').slice(0, 40).trim() || '80in8-stats';
/** Browser can't silently write into a folder, so this downloads the full history as <name>.txt. */
export function downloadStats(s: Store, name: string) {
  const url = URL.createObjectURL(new Blob([serializeStats(s)], { type: 'text/plain' }));
  const a = document.createElement('a'); a.href = url; a.download = `${cleanName(name)}.txt`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
