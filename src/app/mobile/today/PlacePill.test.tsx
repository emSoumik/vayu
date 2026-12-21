import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { SavedPlace } from '../../data/profile';
import { translate } from '../../i18n/translate';
import { PlacePill } from './PlacePill';

const place = (over: Partial<SavedPlace> = {}): SavedPlace => ({
  id: 'p',
  name: 'Home',
  area: 'Indiranagar, Bengaluru',
  kind: 'home',
  latitude: 12.97,
  longitude: 77.64,
  ...over,
});

describe('PlacePill', () => {
  it('leads with the place name and quietly adds its area', () => {
    render(<PlacePill place={place()} onClick={() => {}} />);
    const button = screen.getByRole('button', {
      name: translate('en', 'locChange') + ': ' + translate('en', 'kindHome'),
    });
    expect(button).toHaveTextContent('Home');
    expect(button).toHaveTextContent('Indiranagar, Bengaluru');
  });

  it('puts the locality first for a GPS place and shows "My location" with the city underneath', () => {
    render(
      <PlacePill
        place={place({
          name: 'Kengeri',
          area: 'Kengeri, Bengaluru',
          fromGps: true,
        })}
        onClick={() => {}}
      />,
    );
    const button = screen.getByRole('button', {
      name:
        translate('en', 'locChange') +
        ': ' +
        translate('en', 'myLocation') +
        ', Kengeri',
    });
    const lines = Array.from(button.querySelectorAll('span')).map(
      (e) => e.textContent,
    );
    expect(lines).toContain('Kengeri');
    expect(lines).toContain(translate('en', 'myLocation'));
    expect(lines).toContain('Bengaluru');
    expect(lines.indexOf('Kengeri')).toBeLessThan(
      lines.indexOf(translate('en', 'myLocation')),
    );
  });

  it('never shows coordinates for a GPS place that has no locality yet, but shows a known city area', () => {
    const { rerender } = render(
      <PlacePill
        place={place({
          name: translate('en', 'myLocation'),
          area: '12.902, 77.478',
          fromGps: true,
        })}
        onClick={() => {}}
      />,
    );
    const button = screen.getByRole('button');
    expect(button).toHaveTextContent(translate('en', 'myLocation'));
    expect(button.textContent).not.toMatch(/\d+\.\d+/);

    rerender(
      <PlacePill
        place={place({
          name: translate('en', 'myLocation'),
          area: 'Bengaluru, Karnataka',
          fromGps: true,
        })}
        onClick={() => {}}
      />,
    );
    expect(button).toHaveTextContent(translate('en', 'myLocation'));
    expect(button).toHaveTextContent('Bengaluru, Karnataka');
  });

  it('is plain text on the sky: no fill, no border, a hit area of at least 44 px', () => {
    render(<PlacePill place={place()} onClick={() => {}} />);
    const button = screen.getByRole('button');
    expect(button.style.background).toBe('transparent');
    expect(button.style.border).toMatch(/none|^$/);
    expect(button.style.boxShadow).toBe('');
    expect(parseInt(button.style.minHeight, 10)).toBeGreaterThanOrEqual(44);
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
  });

  it('opens the picker when pressed', () => {
    const onClick = vi.fn();
    render(<PlacePill place={place()} onClick={onClick} />);
    fireEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
