import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AlertCircle, Inbox, WifiOff } from 'lucide-react';
import { Button, Card, FONT, SYS, TEXT, UI } from '../ui';

/** Placeholder block. Pulses gently; static under reduced motion. */
export function Skeleton({
  width = '100%',
  height = 14,
  radius = 8,
  style,
}: {
  width?: number | string;
  height?: number | string;
  radius?: number | string;
  style?: React.CSSProperties;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      aria-hidden="true"
      animate={reduce ? undefined : { opacity: [1, 0.5, 1] }}
      transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
      style={{
        display: 'block',
        width,
        height,
        borderRadius: radius,
        background: UI.fill,
        flexShrink: 0,
        ...style,
      }}
    />
  );
}

/** Wraps skeletons so assistive tech announces one loading state instead of many empty shapes. */
export function SkeletonRegion({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div role="status" aria-busy="true" aria-label={label}>
      {children}
    </div>
  );
}

type StateKind = 'error' | 'empty' | 'offline';

const STATE_META: Record<
  StateKind,
  { Icon: typeof AlertCircle; color: string; text: string }
> = {
  error: { Icon: AlertCircle, color: SYS.red, text: TEXT.red },
  empty: { Icon: Inbox, color: UI.label3, text: UI.label2 },
  offline: { Icon: WifiOff, color: SYS.orange, text: TEXT.orange },
};

/** Designed empty / error / offline card with an optional retry. */
export function StateCard({
  kind,
  title,
  body,
  actionLabel,
  onAction,
  minHeight,
}: {
  kind: StateKind;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
  minHeight?: number;
}) {
  const { Icon, color, text } = STATE_META[kind];
  return (
    <Card padding={18} style={{ minHeight }}>
      <div
        role={kind === 'error' ? 'alert' : 'status'}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: 6,
        }}
      >
        <span
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            color: text,
            fontFamily: FONT.text,
            fontSize: 15,
            fontWeight: 600,
          }}
        >
          <Icon size={18} strokeWidth={2.2} color={color} aria-hidden="true" />
          {title}
        </span>
        <p
          style={{
            margin: 0,
            fontFamily: FONT.text,
            fontSize: 15,
            lineHeight: 1.4,
            color: UI.label2,
            textWrap: 'pretty',
          }}
        >
          {body}
        </p>
        {actionLabel && onAction && (
          <div style={{ marginTop: 8 }}>
            <Button
              small
              variant="tinted"
              hue={kind === 'error' ? 'red' : 'teal'}
              onClick={onAction}
            >
              {actionLabel}
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
