/** You > settings rows: units and air alerts (the threshold row opens under the switch only while alerts are on). They sit inside the one settings card. */
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  usePrefs,
  type AlertLevel,
  type DistanceUnit,
} from '../../hooks/usePrefs';
import { useI18n } from '../../i18n/useI18n';
import { Segmented } from '../chrome/Ui';
import { EASE, SP } from '../theme';
import { Cell, RowText, SwitchCell } from './YouParts';

/** Alerts switch; below it, only while on, the AQI threshold. */
export function AlertsRows() {
  const { s } = useI18n();
  const reduce = useReducedMotion();
  const { prefs, update } = usePrefs();
  return (
    <>
      <SwitchCell
        on={prefs.aqiAlerts}
        onChange={(aqiAlerts) => update({ aqiAlerts })}
        title={s('yoAlertsLabel')}
      />
      <AnimatePresence initial={false}>
        {prefs.aqiAlerts && (
          <motion.div
            key="level"
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={
              reduce
                ? { opacity: 0, transition: { duration: 0 } }
                : { height: 0, opacity: 0 }
            }
            transition={{ duration: reduce ? 0 : 0.24, ease: EASE }}
            style={{ overflow: 'hidden' }}
          >
            <Cell
              direction="column"
              gap={SP.sm}
              padding={`${SP.md}px ${SP.lg}px ${SP.md + 2}px`}
            >
              <RowText title={s('yoAlertWhen')} />
              <Segmented<`${AlertLevel}`>
                id="you-alert"
                label={s('yoAlertWhen')}
                value={`${prefs.alertLevel}`}
                onChange={(v) =>
                  update({ alertLevel: v === '150' ? 150 : 100 })
                }
                options={[
                  { value: '100', label: s('yoAqiN', { n: 100 }) },
                  { value: '150', label: s('yoAqiN', { n: 150 }) },
                ]}
              />
            </Cell>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function UnitsRow() {
  const { s } = useI18n();
  const { prefs, update } = usePrefs();
  return (
    <Cell>
      <RowText title={s('setUnits')} />
      <Segmented<DistanceUnit>
        id="you-units"
        label={s('setUnits')}
        value={prefs.units}
        onChange={(units) => update({ units })}
        options={[
          { value: 'metric', label: 'km' },
          { value: 'imperial', label: 'mi' },
        ]}
        style={{ width: 132, flexShrink: 0 }}
      />
    </Cell>
  );
}
