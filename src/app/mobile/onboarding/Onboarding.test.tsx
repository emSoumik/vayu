import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LanguageProvider } from '../../context/LanguageContext';
import { Onboarding } from './Onboarding';

describe('Onboarding touch behaviour', () => {
  afterEach(cleanup);

  it('opts the flow out of iOS long-press drag and selection, and a step that fits is not a scroller', () => {
    const { container } = render(
      <LanguageProvider>
        <Onboarding onDone={() => {}} onAqi={() => {}} />
      </LanguageProvider>,
    );
    expect(container.querySelector('.vy-onboarding')).not.toBeNull();
    const scroller = container.querySelector<HTMLElement>('.app-scroll');
    expect(scroller).not.toBeNull();
    // jsdom lays nothing out, so the welcome step "fits": it must not rubber-band.
    expect(scroller!.dataset.scrolls).toBe('false');
    expect(scroller!.style.overflowY).toBe('hidden');
    expect(scroller!.style.touchAction).toBe('pan-y pinch-zoom');
  });
});
