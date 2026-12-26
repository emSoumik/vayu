import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LanguageProvider } from '../../context/LanguageContext';
import { BandPill } from './BandPill';

describe('BandPill', () => {
  it('names the level and shows its face, and both follow the band', async () => {
    const { container, rerender } = render(
      <LanguageProvider>
        <BandPill band={0} label="Good" />
      </LanguageProvider>,
    );
    expect(screen.getByText('Good')).toBeInTheDocument();
    expect(container.querySelector('svg')).toHaveAttribute('data-band', '0');
    rerender(
      <LanguageProvider>
        <BandPill band={3} label="Unhealthy" />
      </LanguageProvider>,
    );
    expect(await screen.findByText('Unhealthy')).toBeInTheDocument();
    expect(container.querySelector('svg')).toHaveAttribute('data-band', '3');
  });
});
