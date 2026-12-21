/** How much room the chart takes. Kept apart from the chart itself (which loads lazily) so a stand-in outside it can be exactly the same size and nothing jumps when the chart arrives. */

/** Gap between the baseline and the axis labels, and the height of the label row. */
export const AXIS_GAP = 10;
export const AXIS_H = 16;

/** Total svg height for a plot height `H` (headroom + plot + gap + axis labels). */
export const plotHeight = (H: number) => H + AXIS_GAP + AXIS_H;

/** The plot height the chart uses when its page does not ask for another. */
export const DEFAULT_PLOT_H = 176;

/** The hold hint shows under the plot until the first successful hold (remembered on this device). */
const HOLD_KEY = 'vayu.v3.chartHold';

export const holdHintSeen = (): boolean => {
  try {
    return window.localStorage.getItem(HOLD_KEY) === '1';
  } catch {
    return false;
  }
};

export const rememberHold = () => {
  try {
    window.localStorage.setItem(HOLD_KEY, '1');
  } catch {
    /* private mode: the hint just comes back next time */
  }
};

/** What the hint takes while it shows: its gap and one line. */
export const HINT_SPACE = 30;

/** What the chart occupies once it has data and no stats strip: plot, axis labels and, until the first hold, the hint. */
export const chartRoom = (plotH: number = DEFAULT_PLOT_H): number =>
  plotHeight(plotH) + (holdHintSeen() ? 0 : HINT_SPACE);
