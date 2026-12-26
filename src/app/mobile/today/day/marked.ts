/** Text with its *key words* marked. */
interface Part {
  text: string;
  strong: boolean;
}

/** Splits marked text into words, each made of dark and soft parts. A stray or unpaired asterisk never reaches the screen. */
export function wordsOf(marked: string): Part[][] {
  const words: Part[][] = [];
  let word: Part[] = [];
  marked.split('*').forEach((piece, i) => {
    piece.split(/( +)/).forEach((bit) => {
      if (!bit) return;
      if (/^ +$/.test(bit)) {
        if (word.length) words.push(word);
        word = [];
      } else word.push({ text: bit, strong: i % 2 === 1 });
    });
  });
  if (word.length) words.push(word);
  return words;
}

/** Joining words: they carry nothing, so they dissolve instead of sliding through the others. */
const SMALL = new Set(
  'a an the in on at to of is are was it its and by for as with than has have be so but or है हैं था थी में की के का को से पर और तो भी ने यह ये वह हो ही'.split(
    ' ',
  ),
);

/** Words with a key that ignores capitals and punctuation, so "Air," in one line is the "air" of the next and can travel there. */
export function keyedWords(marked: string) {
  const seen = new Map<string, number>();
  return wordsOf(marked).map((parts) => {
    const word = parts.map((x) => x.text).join('');
    const core =
      word.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\u00a0]/gu, '') || word;
    const n = seen.get(core) ?? 0;
    seen.set(core, n + 1);
    return {
      key: SMALL.has(core) ? `${core}|${n}|${marked}` : `${core}|${n}`,
      parts,
    };
  });
}

const ARC = 13;
/** How far each word that swaps order with another steps aside on its way: up when it heads towards the end, down when it heads back. */
export function arcsOf(before: readonly string[], after: readonly string[]) {
  const arcs = new Map<string, number>();
  const kept = after.filter((k) => before.includes(k));
  kept.forEach((a, i) =>
    kept.slice(i + 1).forEach((b) => {
      if (before.indexOf(a) < before.indexOf(b)) return;
      arcs.set(a, ARC);
      arcs.set(b, -ARC);
    }),
  );
  return arcs;
}

export const plainOf = (marked: string) => marked.replace(/\*/g, '');
