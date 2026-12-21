import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GuideCard, GuideSkeleton } from './GuideCard';
import { guideFor } from './guide';

const rows = () => screen.getAllByRole('listitem');

describe('GuideCard', () => {
  it('shows the four verdicts for fine air', () => {
    render(<GuideCard guide={guideFor(55)} hue="yellow" airOut={null} />);
    expect(rows()).toHaveLength(4);
    expect(
      within(rows()[0]).getByText('Walk or run outside'),
    ).toBeInTheDocument();
    expect(within(rows()[0]).getByText('Good')).toBeInTheDocument();
    expect(within(rows()[1]).getByText('Open')).toBeInTheDocument();
    expect(within(rows()[2]).getByText('Not needed')).toBeInTheDocument();
    expect(within(rows()[3]).getByText('Fine')).toBeInTheDocument();
    expect(
      within(rows()[3]).getByText('Children, older adults, asthma'),
    ).toBeInTheDocument();
  });

  it('shows the cautious and the avoid verdicts', () => {
    const { unmount } = render(
      <GuideCard guide={guideFor(130)} hue="orange" airOut={null} />,
    );
    expect(screen.getByText('Go easy')).toBeInTheDocument();
    expect(screen.getByText('Keep shut')).toBeInTheDocument();
    expect(screen.getByText('Optional')).toBeInTheDocument();
    expect(screen.getByText('Take care')).toBeInTheDocument();
    unmount();
    render(<GuideCard guide={guideFor(170)} hue="red" airOut={null} />);
    expect(screen.getByText('Avoid')).toBeInTheDocument();
    expect(screen.getByText('N95 advised')).toBeInTheDocument();
    expect(screen.getByText('Stay in')).toBeInTheDocument();
  });

  it('says when to air the room, only while the windows are shut', () => {
    const { unmount } = render(
      <GuideCard guide={guideFor(130)} hue="orange" airOut="6 pm" />,
    );
    expect(screen.getByText('Air the room around 6 pm')).toBeInTheDocument();
    unmount();
    render(<GuideCard guide={guideFor(55)} hue="yellow" airOut="6 pm" />);
    expect(screen.queryByText(/Air the room/)).toBeNull();
  });

  it('shows "no data" chips, not verdicts, when there is no AQI', () => {
    render(<GuideCard guide={null} hue={null} airOut={null} />);
    expect(screen.getAllByRole('img', { name: 'No data' })).toHaveLength(4);
    expect(screen.queryByText('Good')).toBeNull();
  });
});

describe('GuideSkeleton', () => {
  it('is one busy status region with no verdict text', () => {
    render(<GuideSkeleton label="Loading…" />);
    expect(screen.getByRole('status', { name: 'Loading…' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    expect(screen.queryByText('Walk or run outside')).toBeNull();
  });
});
