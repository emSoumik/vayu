import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PullRefresh } from './PullRefresh';

/** A jsdom page with the scroller the pull listens on. */
function mount(onRefresh = vi.fn(), loading = false) {
  const view = render(
    <div className="app-scroll" data-testid="scroller">
      <PullRefresh
        onRefresh={onRefresh}
        loading={loading}
        color="#FFFFFF"
        label="Refresh"
      >
        <p>content</p>
      </PullRefresh>
    </div>,
  );
  return { onRefresh, host: screen.getByTestId('scroller'), view };
}

/** jsdom has no Touch constructor: a plain event that carries the fields the handlers read. */
function touch(
  host: HTMLElement,
  type: 'touchstart' | 'touchmove' | 'touchend',
  x: number,
  y: number,
  timeStamp = 0,
) {
  const e = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(e, 'touches', {
    value:
      type === 'touchend' ? [] : [{ identifier: 1, clientX: x, clientY: y }],
  });
  Object.defineProperty(e, 'timeStamp', { value: timeStamp });
  act(() => {
    host.dispatchEvent(e);
  });
  return e;
}

/** The same for a mouse: jsdom has no PointerEvent either. */
function pointer(
  target: Element,
  type: 'pointerdown' | 'pointermove' | 'pointerup',
  x: number,
  y: number,
  timeStamp: number,
) {
  const e = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperties(e, {
    pointerType: { value: 'mouse' },
    pointerId: { value: 7 },
    button: { value: 0 },
    clientX: { value: x },
    clientY: { value: y },
    timeStamp: { value: timeStamp },
  });
  act(() => {
    target.dispatchEvent(e);
  });
}

afterEach(() => vi.useRealTimers());

describe('PullRefresh', () => {
  it('refreshes when a pull from the top is let go past the threshold, and owns the gesture', () => {
    const { onRefresh, host } = mount();
    touch(host, 'touchstart', 100, 100);
    const first = touch(host, 'touchmove', 100, 140, 16);
    expect(first.defaultPrevented).toBe(true);
    touch(host, 'touchmove', 100, 300, 120);
    touch(host, 'touchend', 100, 300, 130);
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('does nothing when it is let go early, and springs back', () => {
    const { onRefresh, host } = mount();
    touch(host, 'touchstart', 100, 100);
    touch(host, 'touchmove', 100, 150, 16);
    touch(host, 'touchmove', 100, 190, 80);
    touch(host, 'touchend', 100, 190, 90);
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it('leaves the page alone when it is scrolled down, when the drag goes up, and when it goes sideways', () => {
    const { onRefresh, host } = mount();
    host.scrollTop = 40;
    touch(host, 'touchstart', 100, 100);
    expect(touch(host, 'touchmove', 100, 300, 50).defaultPrevented).toBe(false);
    touch(host, 'touchend', 100, 300, 60);

    host.scrollTop = 0;
    touch(host, 'touchstart', 100, 300);
    expect(touch(host, 'touchmove', 100, 200, 50).defaultPrevented).toBe(false);
    touch(host, 'touchend', 100, 200, 60);

    touch(host, 'touchstart', 100, 100);
    expect(touch(host, 'touchmove', 160, 112, 50).defaultPrevented).toBe(false);
    expect(touch(host, 'touchmove', 200, 300, 70).defaultPrevented).toBe(false);
    touch(host, 'touchend', 200, 300, 80);
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it('is pulled by a mouse too, but not from the hour dial', () => {
    const onRefresh = vi.fn();
    render(
      <div className="app-scroll" data-testid="scroller">
        <PullRefresh
          onRefresh={onRefresh}
          loading={false}
          color="#FFFFFF"
          label="Refresh"
        >
          <div role="slider" aria-valuenow={1} data-testid="dial">
            dial
          </div>
          <p data-testid="plain">content</p>
        </PullRefresh>
      </div>,
    );
    const host = screen.getByTestId('scroller');
    const drag = (target: Element) => {
      pointer(target, 'pointerdown', 100, 100, 0);
      pointer(target, 'pointermove', 100, 140, 16);
      pointer(target, 'pointermove', 100, 320, 120);
      pointer(target, 'pointerup', 100, 320, 130);
    };
    drag(screen.getByTestId('dial'));
    expect(onRefresh).not.toHaveBeenCalled();
    drag(screen.getByTestId('plain'));
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(host).toBeTruthy();
  });

  it('has a Refresh button for keyboard and screen-reader users', () => {
    const { onRefresh } = mount();
    const button = screen.getByRole('button', { name: 'Refresh' });
    fireEvent.click(button);
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('marks itself busy while it is refreshing', () => {
    const { host } = mount(vi.fn(), true);
    expect(screen.getByRole('button', { name: 'Refresh' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    expect(host).toBeTruthy();
  });
});
