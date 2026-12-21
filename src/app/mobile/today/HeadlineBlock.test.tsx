import { act, render } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { HeadlineBlock } from './HeadlineBlock';

const EN_FLOOR = Math.ceil(24 * 1.2) + 4 + Math.ceil(15 * 1.5) * 2;
const HI_FLOOR = Math.ceil(24 * 1.4) + 4 + Math.ceil(15 * 1.65) * 2;

let measuredHeight = 85;
let triggerResize: (() => void) | null = null;

beforeAll(() => {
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
      triggerResize = () =>
        cb(
          [
            {
              borderBoxSize: [{ blockSize: measuredHeight, inlineSize: 350 }],
              contentRect: { height: measuredHeight },
            } as unknown as ResizeObserverEntry,
          ],
          this as unknown as ResizeObserver,
        );
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;

  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get() {
      return measuredHeight;
    },
  });
});

afterEach(() => {
  measuredHeight = 85;
  triggerResize = null;
});

describe('HeadlineBlock', () => {
  it('reserves the exact two-tier floor before data loads so nothing shifts on load', () => {
    measuredHeight = 0;
    const { container, getByRole } = render(
      <HeadlineBlock
        ready={false}
        lead=""
        detail={null}
        lang="en"
        loadingLabel="Loading"
      />,
    );
    expect(getByRole('status')).toHaveAttribute('aria-busy', 'true');
    expect((container.firstChild as HTMLElement).style.minHeight).toBe(
      `${EN_FLOOR}px`,
    );
  });

  it('ratchets up for taller content and never shrinks back down when scrubbing to shorter text', () => {
    measuredHeight = EN_FLOOR;
    const { container, rerender } = render(
      <HeadlineBlock
        ready
        lead="Crisp, clear air in Reykjavik this morning."
        detail="Holding clear for the next few hours."
        lang="en"
        loadingLabel="Loading"
      />,
    );
    const outer = container.firstChild as HTMLElement;
    expect(outer.style.minHeight).toBe(`${EN_FLOOR}px`);

    measuredHeight = 128;
    act(() => {
      rerender(
        <HeadlineBlock
          ready
          lead="Heavy, unhealthy air in Delhi this morning."
          detail="Easing up a bit from 1 pm. Skip hard outdoor workouts, shut windows, and wear an N95 outside."
          lang="en"
          loadingLabel="Loading"
        />,
      );
      triggerResize?.();
    });
    expect(outer.style.minHeight).toBe('128px');

    measuredHeight = 42;
    act(() => {
      rerender(
        <HeadlineBlock
          ready
          lead="Fair air in Delhi at 9 am."
          detail={null}
          lang="en"
          loadingLabel="Loading"
        />,
      );
      triggerResize?.();
    });
    expect(outer.style.minHeight).toBe('128px');
  });

  it('resets its floor cleanly when the language switches to taller Indic line heights', () => {
    measuredHeight = 140;
    const { container, rerender } = render(
      <HeadlineBlock
        ready
        lead="Clean air in Tokyo right now."
        detail="A good time to be outside."
        lang="en"
        loadingLabel="Loading"
      />,
    );
    const outer = container.firstChild as HTMLElement;
    expect(outer.style.minHeight).toBe('140px');

    measuredHeight = HI_FLOOR;
    act(() => {
      rerender(
        <HeadlineBlock
          ready
          lead="Tokyo में अभी हवा साफ़ है।"
          detail="बाहर निकलने का अच्छा समय है।"
          lang="hi"
          loadingLabel="लोड हो रहा है"
        />,
      );
      triggerResize?.();
    });
    expect(outer.style.minHeight).toBe(`${HI_FLOOR}px`);
    expect(HI_FLOOR).toBeGreaterThan(EN_FLOOR);
  });

  it('resets its ratchet when switching places so a tall city leaves no dead space under a short one', () => {
    measuredHeight = 136;
    const { container, rerender } = render(
      <HeadlineBlock
        ready
        lead="Heavy, unhealthy air in Delhi right now."
        detail="Skip hard outdoor workouts."
        lang="en"
        loadingLabel="Loading"
        resetKey="delhi"
      />,
    );
    const outer = container.firstChild as HTMLElement;
    expect(outer.style.minHeight).toBe('136px');

    measuredHeight = EN_FLOOR;
    act(() => {
      rerender(
        <HeadlineBlock
          ready
          lead="Crisp, clear air in Zurich right now."
          detail="Holding clear for the next few hours."
          lang="en"
          loadingLabel="Loading"
          resetKey="zurich"
        />,
      );
      triggerResize?.();
    });
    expect(outer.style.minHeight).toBe(`${EN_FLOOR}px`);
  });

  it('sets min-width: 0 and break-word wrapping so long place names never overflow', () => {
    const { container, getByText } = render(
      <HeadlineBlock
        ready
        lead="Clean, easy air in Thiruvananthapuram right now."
        detail="Holding clear for the next few hours."
        lang="en"
        loadingLabel="Loading"
      />,
    );
    const outer = container.firstChild as HTMLElement;
    expect(outer.style.minWidth).toBe('0');
    expect(getByText(/Thiruvananthapuram/).style.overflowWrap).toBe(
      'break-word',
    );
  });
});
