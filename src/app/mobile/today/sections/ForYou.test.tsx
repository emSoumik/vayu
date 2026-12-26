import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { guideFor } from './guide';
import { ForYou } from './ForYou';

const base = {
  hue: 'orange' as const,
  title: 'For you right now',
  airOut: null,
};

describe('ForYou strip', () => {
  it('says what to do for the chosen advice, and the sentence opens the full guide', () => {
    render(<ForYou {...base} guide={guideFor(130)} loading={false} />);
    const walk = screen.getByRole('button', { name: 'Walk, Easy' });
    expect(walk).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Mask, Optional' }));
    expect(walk).toHaveAttribute('aria-pressed', 'false');
    const more = screen.getByRole('button', {
      name: /A mask can help on busy roads/,
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(more);
    expect(
      screen.getByRole('dialog', { name: 'For you right now' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Walk or run outside')).toBeInTheDocument();
  });

  it('says when to air the room if a cleaner hour is coming', () => {
    render(
      <ForYou {...base} airOut="3 pm" guide={guideFor(170)} loading={false} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Windows, Shut' }));
    expect(
      screen.getByRole('button', { name: /Air the room around 3 pm/ }),
    ).toBeInTheDocument();
  });

  it('shows the short verdict words of the strip', () => {
    render(<ForYou {...base} guide={guideFor(170)} loading={false} />);
    for (const w of ['Avoid', 'Shut', 'N95', 'Stay in'])
      expect(screen.getByText(w)).toBeInTheDocument();
  });

  it('is a busy skeleton with no verdicts while loading', () => {
    render(<ForYou {...base} guide={null} loading />);
    expect(screen.getByRole('group')).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('Good')).toBeNull();
  });
});

describe('tile tags', () => {
  it('each tile takes its own tone: windows are a mild ask at 101-150 and a firm one above', async () => {
    const { toneOf } = await import('./verdict');
    expect(toneOf('good', 'ok')).toBe('ok');
    expect(toneOf('easy', 'caution')).toBe('warn');
    expect(toneOf('shut', 'caution')).toBe('warn');
    expect(toneOf('shut', 'avoid')).toBe('bad');
    expect(toneOf('optional', 'caution')).toBe('warn');
    expect(toneOf('n95', 'avoid')).toBe('bad');
    expect(toneOf('stayIn', 'avoid')).toBe('bad');
  });
});
