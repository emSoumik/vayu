import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RollingNumber } from './Ui';

describe('RollingNumber', () => {
  it('reads as one number, in any length', () => {
    for (const value of [8, 80, 145, 487]) {
      const { unmount } = render(<RollingNumber value={value} />);
      expect(screen.getByRole('img', { name: String(value) })).toBeTruthy();
      unmount();
    }
  });

  it('shows a dash with no value', () => {
    render(<RollingNumber value={null} />);
    expect(screen.getByRole('img', { name: '–' })).toBeTruthy();
  });

  it('never clips the ink of a digit: its window may not be overflow: hidden, and clips only above and below with room to spare at the sides', () => {
    // Tight letter-spacing makes a digit's box narrower than its glyph: overflow: hidden cut the right edge of 0, 3, 5 and 8 in the hero.
    render(
      <RollingNumber
        value={487}
        style={{ fontSize: 112, letterSpacing: '-0.05em' }}
      />,
    );
    const cells = Array.from(
      screen.getByRole('img', { name: '487' }).children,
    ) as HTMLElement[];
    expect(cells).toHaveLength(3);
    for (const cell of cells) {
      expect(cell.style.overflow).not.toBe('hidden');
      const [vertical, horizontal] = (
        cell.style.clipPath.match(/-?[\d.]+em/g) ?? []
      ).map((v) => parseFloat(v));
      expect(vertical).toBeLessThanOrEqual(0);
      expect(horizontal).toBeLessThanOrEqual(-0.2);
    }
  });
});
