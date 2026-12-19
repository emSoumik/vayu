import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Safe } from './Safe';

let shouldThrow = true;
function Flaky() {
  if (shouldThrow) throw new Error('boom');
  return <div>Recovered view</div>;
}

describe('Safe error boundary', () => {
  afterEach(() => {
    cleanup();
    shouldThrow = true;
    vi.restoreAllMocks();
  });

  it('shows recovery UI on render error and retries cleanly', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    render(
      <Safe name="Today">
        <Flaky />
      </Safe>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();

    shouldThrow = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('Recovered view')).toBeInTheDocument();
  });
});
