import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { AirPollutant } from '../../../components/now/airReading';
import { Ledger } from './Ledger';

const s = (k: string) => k;
const pol = (
  id: AirPollutant['id'],
  value: number | null,
  guide: number,
): AirPollutant => ({
  id,
  label: id.toUpperCase(),
  value,
  unit: 'µg/m³',
  guide,
  note: '',
});

describe('Ledger', () => {
  it('waits with a skeleton while the reading loads', () => {
    render(<Ledger pols={null} lang="en" s={s} heading={false} />);
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
  });

  it('says so when the reading failed, instead of loading forever', () => {
    render(<Ledger pols={null} lang="en" s={s} heading={false} failed />);
    expect(screen.queryByRole('status')).toBeNull();
    expect(
      screen.getByText('No pollutant readings right now.'),
    ).toBeInTheDocument();
  });

  it('says so when every pollutant is missing', () => {
    render(
      <Ledger
        pols={[pol('pm25', null, 60), pol('o3', null, 100)]}
        lang="en"
        s={s}
        heading={false}
      />,
    );
    expect(
      screen.getByText('No pollutant readings right now.'),
    ).toBeInTheDocument();
  });

  it('names each pollutant in plain words and gives its status', () => {
    render(
      <Ledger
        pols={[pol('pm25', 90, 60), pol('o3', 50, 100), pol('no2', null, 80)]}
        lang="en"
        s={s}
        heading={false}
      />,
    );
    expect(screen.getByText('Fine particles')).toBeInTheDocument();
    expect(screen.getByText('Ground-level ozone')).toBeInTheDocument();
    expect(screen.queryByText(/of guide/)).toBeNull();
    expect(screen.getByText('Very high')).toBeInTheDocument();
    expect(screen.getByText('Moderate')).toBeInTheDocument();
    expect(screen.getAllByText('No reading').length).toBeGreaterThan(0);
  });
});
