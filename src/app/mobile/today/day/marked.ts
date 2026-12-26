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

export const plainOf = (marked: string) => marked.replace(/\*/g, '');
