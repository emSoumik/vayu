import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { Activity, Droplet, Leaf, Wind } from 'lucide-react';
import { useWatch } from './context';
import { Kamal } from './motifs';
import { SampleTag, SecondaryButton } from './primitives';
import { EASE, MONO, PigmentName, SANS, SERIF, pig, rgba } from './tokens';
import type { ActiveAlert, AlertKind } from './data';

const CONTENT: Record<
  AlertKind,
  { pigment: PigmentName; Icon: typeof Wind; title: string; hindi: string }
> = {
  aqi: {
    pigment: 'kesar',
    Icon: Wind,
    title: 'Air quality alert',
    hindi: 'हवा की गुणवत्ता चेतावनी',
  },
  breath: {
    pigment: 'rani',
    Icon: Activity,
    title: 'Breathing fast',
    hindi: 'साँस तेज़ है, थोड़ा रुकें',
  },
  spo2: {
    pigment: 'sindoor',
    Icon: Droplet,
    title: 'Oxygen low',
    hindi: 'ऑक्सीजन कम है, आराम करें',
  },
  clean: {
    pigment: 'neem',
    Icon: Leaf,
    title: 'Air is cleaner',
    hindi: 'हवा साफ़ हुई है',
  },
};

export const ALERT_MS = 8000;

export function AlertOverlay({
  alert,
  onDismiss,
}: {
  alert: ActiveAlert;
  onDismiss: () => void;
}) {
  const { kind } = alert;
  const { t, theme, reduced, round } = useWatch();
  const c = CONTENT[kind];
  const p = pig(c.pigment, theme);
  const Icon = c.Icon;

  useEffect(() => {
    const id = window.setTimeout(onDismiss, ALERT_MS);
    return () => window.clearTimeout(id);
  }, [kind, onDismiss]);

  return (
    <motion.div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="vw-alert-title"
      aria-describedby="vw-alert-desc"
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.04 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
      transition={{ duration: reduced ? 0.15 : 0.55, ease: EASE }}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 30,
        background: t.bg,
        backgroundImage: `radial-gradient(90% 60% at 50% 18%, ${rgba(p.solid, theme === 'day' ? 0.22 : 0.32)}, transparent 70%)`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        padding: '34px 30px 44px',
        textAlign: 'center',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: 76,
          height: 76,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div style={{ position: 'absolute', inset: 0 }}>
          <Kamal
            size={76}
            open={1}
            color={p.solid}
            accent={p.solid}
            reduced={reduced}
          />
        </div>
        <div
          style={{
            position: 'relative',
            width: 34,
            height: 34,
            borderRadius: 999,
            background: t.bg,
            color: p.ink,
            border: `1px solid ${rgba(p.solid, 0.5)}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon size={17} strokeWidth={1.4} />
        </div>
      </div>
      <span
        style={{
          marginTop: 6,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontFamily: MONO,
          fontSize: 10.5,
          color: p.ink,
          letterSpacing: '0.04em',
        }}
      >
        {alert.detail}
        {alert.origin === 'preview' && <SampleTag />}
      </span>
      <h2
        id="vw-alert-title"
        style={{
          margin: '2px 0 0',
          fontFamily: SERIF,
          fontWeight: 400,
          fontSize: 28,
          lineHeight: 1.05,
          color: t.fg,
        }}
      >
        {c.title}
      </h2>
      <p
        id="vw-alert-desc"
        style={{
          margin: '2px 0 8px',
          fontFamily: SANS,
          fontSize: 11.5,
          lineHeight: 1.4,
          color: t.fg2,
        }}
      >
        {c.hindi}
      </p>
      <div style={{ width: round ? 130 : 150 }}>
        <SecondaryButton onClick={onDismiss} pigment={c.pigment}>
          Dismiss
        </SecondaryButton>
      </div>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 36,
          right: 36,
          bottom: round ? 30 : 22,
          height: 2,
          borderRadius: 999,
          background: t.line,
          overflow: 'hidden',
        }}
      >
        <motion.div
          key={kind}
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{
            duration: reduced ? 0 : ALERT_MS / 1000,
            ease: 'linear',
          }}
          style={{
            height: '100%',
            background: p.solid,
            transformOrigin: 'left center',
          }}
        />
      </div>
    </motion.div>
  );
}
