import { createRef } from 'react';
import { cleanup, render } from '@testing-library/react';
import { motionValue } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RouteSheet } from './RouteSheet';

function makeTouchEvent(
  type: string,
  target: EventTarget,
  clientY: number,
  identifier = 1,
): Event {
  const evt = new Event(type, { bubbles: true, cancelable: true });
  const touch = { identifier, clientY, target };
  Object.defineProperty(evt, 'touches', {
    value: type === 'touchend' || type === 'touchcancel' ? [] : [touch],
  });
  Object.defineProperty(evt, 'changedTouches', { value: [touch] });
  Object.defineProperty(evt, 'timeStamp', { value: performance.now() });
  return evt;
}

describe('RouteSheet touch scrolling', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('claims downward touch pulls at full + scrollTop 0, keeps upward scroll native, and unlocks scroll on short viewports', () => {
    const y = motionValue(0);
    const scrollRef = createRef<HTMLDivElement>();
    const onDetent = vi.fn();
    const onSettle = vi.fn();

    const { rerender } = render(
      <RouteSheet
        y={y}
        ys={{ full: 0, half: 220, peek: 460 }}
        height={600}
        top={60}
        detent="full"
        onDetent={onDetent}
        onSettle={onSettle}
        grabberLabel="Routes sheet"
        header={<div>Header</div>}
        scrollRef={scrollRef}
      >
        <div data-testid="sheet-body">Content</div>
      </RouteSheet>,
    );

    const scroller = scrollRef.current!;
    expect(scroller.style.overflowX).toBe('hidden');
    expect(scroller.style.overflowY).toBe('auto');

    Object.defineProperty(scroller, 'scrollTop', { writable: true, value: 0 });
    scroller.dispatchEvent(makeTouchEvent('touchstart', scroller, 100));
    const pullDown = makeTouchEvent('touchmove', scroller, 160);
    scroller.dispatchEvent(pullDown);
    expect(pullDown.defaultPrevented).toBe(true);
    expect(y.get()).toBeGreaterThan(0);
    scroller.dispatchEvent(makeTouchEvent('touchend', scroller, 160));

    y.set(0);
    scroller.dispatchEvent(makeTouchEvent('touchstart', scroller, 200));
    const scrollUp = makeTouchEvent('touchmove', scroller, 140);
    scroller.dispatchEvent(scrollUp);
    expect(scrollUp.defaultPrevented).toBe(false);
    expect(y.get()).toBe(0);
    scroller.dispatchEvent(makeTouchEvent('touchend', scroller, 140));

    // Short viewport: half fills the sheet height, so scroll must stay unlocked.
    rerender(
      <RouteSheet
        y={y}
        ys={{ full: 0, half: 0, peek: 200 }}
        height={320}
        top={60}
        detent="half"
        onDetent={onDetent}
        onSettle={onSettle}
        grabberLabel="Routes sheet"
        header={<div>Header</div>}
        scrollRef={scrollRef}
      >
        <div data-testid="sheet-body">Content</div>
      </RouteSheet>,
    );
    expect(scrollRef.current!.style.overflowY).toBe('auto');
  });
});
