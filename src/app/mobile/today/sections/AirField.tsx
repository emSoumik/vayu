/** "In the air": what is floating outside, as particles you can sort. Each pollutant has its own shape (fine specks, dust grains, the NO₂ and O₃
 * molecules) and as many of them as its share of the guide value. Choosing one brings its particles forward, and the reading above follows. The
 * main driver is chosen first. */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { AirPollutant } from '../../../components/now/airReading';
import { useI18n } from '../../../i18n/useI18n';
import { useCopy } from '../../copy';
import { PANEL_X } from '../../chrome/Panel';
import { RollingNumber, SectionLabel, SwapText } from '../../chrome/Ui';
import {
  COLORS,
  DUR,
  EASE,
  INNER_FILL,
  PRESS,
  PRESS_T,
  SP,
  SPRING,
  TYPE,
  bodyStyle,
  displayStyle,
} from '../../theme';
import { COPY } from './driverCopy';
import { UCOPY } from './forYouCopy';
import {
  isMeasured,
  particleCount,
  ratioColor,
  ratioOf,
  shareOfGuide,
  splitPollutants,
} from './pollutantModel';
import { useDrawn } from './tileUtils';

const FIELD_H = 148;
const TRACK = 'rgba(16,22,43,0.08)';
type Id = AirPollutant['id'];
const hash = (a: number, b: number) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

function drawOne(g: CanvasRenderingContext2D, id: Id, i: number) {
  const ball = (x: number, y: number, r: number) => {
    g.moveTo(x + r, y);
    g.arc(x, y, r, 0, Math.PI * 2);
  };
  g.beginPath();
  if (id === 'pm25') ball(0, 0, 1.5 + 1.1 * hash(i, 1));
  else if (id === 'pm10') {
    const r = 4 + 3.2 * hash(i, 2);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      const q = r * (0.74 + 0.4 * hash(i, k + 3));
      if (k) g.lineTo(Math.cos(a) * q, Math.sin(a) * q);
      else g.moveTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    g.closePath();
  } else {
    // Bent molecules: one atom in the middle, an oxygen on each side.
    const mid = id === 'no2' ? 4.6 : 3.6;
    ball(0, -1.4, mid);
    ball(-6, 2.6, 3.6);
    ball(6, 2.6, 3.6);
  }
  g.fill();
}

function Field({
  pols,
  chosen,
}: {
  pols: readonly AirPollutant[];
  chosen: Id;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduce = !!useReducedMotion();
  const live = useRef({ pols, chosen, redraw: () => {} });
  live.current.pols = pols;
  live.current.chosen = chosen;
  useEffect(() => live.current.redraw(), [pols, chosen]);

  useEffect(() => {
    const el = canvas.current;
    const g = el?.getContext('2d');
    if (!el || !g) return;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let last = 0;
    let t = 0;
    let seen = typeof IntersectionObserver === 'undefined';
    const front: Partial<Record<Id, number>> = {};
    const shown: Partial<Record<Id, number>> = {};

    const draw = (dt: number) => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const { pols: all, chosen: pick } = live.current;
      // The chosen kind is drawn last, on top.
      const order = [...all].sort(
        (a, b) => Number(a.id === pick) - Number(b.id === pick),
      );
      all.forEach((p) => {
        const step = reduce || dt < 0 ? 1 : 1 - Math.exp(-dt * 5);
        const f = front[p.id] ?? (p.id === pick ? 1 : 0);
        front[p.id] = f + ((p.id === pick ? 1 : 0) - f) * step;
        const n = shown[p.id] ?? 0;
        shown[p.id] = n + (particleCount(p) - n) * step;
      });
      for (const p of order) {
        const f = front[p.id] ?? 0;
        const n = shown[p.id] ?? 0;
        const seed = p.id.charCodeAt(0) + p.id.charCodeAt(p.id.length - 1) * 3;
        const speed = p.id === 'pm10' ? 5 : p.id === 'pm25' ? 11 : 8;
        for (let i = 0; i < Math.ceil(n); i++) {
          // Spread evenly (a low-discrepancy sequence), so they never bunch up by chance.
          const a = (i * 0.26653 + hash(seed, 1)) % 1;
          const b = (i * 0.15085 + hash(seed, 2)) % 1;
          const c = hash(i, seed + 2);
          const span = w + 40;
          const x0 =
            ((((a * span + t * speed * (0.5 + c)) % span) + span) % span) - 20;
          const y0 =
            14 + b * (h - 28) + Math.sin(t * (0.3 + 0.4 * c) + i) * (5 + 5 * c);
          // Coming forward: towards the middle of the field, and larger.
          const x = x0 + (w / 2 - x0) * 0.16 * f;
          const y = y0 + (h / 2 - y0) * 0.24 * f;
          const edge = Math.min(1, (x0 + 20) / 36, (w + 20 - x0) / 36);
          const size = (0.7 + 0.5 * f) * Math.min(1, n - i);
          g.save();
          g.translate(x, y);
          g.rotate(
            a * 6.28 + (p.id === 'pm25' ? 0 : Math.sin(t * 0.25 + i) * 0.7),
          );
          g.scale(size, size);
          g.globalAlpha = Math.max(0, edge) * 0.13 * (1 - f);
          g.fillStyle = COLORS.ink;
          if (f < 0.98) drawOne(g, p.id, i);
          g.globalAlpha = Math.max(0, edge) * f * (0.3 + 0.45 * c);
          g.fillStyle = ratioColor(ratioOf(p) ?? 0);
          if (f > 0.02) drawOne(g, p.id, i);
          g.restore();
        }
      }
      g.globalAlpha = 1;
    };
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      t += dt;
      draw(dt);
      raf = requestAnimationFrame(tick);
    };
    const run = (on: boolean) => {
      cancelAnimationFrame(raf);
      last = 0;
      if (on && !reduce) raf = requestAnimationFrame(tick);
    };
    const size = () => {
      w = el.offsetWidth;
      h = el.offsetHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      draw(reduce ? -1 : 0);
    };
    live.current.redraw = () => {
      if (reduce) draw(-1);
    };
    const ro = new ResizeObserver(size);
    ro.observe(el);
    const io = seen
      ? null
      : new IntersectionObserver(([e]) => {
          seen = e.isIntersecting;
          run(seen);
        });
    io?.observe(el);
    if (seen) run(true);
    return () => {
      ro.disconnect();
      io?.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [reduce]);

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      style={{ display: 'block', width: '100%', height: '100%' }}
    />
  );
}

function Bar({ share, color }: { share: number; color: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const drawn = useDrawn(ref);
  return (
    <span
      ref={ref}
      aria-hidden="true"
      style={{
        position: 'relative',
        display: 'block',
        height: 4,
        marginTop: SP.sm,
        borderRadius: 4,
        background: TRACK,
        overflow: 'hidden',
      }}
    >
      <motion.span
        initial={false}
        animate={{ scaleX: drawn ? share : 0 }}
        transition={
          reduce ? { duration: 0 } : { duration: DUR.roll, ease: EASE }
        }
        style={{
          display: 'block',
          height: '100%',
          transformOrigin: 'left center',
          borderRadius: 4,
          background: color,
        }}
      />
    </span>
  );
}

export function AirField({
  pols,
  loading,
}: {
  pols: readonly AirPollutant[] | null;
  loading: boolean;
}) {
  const { lang, s } = useI18n();
  const t = useCopy(COPY);
  const u = useCopy(UCOPY);
  const pane = useId();
  const reduce = useReducedMotion();
  const [picked, setPicked] = useState<Id | null>(null);
  const all = useMemo(() => pols ?? [], [pols]);
  const { driver } = useMemo(() => splitPollutants(all), [all]);
  const ready = !loading && !!pols;
  const chosen =
    all.find((p) => p.id === picked && isMeasured(p)) ?? driver ?? null;
  const ratio = chosen ? ratioOf(chosen) : null;
  const share =
    ratio == null
      ? ''
      : ratio >= 1.05
        ? t('timesAria', { x: (Math.round(ratio * 10) / 10).toFixed(1) })
        : t('shareAria', { share: Math.round(ratio * 100) });
  const caption = {
    ...bodyStyle(lang, TYPE.caption),
    color: COLORS.ink2,
  };

  if (!ready || !chosen)
    return (
      <section aria-busy={!ready || undefined}>
        <SectionLabel style={{ margin: `0 0 ${SP.sm}px` }}>
          {u('inAir')}
        </SectionLabel>
        {ready ? (
          <p style={{ ...caption, margin: 0 }}>{t('noReadings')}</p>
        ) : (
          <div
            role="status"
            aria-label={s('loading')}
            style={{
              height: FIELD_H + 190,
              borderRadius: 24,
              background: INNER_FILL,
            }}
          />
        )}
      </section>
    );

  return (
    <section>
      <SectionLabel style={{ margin: `0 0 ${SP.sm}px` }}>
        {u('inAir')}
      </SectionLabel>
      <div aria-live="polite">
        <div
          style={{
            ...displayStyle(lang, 26, 600),
            lineHeight: lang === 'en' ? 1.2 : 1.4,
          }}
        >
          <SwapText id={chosen.id}>
            {t(`name_${chosen.id}`)}
            {chosen.id === driver?.id && (
              <span style={{ ...caption, marginInlineStart: SP.sm }}>
                {t('mainDriver')}
              </span>
            )}
          </SwapText>
        </div>
        <p
          style={{
            ...bodyStyle(lang, TYPE.body),
            color: COLORS.ink2,
            margin: '4px 0 0',
            textWrap: 'pretty',
          }}
        >
          <SwapText id={chosen.id}>{t(`about_${chosen.id}`)}</SwapText>
        </p>
        <p
          style={{
            ...bodyStyle(lang, TYPE.body),
            fontWeight: 600,
            margin: '2px 0 0',
          }}
        >
          {Math.round(chosen.value ?? 0)} {chosen.unit} · {share}
        </p>
      </div>
      <div
        style={{
          height: FIELD_H,
          margin: `${SP.sm}px -${PANEL_X}px`,
        }}
      >
        <Field pols={all} chosen={chosen.id} />
      </div>
      <div
        role="group"
        aria-label={u('inAir')}
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${all.length}, minmax(0, 1fr))`,
          margin: '0 -10px',
        }}
      >
        {all.map((p) => {
          const on = p.id === chosen.id;
          const has = isMeasured(p);
          const r = ratioOf(p);
          return (
            <motion.button
              key={p.id}
              type="button"
              className="app-focus"
              aria-pressed={on}
              disabled={!has}
              aria-label={
                has
                  ? `${p.label}, ${Math.round(p.value)} ${p.unit}, ${u('guideBar', { share: Math.round((r ?? 0) * 100) })}`
                  : `${p.label}, ${s('trNoData')}`
              }
              onClick={() => setPicked(p.id)}
              whileTap={{ scale: PRESS }}
              transition={PRESS_T}
              style={{
                position: 'relative',
                minWidth: 0,
                padding: '10px 10px 14px',
                border: 'none',
                borderRadius: 18,
                background: 'transparent',
                color: COLORS.ink,
                font: 'inherit',
                textAlign: 'start',
                cursor: has ? 'pointer' : 'default',
                touchAction: 'manipulation',
                WebkitTapHighlightColor: 'transparent',
              }}
            >
              {on && (
                <motion.span
                  layoutId={pane}
                  aria-hidden="true"
                  transition={reduce ? { duration: 0 } : SPRING}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: 18,
                    background: INNER_FILL,
                  }}
                />
              )}
              <span
                style={{
                  ...caption,
                  position: 'relative',
                  display: 'block',
                  color: on ? COLORS.ink : COLORS.ink2,
                  fontWeight: on ? 600 : 400,
                }}
              >
                {p.label}
              </span>
              <span
                style={{
                  ...displayStyle(lang, 22),
                  position: 'relative',
                  display: 'block',
                  lineHeight: 1.25,
                }}
              >
                {has ? <RollingNumber value={Math.round(p.value)} /> : '–'}
              </span>
              <Bar
                share={shareOfGuide(r)}
                color={r != null ? ratioColor(r) : TRACK}
              />
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
