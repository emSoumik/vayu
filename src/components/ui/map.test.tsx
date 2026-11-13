import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

vi.mock('maplibre-gl', () => ({
  setWorkerUrl: vi.fn(),
}));

import { MapDirections } from './map';

const options = [
  {
    id: 'clean',
    label: 'Low exposure',
    description: '29 min · 6.9 km',
    meta: 'PM2.5 18 µg/m³',
    badge: 'CLEANEST',
    accentColor: '#168B5B',
  },
  {
    id: 'fast',
    label: 'Fastest route',
    description: '22 min · 5.8 km',
    badge: 'FASTEST',
    accentColor: '#E97832',
  },
  {
    id: 'unavailable',
    label: 'Unavailable route',
    disabled: true,
  },
];

describe('MapDirections', () => {
  it('renders a provider-neutral trip summary and semantic route choices', () => {
    render(
      <MapDirections
        title="Choose a road route"
        origin="Indiranagar"
        destination="Cubbon Park"
        options={options}
        selectedId="clean"
      />,
    );

    expect(
      screen.getByRole('region', { name: 'Choose a road route' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Indiranagar')).toBeInTheDocument();
    expect(screen.getByText('Cubbon Park')).toBeInTheDocument();
    expect(screen.getByRole('radiogroup')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Low exposure' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByText('PM2.5 18 µg/m³')).toBeInTheDocument();
    expect(
      screen.getByRole('radio', { name: 'Unavailable route' }),
    ).toBeDisabled();
  });

  it('selects an enabled route by click and arrow keys while skipping disabled options', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(
      <MapDirections
        ariaLabel="Road route choices"
        options={options}
        defaultSelectedId="clean"
        onSelect={onSelect}
      />,
    );

    const clean = screen.getByRole('radio', { name: 'Low exposure' });
    const fastest = screen.getByRole('radio', { name: 'Fastest route' });
    await user.click(fastest);
    expect(onSelect).toHaveBeenLastCalledWith('fast');

    clean.focus();
    await user.keyboard('{ArrowUp}');
    expect(onSelect).toHaveBeenLastCalledWith('fast');
    expect(fastest).toHaveFocus();
    expect(onSelect).not.toHaveBeenCalledWith('unavailable');
  });

  it('makes an empty route result explicit', () => {
    render(<MapDirections options={[]} presentation="bottom-sheet" />);

    expect(screen.getByRole('status')).toHaveTextContent(
      'No route options are available yet.',
    );
  });

  it('keeps exactly one enabled option in the tab order when a controlled id is invalid', () => {
    render(<MapDirections options={options} selectedId="unavailable" />);

    const radios = screen.getAllByRole('radio');
    expect(radios.filter((radio) => radio.tabIndex === 0)).toHaveLength(1);
    expect(screen.getByRole('radio', { name: 'Low exposure' })).toHaveAttribute(
      'tabindex',
      '0',
    );
    expect(
      screen.getByRole('radio', { name: 'Unavailable route' }),
    ).toHaveAttribute('tabindex', '-1');
  });

  it('renders provider-neutral footer controls', () => {
    render(
      <MapDirections
        options={options}
        footer={<button type="button">Inspect segments</button>}
      />,
    );
    expect(
      screen.getByRole('button', { name: 'Inspect segments' }),
    ).toBeVisible();
  });
});
