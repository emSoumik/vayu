/** Type size of the line under the paragraph, which the sheet's heading starts at. */
export const LINE_SIZE = 17;

/** Where a line stands on screen (client px), for the sheet to grow out of. */
export interface LineBox {
  line: DOMRect;
  /** Its large words. */
  words: DOMRect;
}

export function boxOf(el: HTMLElement): LineBox {
  const range = document.createRange();
  range.selectNodeContents(el.firstElementChild ?? el);
  const line = el.getBoundingClientRect();
  return {
    line,
    words: range.getClientRects?.()[0] ? range.getBoundingClientRect() : line,
  };
}
