import { useId, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Bike, Car, Footprints } from 'lucide-react';
import { EASE, FONT, UI, useT } from '../ui';
import type { RouteTravelMode } from '../../lib/routes';

interface RouteModeSwitchProps {
  value: RouteTravelMode;
  onChange: (mode: RouteTravelMode) => void;
}

/** Walk / cycle / drive segmented control. 44px tall so every segment is a full touch target. */
export function RouteModeSwitch({ value, onChange }: RouteModeSwitchProps) {
  const { t } = useT();
  const id = useId();
  const reduced = useReducedMotion();
  const options: {
    id: RouteTravelMode;
    label: string;
    sub: string;
    icon: ReactNode;
  }[] = [
    {
      id: 'walk',
      label: 'Walk',
      sub: t('पैदल', 'ನಡಿಗೆ'),
      icon: <Footprints size={16} strokeWidth={2.2} aria-hidden="true" />,
    },
    {
      id: 'cycle',
      label: 'Cycle',
      sub: t('साइकिल', 'ಸೈಕಲ್'),
      icon: <Bike size={17} strokeWidth={2.2} aria-hidden="true" />,
    },
    {
      id: 'drive',
      label: 'Drive',
      sub: t('गाड़ी', 'ಕಾರು'),
      icon: <Car size={17} strokeWidth={2.2} aria-hidden="true" />,
    },
  ];
  return (
    <div
      role="radiogroup"
      aria-label="Travel mode"
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
        padding: 2,
        borderRadius: 999,
        background: UI.fill,
        marginTop: 12,
      }}
    >
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.id)}
            style={{
              position: 'relative',
              minHeight: 44,
              padding: '0 8px',
              border: 'none',
              background: 'transparent',
              borderRadius: 999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              fontFamily: FONT.text,
              fontSize: 15,
              fontWeight: on ? 600 : 500,
              color: UI.label,
              touchAction: 'manipulation',
            }}
          >
            {on && (
              <motion.span
                layoutId={`mode-${id}`}
                transition={{ duration: reduced ? 0 : 0.45, ease: EASE }}
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 999,
                  background: '#fff',
                  boxShadow:
                    '0 3px 8px rgba(20,18,58,0.12), 0 1px 1px rgba(20,18,58,0.04)',
                }}
              />
            )}
            <span
              style={{
                position: 'relative',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              {o.icon}
              {o.label}
              <span style={{ fontSize: 12, fontWeight: 500, color: UI.label2 }}>
                {o.sub}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
