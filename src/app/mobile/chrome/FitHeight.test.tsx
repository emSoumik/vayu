import { act, render, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

// jsdom lays nothing out: give the box a size by hand (30px per child), and drive the ResizeObserver ourselves.
let width = 320;
let notify: (() => void) | null = null;

beforeAll(() => {
  // The shared setup defines these as writable, not configurable: assign, don't stub.
  window.matchMedia = ((query: string) => ({
    matches: query.includes('reduce'),
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
  globalThis.ResizeObserver = class {
    constructor(cb: ResizeObserverCallback) {
      notify = () =>
        cb(
          [
            {
              borderBoxSize: [{ blockSize: 0, inlineSize: 0 }],
              contentRect: { height: 0 },
            } as unknown as ResizeObserverEntry,
          ],
          this as unknown as ResizeObserver,
        );
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
    configurable: true,
    get: () => width,
  });
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get(this: HTMLElement) {
      return this.children.length * 30;
    },
  });
});

afterEach(() => {
  width = 320;
  notify = null;
});

describe('FitHeight', () => {
  it('takes the height of its content', async () => {
    const { FitHeight } = await import('./FitHeight');
    const { container } = render(
      <FitHeight>
        <p>One line</p>
        <p>Another</p>
      </FitHeight>,
    );
    await waitFor(() =>
      expect((container.firstChild as HTMLElement).style.height).toBe('60px'),
    );
  });

  it('closes to nothing when its content goes, instead of keeping the room it had', async () => {
    const { FitHeight } = await import('./FitHeight');
    const { container, rerender } = render(
      <FitHeight>
        <p>Hint</p>
      </FitHeight>,
    );
    await waitFor(() =>
      expect((container.firstChild as HTMLElement).style.height).toBe('30px'),
    );
    rerender(<FitHeight>{null}</FitHeight>);
    act(() => notify?.());
    await waitFor(() =>
      expect((container.firstChild as HTMLElement).style.height).toBe('0px'),
    );
  });

  it('stays auto while nothing is laid out (hidden, or not measured yet)', async () => {
    width = 0;
    const { FitHeight } = await import('./FitHeight');
    const { container } = render(
      <FitHeight>
        <p>Hidden</p>
      </FitHeight>,
    );
    // Give the frame loop its turn: a height would have been written by now.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect((container.firstChild as HTMLElement).style.height).toBe('auto');
  });
});
