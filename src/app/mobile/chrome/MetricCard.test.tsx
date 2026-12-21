import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MetricCard } from './MetricCard';
import { AQI_SEGMENTS } from './metricSegments';

describe('MetricCard', () => {
  it('shows the label, value, caption and status word', () => {
    render(
      <MetricCard
        label="Highest"
        caption="at 9 pm"
        value="140"
        pos={140 / 300}
        segments={AQI_SEGMENTS}
        band={2}
        statusLabel="Unhealthy for sensitive groups"
      />,
    );
    expect(screen.getByRole('group', { name: 'Highest' })).toBeInTheDocument();
    expect(screen.getByText('at 9 pm')).toBeInTheDocument();
    expect(screen.getByText('140')).toBeInTheDocument();
    expect(
      screen.getByText('Unhealthy for sensitive groups'),
    ).toBeInTheDocument();
  });

  it('draws no marker when there is no reading', () => {
    const { container } = render(
      <MetricCard
        label="Average"
        value="—"
        pos={null}
        segments={AQI_SEGMENTS}
        band={0}
        statusLabel="No data"
      />,
    );
    expect(container.querySelector('svg path[d^="M5"]')).toBeNull();
  });
});
