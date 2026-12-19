/** PROTOTYPE (throwaway): Today's bottom glass sheet. Peek shows a mini day curve; expanded shows the scrubbable day, rows and pollutants. */
import { useEffect, useRef } from 'react';
import { animate, motion, useDragControls, useMotionValue } from 'motion/react';
import { ChevronUp } from 'lucide-react';
import type { AirPollutant } from '../../../components/now/airReading';
import type { DayTimeline } from '../../../lib/air/dayTimeline';
import { useI18n } from '../../../i18n/useI18n';
import { SYS } from '../../ui';
import { pollutantHue } from '../../lib/summary';
import { bandOf, hourLabel } from './helpers';
import { Glass } from './Glass';
import { DayCurve, MiniCurve } from './DayCurve';
import { BODY_FAMILY, DOCK_INSET, INNER_FILL, RADIUS, SP, SPRING_V3, TYPE, V3, bodyStyle } from './theme';

export interface SheetProps {
  open: boolean;
  onOpen: (open: boolean) => void;
  /** Stage size; the sheet is 82% tall and peeks 30%. */
  W: number;
  H: number;
  status: 'loading' | 'available' | 'error';
  timeline: DayTimeline | null;
  nowHour: number;
  scrub: number | null;
  onScrub: (h: number | null) => void;
  pollutants: AirPollutant[] | null;
}

const Row = ({ label, value }: { label: string; value: string }) => {
  const { lang } = useI18n();
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, padding: '10px 14px', borderRadius: RADIUS.inner, background: INNER_FILL }}>
      <span style={{ ...bodyStyle(lang, 14), color: V3.ink2 }}>{label}</span>
      <span style={{ ...bodyStyle(lang, 15), fontWeight: 600, textAlign: 'right' }}>{value}</span>
    </div>
  );
};

export function TodaySheet({ open, onOpen, W, H, status, timeline, nowHour, scrub, onScrub, pollutants }: SheetProps) {
  const { s, lang } = useI18n();
  const sheetH = Math.round(H * 0.82);
  const closedY = Math.round(H * 0.52);
  const y = useMotionValue(closedY);
  const controls = useDragControls();
  const dragged = useRef(false);

  useEffect(() => {
    const c = animate(y, open ? 0 : closedY, SPRING_V3);
    return () => c.stop();
  }, [open, closedY, y]);

  const settle = (next: boolean) => {
    onOpen(next);
    animate(y, next ? 0 : closedY, SPRING_V3);
  };

  const bw = timeline?.bestWindow ?? null;
  const vh = scrub ?? nowHour;
  const vs = timeline?.slots[vh];
  const readout = vs?.aqi != null ? `AQI ${Math.round(vs.aqi)} · ${s(bandOf(vs.aqi).label)}` : s('hourNoData');

  return (
    <Glass
      radius={RADIUS.sheet}
      style={{ background: 'rgba(250,250,253,0.8)', position: 'absolute', left: 0, right: 0, bottom: 0, height: sheetH, y, zIndex: 30, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, display: 'flex', flexDirection: 'column', willChange: 'transform' }}
      drag="y"
      dragListener={false}
      dragControls={controls}
      dragConstraints={{ top: 0, bottom: closedY }}
      dragElastic={0.06}
      dragMomentum={false}
      onDragEnd={(_, info) => settle(info.velocity.y < -250 ? true : info.velocity.y > 250 ? false : y.get() < closedY / 2)}
    >
      <div
        onPointerDown={(e) => {
          dragged.current = false;
          controls.start(e);
        }}
        onPointerMove={() => (dragged.current = true)}
        style={{ touchAction: 'none', cursor: 'grab', padding: '10px 20px 4px', flexShrink: 0 }}
      >
        <button
          type="button"
          className="v3-focus"
          aria-expanded={open}
          aria-label={open ? s('v3SheetClose') : s('v3SheetOpen')}
          onClick={() => {
            if (!dragged.current) settle(!open);
          }}
          style={{ display: 'flex', width: '100%', alignItems: 'center', justifyContent: 'center', height: 20, border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}
        >
          <span style={{ width: 38, height: 4, borderRadius: 4, background: V3.ink3 }} />
        </button>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}>
          <span style={{ ...bodyStyle(lang, TYPE.section), fontWeight: 600 }}>{s('v3Day')}</span>
          <motion.span animate={{ rotate: open ? 180 : 0 }} transition={SPRING_V3} style={{ display: 'inline-flex', color: V3.ink2 }}>
            <ChevronUp size={20} />
          </motion.span>
        </div>
        <motion.div animate={{ opacity: open ? 0 : 1, height: open ? 0 : 'auto' }} transition={SPRING_V3} style={{ marginTop: open ? 0 : 6, overflow: 'hidden' }}>
          {timeline && W > 0 ? <MiniCurve timeline={timeline} nowHour={nowHour} width={W - 40} /> : <div style={{ height: 52, borderRadius: 14, background: INNER_FILL }} aria-hidden="true" />}
        </motion.div>
      </div>

      <div className="v3-scroll" aria-hidden={!open} style={{ flex: 1, minHeight: 0, opacity: open ? 1 : 0, transition: 'opacity 300ms cubic-bezier(0.16,1,0.3,1)', pointerEvents: open ? 'auto' : 'none', overflowY: open ? 'auto' : 'hidden', padding: `${SP.sm}px 20px ${DOCK_INSET + SP.xl}px`, overscrollBehavior: 'contain' }}>
        {status === 'loading' && (
          <div role="status" aria-busy="true" aria-label={s('loading')} style={{ height: 160, borderRadius: 20, background: INNER_FILL }} />
        )}
        {status === 'error' && <p style={{ ...bodyStyle(lang), color: V3.ink2, margin: 0 }}>{s('dayUnavailable')}</p>}
        {timeline && (
          <>
            <div style={{ ...bodyStyle(lang, 14), color: V3.ink2, minHeight: 24, marginBottom: 6 }} aria-live="off">
              {scrub != null ? `${hourLabel(vh, lang)} · ${readout}` : s('now') + ' · ' + readout}
            </div>
            <DayCurve
              timeline={timeline}
              nowHour={nowHour}
              scrubHour={scrub}
              onScrub={onScrub}
              lang={lang}
              labels={{ peak: s('peak'), low: s('lowLabel'), slider: s('dayCurveLabel'), noData: s('hourNoData') }}
            />
            <div style={{ display: 'grid', gap: SP.sm, marginTop: SP.lg }}>
              {timeline.peak && <Row label={s('peak')} value={`AQI ${Math.round(timeline.peak.aqi)} · ${hourLabel(timeline.peak.hour, lang)}`} />}
              {timeline.low && <Row label={s('lowLabel')} value={`AQI ${Math.round(timeline.low.aqi)} · ${hourLabel(timeline.low.hour, lang)}`} />}
              <Row
                label={s('cleanestWindow')}
                value={bw ? s('windowRange', { from: hourLabel(bw.startHour, lang), to: hourLabel(bw.endHour % 24, lang) }) : s('noWindow')}
              />
            </div>
          </>
        )}
        {pollutants && (
          <>
            <div style={{ ...bodyStyle(lang, TYPE.section), fontWeight: 600, marginTop: SP.xl, marginBottom: SP.sm }}>{s('pollutantsTitle')}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 8 }}>
              {pollutants.map((p) => {
                const has = typeof p.value === 'number' && Number.isFinite(p.value);
                const hue = SYS[pollutantHue(has ? (p.value as number) / p.guide : 0)];
                return (
                  <div key={p.id} style={{ padding: '10px 14px', borderRadius: RADIUS.inner, background: INNER_FILL, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: BODY_FAMILY, fontSize: 13, color: V3.ink2, lineHeight: 1.5 }}>
                      <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 8, background: has ? hue : V3.ink3 }} />
                      {p.label}
                    </div>
                    <div style={{ ...bodyStyle(lang, 20), fontWeight: 600 }}>
                      {has ? Math.round(p.value as number) : '—'} <span style={{ fontSize: 12, fontWeight: 400, color: V3.ink2 }}>{p.unit}</span>
                    </div>
                  </div>
                );
              })}
            </div>
            <p style={{ ...bodyStyle(lang, 12), color: V3.ink3, margin: '8px 2px 0' }}>{s('pollNote')}</p>
          </>
        )}
      </div>
    </Glass>
  );
}

