import { useState } from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../../context/LanguageContext';
import { Dock, type Tab } from './Dock';

function Host({ initial = 'today', onIntent }: { initial?: Tab; onIntent?: (t: Tab) => void }) {
  const [tab, setTab] = useState<Tab>(initial);
  return (
    <LanguageProvider>
      <Dock tab={tab} onTab={setTab} onIntent={onIntent} framed />
    </LanguageProvider>
  );
}

describe('Dock', () => {
  afterEach(cleanup);

  it('renders all four tabs with accessible names and keeps active width invariant via widest-label sizer', async () => {
    const user = userEvent.setup();
    render(<Host />);

    const tablist = screen.getByRole('tablist');
    const tabs = within(tablist).getAllByRole('tab');
    expect(tabs.map((t) => t.getAttribute('aria-label'))).toEqual(['Today', 'Routes', 'Trends', 'You']);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(tabs[0]).toHaveAttribute('tabindex', '0');
    expect(tabs[1]).toHaveAttribute('tabindex', '-1');

    const slot = tablist.querySelector('[data-dock-label-slot]');
    expect(slot).toBeTruthy();
    expect(slot).toHaveAttribute('aria-hidden', 'true');
    // All 4 tab labels live in the same grid cell as hidden sizers plus the active visible label.
    const spans = Array.from(slot!.querySelectorAll('span'));
    expect(spans.filter((el) => el.style.visibility === 'hidden').map((el) => el.textContent)).toEqual([
      'Today',
      'Routes',
      'Trends',
      'You',
    ]);
    expect(spans.filter((el) => el.style.visibility !== 'hidden').map((el) => el.textContent)).toEqual(['Today']);

    await user.click(screen.getByRole('tab', { name: 'Trends' }));
    expect(screen.getByRole('tab', { name: 'Trends' })).toHaveAttribute('aria-selected', 'true');
    expect(tablist.querySelectorAll('[data-dock-label-slot]')).toHaveLength(1);
    const activeSlot = tablist.querySelector('[data-dock-label-slot]')!;
    expect(
      Array.from(activeSlot.querySelectorAll('span'))
        .filter((el) => el.style.visibility !== 'hidden')
        .map((el) => el.textContent),
    ).toEqual(['Trends']);
  });

  it('supports roving keyboard navigation with ArrowRight, ArrowLeft, Home, and End', async () => {
    const user = userEvent.setup();
    const onIntent = vi.fn();
    render(<Host onIntent={onIntent} />);

    const today = screen.getByRole('tab', { name: 'Today' });
    today.focus();
    expect(today).toHaveFocus();

    await user.keyboard('{ArrowRight}');
    const routes = screen.getByRole('tab', { name: 'Routes' });
    expect(routes).toHaveAttribute('aria-selected', 'true');
    expect(routes).toHaveFocus();

    await user.keyboard('{End}');
    const you = screen.getByRole('tab', { name: 'You' });
    expect(you).toHaveAttribute('aria-selected', 'true');
    expect(you).toHaveFocus();

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Today' })).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'You' })).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{Home}');
    expect(screen.getByRole('tab', { name: 'Today' })).toHaveAttribute('aria-selected', 'true');
    expect(onIntent).toHaveBeenCalledWith('routes');
  });
});
