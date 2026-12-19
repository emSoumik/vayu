import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BandFace } from './BandFace';

describe('BandFace', () => {
  it('draws a distinct, hidden face for every band', () => {
    const seen = new Set<string>();
    for (let b = 0; b <= 5; b++) {
      const { container, unmount } = render(<BandFace band={b} />);
      const svg = container.querySelector('svg')!;
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      expect(svg.getAttribute('data-band')).toBe(String(b));
      seen.add(svg.innerHTML);
      unmount();
    }
    expect(seen.size).toBe(6);
  });

  it('bare tone has no band-coloured disc', () => {
    const { container } = render(<BandFace band={2} tone="bare" size={16} />);
    expect(container.querySelector('circle')!.getAttribute('fill')).toBeNull();
  });

  it('alive only adds the blink class to the eyes', () => {
    const plain = render(<BandFace band={1} />);
    expect(plain.container.querySelector('.face-blink')).toBeNull();
    plain.unmount();
    const live = render(<BandFace band={1} alive />);
    expect(live.container.querySelectorAll('.face-blink').length).toBe(2);
    live.unmount();
    const dead = render(<BandFace band={5} alive />);
    expect(dead.container.querySelector('.face-blink')).toBeNull();
  });
});
