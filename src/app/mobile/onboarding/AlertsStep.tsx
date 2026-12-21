/** Step 4. One flat white panel: the alerts switch row, then a threshold (AQI 100 / 150) with what it means. Writes prefs live. */
import { motion } from 'motion/react';
import { useI18n } from '../../i18n/useI18n';
import { usePrefs, type AlertLevel } from '../../hooks/usePrefs';
import { Card, Segmented, SwapText } from '../chrome/Ui';
import { FLAT } from '../you/surface';
import { useCopy } from '../copy';
import {
  AQI_STRIP,
  PRESS,
  PRESS_T,
  SP,
  SPRING,
  TYPE,
  COLORS,
  bodyStyle,
} from '../theme';
import { ONB } from './copy';
import { StepHeader } from './parts';
import type { Tone } from './tone';

/** Whole row is the switch (one 60px target); the track is 52x32 like the You tab's. */
function SwitchRow({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  const { lang } = useI18n();
  return (
    <motion.button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      whileTap={{ scale: PRESS }}
      transition={PRESS_T}
      className="app-focus-inset"
      style={{
        ...bodyStyle(lang, TYPE.bodyL),
        width: '100%',
        minHeight: 60,
        padding: SP.sm + 'px ' + SP.lg + 'px',
        border: 'none',
        background: 'transparent',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: SP.md,
        textAlign: 'left',
        fontWeight: 500,
        cursor: 'pointer',
        touchAction: 'manipulation',
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      <span style={{ minWidth: 0 }}>{label}</span>
      <span
        aria-hidden="true"
        style={{
          width: 52,
          height: 32,
          borderRadius: 16,
          flexShrink: 0,
          padding: 2,
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          background: on ? COLORS.ink : 'rgba(16,22,43,0.16)',
          boxShadow: on ? 'none' : 'inset 0 0 0 1px rgba(16,22,43,0.28)',
          transition: 'background-color 200ms cubic-bezier(0.23,1,0.32,1)',
        }}
      >
        <motion.span
          initial={false}
          animate={{ x: on ? 20 : 0 }}
          transition={SPRING}
          style={{
            width: 28,
            height: 28,
            borderRadius: 14,
            background: COLORS.white,
            boxShadow: '0 1px 3px rgba(16,22,43,0.3)',
          }}
        />
      </span>
    </motion.button>
  );
}

const LEVELS: { n: AlertLevel; color: string }[] = [
  { n: 100, color: AQI_STRIP[2] },
  { n: 150, color: AQI_STRIP[3] },
];

export function AlertsStep({
  tone,
  headingRef,
}: {
  tone: Tone;
  headingRef: (el: HTMLHeadingElement | null) => void;
}) {
  const { s, lang } = useI18n();
  const t = useCopy(ONB);
  const { prefs, update } = usePrefs();
  const on = prefs.aqiAlerts;
  const note = (n: AlertLevel) =>
    n === 100 ? t('alertNote100') : t('alertNote150');
  const dim = {
    opacity: on ? 1 : 0.4,
    transition: 'opacity 200ms cubic-bezier(0.23,1,0.32,1)',
  };
  const small = { ...bodyStyle(lang, TYPE.caption), color: COLORS.ink2 };
  return (
    <>
      <StepHeader
        title={s('v3AlertsTitle')}
        subtitle={s('v3AlertsHint')}
        tone={tone}
        headingRef={headingRef}
      />
      <Card
        style={{ padding: 0, marginTop: SP.xl, overflow: 'hidden', ...FLAT }}
      >
        <SwitchRow
          on={on}
          onChange={(v) => update({ aqiAlerts: v })}
          label={s('v3AlertsOn')}
        />
        <div style={{ position: 'relative', padding: SP.lg }}>
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: 0,
              left: SP.lg,
              right: 0,
              height: 1,
              background: COLORS.hairline,
            }}
          />
          <div
            style={{ ...small, ...dim, fontWeight: 500, marginBottom: SP.sm }}
          >
            {s('v3AlertAt')}
          </div>
          <Segmented
            id="onb-alerts"
            label={s('v3AlertAt')}
            value={String(prefs.alertLevel) as '100' | '150'}
            disabled={!on}
            onChange={(v) => update({ alertLevel: Number(v) as AlertLevel })}
            options={LEVELS.map(({ n, color }) => ({
              value: String(n) as '100' | '150',
              aria: s('yoAqiN', { n }),
              label: (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 8,
                      background: color,
                      flexShrink: 0,
                    }}
                  />
                  {s('yoAqiN', { n })}
                </span>
              ),
            }))}
          />
          <div
            style={{
              ...small,
              ...dim,
              display: 'grid',
              marginTop: SP.md,
              textWrap: 'balance',
            }}
          >
            {LEVELS.map(({ n }) => (
              <span
                key={n}
                aria-hidden="true"
                style={{ gridArea: '1 / 1', visibility: 'hidden' }}
              >
                {note(n)}
              </span>
            ))}
            <span style={{ gridArea: '1 / 1' }}>
              <SwapText id={prefs.alertLevel}>
                {note(prefs.alertLevel)}
              </SwapText>
            </span>
          </div>
        </div>
      </Card>
    </>
  );
}
