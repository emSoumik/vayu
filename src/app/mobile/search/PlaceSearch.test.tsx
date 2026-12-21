import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../context/LanguageContext';
import { PlacesProvider } from '../../context/PlacesContext';
import { PlaceSearch } from './PlaceSearch';

describe('PlaceSearch scroll & row polish', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('locks results scrolling vertically, resets accidental scrollLeft, and keeps row fills inside bounds', () => {
    const { container } = render(
      <LanguageProvider>
        <PlacesProvider>
          <PlaceSearch mode="inline" onPick={() => {}} />
        </PlacesProvider>
      </LanguageProvider>,
    );

    const scroller = container.querySelector<HTMLElement>(
      '[data-place-search-scroll]',
    );
    expect(scroller).not.toBeNull();
    expect(scroller!.style.overflowX).toBe('hidden');
    expect(scroller!.style.overscrollBehaviorX).toBe('none');
    expect(scroller!.style.touchAction).toBe('pan-y pinch-zoom');

    Object.defineProperty(scroller!, 'scrollLeft', {
      writable: true,
      value: 18,
    });
    fireEvent.scroll(scroller!);
    expect(scroller!.scrollLeft).toBe(0);

    const row = container.querySelector<HTMLElement>('.place-search-row');
    expect(row).not.toBeNull();
    expect(row!.style.touchAction).toBe('pan-y');

    const fill = row!.querySelector<HTMLElement>('.place-search-press');
    expect(fill).not.toBeNull();
    expect(fill!.style.left).toBe('0px');
    expect(fill!.style.right).toBe('0px');
  });
});
