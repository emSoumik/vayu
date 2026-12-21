function isAscii(s: string): boolean {
  for (let i = 0; i < s.length; i += 1) {
    if (s.charCodeAt(i) > 0x7f) return false;
  }
  return true;
}
const WORD_BOUNDARY_RE = /[\s\-'.,/(]/;

function findWordHit(norm: string, q: string): number {
  let hit = -1;
  for (
    let from = norm.indexOf(q);
    from >= 0;
    from = norm.indexOf(q, from + 1)
  ) {
    if (hit < 0) hit = from;
    if (from === 0 || WORD_BOUNDARY_RE.test(norm[from - 1])) {
      return from;
    }
  }
  return hit;
}

/** Where `query` sits in `text`, ignoring case and accents: [start, end) in `text`'s own indices, or null. A hit at the start of a word wins over one inside a word. */
export function matchRange(
  text: string,
  query: string,
): [number, number] | null {
  if (isAscii(query) && isAscii(text)) {
    const q = query.toLowerCase().replace(/\s+/g, ' ').trim();
    if (!q) return null;
    const hit = findWordHit(text.toLowerCase(), q);
    return hit < 0 ? null : [hit, hit + q.length];
  }
  const q = query
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
  if (!q) return null;
  let norm = '';
  const origin: number[] = [];
  let at = 0;
  for (const ch of text) {
    const n = ch.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    for (let k = 0; k < n.length; k += 1) origin.push(at);
    norm += n;
    at += ch.length;
  }
  const hit = findWordHit(norm, q);
  if (hit < 0) return null;
  const start = origin[hit];
  const last = origin[hit + q.length - 1];
  const end = last + ((text.codePointAt(last) ?? 0) > 0xffff ? 2 : 1);
  return [start, end];
}
