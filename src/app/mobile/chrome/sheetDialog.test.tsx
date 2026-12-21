import { afterEach, describe, expect, it } from 'vitest';
import { elementScale } from '../measure';
import {
  acquireBackgroundInert,
  releaseBackgroundInert,
  resetDialogInertForTest,
  shouldDismissSheet,
} from './sheetDialog';

describe('sheetDialog', () => {
  afterEach(() => {
    resetDialogInertForTest();
    document.body.innerHTML = '';
  });

  it('ref-counts background inert across stacked dialogs and clears only when the last closes', () => {
    document.body.innerHTML =
      '<div data-app-content="">main</div><div data-app-content="">dock</div>';
    const nodes = Array.from(
      document.querySelectorAll<HTMLElement>('[data-app-content]'),
    );

    acquireBackgroundInert();
    expect(nodes.every((n) => n.hasAttribute('inert'))).toBe(true);

    acquireBackgroundInert();
    expect(nodes.every((n) => n.hasAttribute('inert'))).toBe(true);

    releaseBackgroundInert();
    expect(nodes.every((n) => n.hasAttribute('inert'))).toBe(true);

    releaseBackgroundInert();
    expect(nodes.every((n) => !n.hasAttribute('inert'))).toBe(true);
  });

  it('dismisses sheets on distance threshold or fast flick, not tiny slow drags', () => {
    expect(shouldDismissSheet(120, 0, 500)).toBe(true);
    expect(shouldDismissSheet(15, 520, 500)).toBe(true);
    expect(shouldDismissSheet(15, 150, 500)).toBe(false);
    expect(shouldDismissSheet(8, 600, 500)).toBe(false);
    expect(shouldDismissSheet(95, 0, 240)).toBe(true);
  });
});

describe('elementScale', () => {
  it('returns 1 for null or unlaid-out elements and computes scale ratio when transformed', () => {
    expect(elementScale(null)).toBe(1);

    const el = document.createElement('div');
    Object.defineProperty(el, 'offsetWidth', { configurable: true, value: 0 });
    expect(elementScale(el)).toBe(1);

    Object.defineProperty(el, 'offsetWidth', {
      configurable: true,
      value: 400,
    });
    el.getBoundingClientRect = () => ({ width: 200 }) as DOMRect;
    expect(elementScale(el)).toBe(0.5);
  });
});
