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
  it('is one button that reads all four verdicts and opens the full guide in a sheet', () => {
    render(<ForYou {...base} guide={guideFor(130)} loading={false} />);
    const btn = screen.getByRole('button', {
      name: /For you: walk Easy, windows Shut, mask Optional, sensitive groups Careful/,
    });
    expect(btn).toHaveAttribute('aria-haspopup', 'dialog');
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(btn);
    expect(
      screen.getByRole('dialog', { name: 'For you right now' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Walk or run outside')).toBeInTheDocument();
    expect(screen.getByText('Keep shut')).toBeInTheDocument();
  });

  it('shows the short verdict words of the strip', () => {
    render(<ForYou {...base} guide={guideFor(170)} loading={false} />);
    for (const w of ['Avoid', 'Shut', 'N95', 'Stay in'])
      expect(screen.getByText(w)).toBeInTheDocument();
  });

  it('is a busy skeleton with no verdicts while loading', () => {
    render(<ForYou {...base} guide={null} loading />);
    expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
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
