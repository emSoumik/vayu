import { useState } from 'react';
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../context/LanguageContext';
import { Dock } from './Dock';
import type { Tab } from './dockConfig';
import { reportTabScroll, resetDockScroll } from './dockScroll';

function Host({
  initial = 'today',
  framed = true,
  onIntent,
}: {
  initial?: Tab;
  framed?: boolean;
  onIntent?: (t: Tab) => void;
}) {
  const [tab, setTab] = useState<Tab>(initial);
  return (
    <LanguageProvider>
      <Dock tab={tab} onTab={setTab} onIntent={onIntent} framed={framed} />
    </LanguageProvider>
  );
}

describe('Dock', () => {
  afterEach(() => {
    cleanup();
    resetDockScroll();
  });

  it('renders four tabs with accessible names, one capsule, and selection state', async () => {
    const user = userEvent.setup();
    render(<Host />);

    const tablist = screen.getByRole('tablist');
    const tabs = within(tablist).getAllByRole('tab');
    expect(tabs.map((t) => t.getAttribute('aria-label'))).toEqual([
      'Today',
      'Routes',
      'Trends',
      'You',
    ]);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(tabs[0]).toHaveAttribute('tabindex', '0');
    expect(tabs[1]).toHaveAttribute('tabindex', '-1');
    expect(tablist.querySelector('.app-dock-capsule')).not.toBeNull();

    await user.click(screen.getByRole('tab', { name: 'Trends' }));
    expect(screen.getByRole('tab', { name: 'Trends' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('tab', { name: 'Today' })).toHaveAttribute(
      'aria-selected',
      'false',
    );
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
    expect(screen.getByRole('tab', { name: 'You' })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Today' })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'You' })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    await user.keyboard('{Home}');
    expect(screen.getByRole('tab', { name: 'Today' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(onIntent).toHaveBeenCalledWith('routes');
  });

  it('condenses on downward scroll and expands on scroll back up', () => {
    render(<Host />);
    const nav = screen.getByRole('navigation', { name: 'Main navigation' });
    expect(nav).toHaveAttribute('data-condensed', 'false');

    act(() => {
      reportTabScroll(0);
      reportTabScroll(120);
      reportTabScroll(240);
    });
    expect(nav).toHaveAttribute('data-condensed', 'true');

    act(() => {
      reportTabScroll(160);
    });
    expect(nav).toHaveAttribute('data-condensed', 'false');
  });

  it('hides while a text input is focused in full-bleed mobile mode', () => {
    render(
      <>
        <input aria-label="Search city" type="search" />
        <Host framed={false} />
      </>,
    );
    const nav = screen.getByRole('navigation', { name: 'Main navigation' });
    const input = screen.getByRole('searchbox', { name: 'Search city' });

    expect(nav).not.toHaveAttribute('hidden');
    act(() => input.focus());
    expect(nav).toHaveAttribute('hidden');
  });
});
