export function elementScale(el: HTMLElement | null): number {
  if (!el || !el.offsetWidth) return 1;
  const rect = el.getBoundingClientRect();
  return rect.width / el.offsetWidth || 1;
}
