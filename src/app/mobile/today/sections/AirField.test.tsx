import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi, beforeAll } from 'vitest';
import type { AirPollutant } from '../../../components/now/airReading';
import { AirField } from './AirField';
import { particleCount } from './pollutantModel';

const pol = (
  id: AirPollutant['id'],
  label: string,
  value: number | null,
  guide: number,
): AirPollutant => ({ id, label, value, unit: 'µg/m³', guide, note: '' });
const pols = [
  pol('pm25', 'PM2.5', 30, 60),
  pol('pm10', 'PM10', 90, 100),
  pol('no2', 'NO₂', null, 80),
  pol('o3', 'O₃', 20, 100),
];

beforeAll(() => {
  const Observer = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  vi.stubGlobal('IntersectionObserver', Observer);
});

describe('AirField', () => {
  it('starts on the main driver and follows the tapped pollutant', () => {
    render(<AirField pols={pols} loading={false} />);
    expect(screen.getByText('Coarse dust')).toBeInTheDocument();
    expect(
      screen.getByText('90 µg/m³ · 90% of the guide value'),
    ).toBeInTheDocument();
    expect(screen.getByText('Main driver')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^PM2\.5, 30/ }));
    expect(screen.getByText('Fine particles')).toBeInTheDocument();
    expect(
      screen.getByText('30 µg/m³ · 50% of the guide value'),
    ).toBeInTheDocument();
  });

  it('cannot choose a pollutant with no reading, and says so when there are none', () => {
    const { rerender } = render(<AirField pols={pols} loading={false} />);
    expect(screen.getByRole('button', { name: /^NO₂/ })).toBeDisabled();
    rerender(
      <AirField
        pols={pols.map((p) => ({ ...p, value: null }))}
        loading={false}
      />,
    );
    expect(
      screen.getByText('No pollutant readings right now.'),
    ).toBeInTheDocument();
  });

  it('draws particles only for what was measured, in proportion', () => {
    expect(particleCount(pol('no2', 'NO₂', null, 80))).toBe(0);
    expect(particleCount(pol('pm25', 'PM2.5', 60, 60))).toBe(
      2 * particleCount(pol('pm25', 'PM2.5', 30, 60)),
    );
  });
});
