export type Tab = 'summary' | 'routes' | 'trends';

export const tabId = (t: Tab) => `vy-tab-${t}`;
export const panelId = (t: Tab) => `vy-panel-${t}`;

export const TAB_LABELS: Record<Tab, string> = {
  summary: 'Summary',
  routes: 'Routes',
  trends: 'Trends',
};

/** Reads ?tab= (including the legacy now/navigate/plan names). Anything else opens Summary. */
export function tabFromQuery(search: string): Tab {
  const tab = new URLSearchParams(search).get('tab');
  if (tab === 'routes' || tab === 'navigate' || tab === 'plan') return 'routes';
  if (tab === 'trends') return 'trends';
  return 'summary';
}
