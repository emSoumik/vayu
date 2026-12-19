export const TABS = ['today', 'routes', 'trends', 'you'] as const;
export type Tab = (typeof TABS)[number];

export const DOCK_H = 62;
export const DOCK_COMPACT_H = 52;
export const dockBottom = (framed: boolean) =>
  framed
    ? '24px'
    : 'calc(var(--vw-edge-bottom, max(12px, env(safe-area-inset-bottom, 0px))) + clamp(6px, 1.4cqh, 12px))';
