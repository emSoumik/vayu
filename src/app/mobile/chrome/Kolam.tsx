/** Kolam line-work copied for COLORS: still mark for empty states, a draw-on loader, and a rare celebration burst. */
import { useEffect, useMemo } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { EASE, GLASS, SP, COLORS, bodyStyle } from '../theme';
import { useI18n } from '../../i18n/useI18n';

const G = 26;
const DOTS = [-1, 0, 1].flatMap((r) =>
  [-1, 0, 1].map((c) => [c * G, r * G] as const),
);

const KOLAM_PATH = (() => {
  const d = G * 1.9;
  const diamond = `M 0 ${-d} Q ${d * 0.12} ${-d * 0.12} ${d} 0 Q ${d * 0.12} ${d * 0.12} 0 ${d} Q ${-d * 0.12} ${d * 0.12} ${-d} 0 Q ${-d * 0.12} ${-d * 0.12} 0 ${-d} Z`;
  const petal = (a: number) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    const L = G * 1.25;
    const w = G * 0.55;
    const px = (x: number, y: number) =>
      `${(x * c - y * s).toFixed(1)} ${(x * s + y * c).toFixed(1)}`;
    return `M ${px(0, 0)} Q ${px(L / 2, -w)} ${px(L, 0)} Q ${px(L / 2, w)} ${px(0, 0)}`;
  };
  return [
    diamond,
    petal(-Math.PI / 4),
    petal(Math.PI / 4),
    petal((3 * Math.PI) / 4),
    petal((-3 * Math.PI) / 4),
  ].join(' ');
})();

/** Quiet kolam for empty states. */
export function KolamMark({
  size = 56,
  color = COLORS.accent,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="-60 -60 120 120"
      aria-hidden="true"
    >
      {DOTS.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={3.2} fill={color} opacity={0.8} />
      ))}
      <path
        d={KOLAM_PATH}
        fill="none"
        stroke={color}
        strokeWidth={2.6}
        strokeLinecap="round"
        opacity={0.6}
      />
    </svg>
  );
}

/** Small kolam that draws itself while something loads. */
export function KolamLoader({
  size = 26,
  color = COLORS.accent,
}: {
  size?: number;
  color?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <svg
      width={size}
      height={size}
      viewBox="-60 -60 120 120"
      aria-hidden="true"
    >
      {DOTS.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={4} fill={color} opacity={0.5} />
      ))}
      <motion.path
        d={KOLAM_PATH}
        fill="none"
        stroke={color}
        strokeWidth={5}
        strokeLinecap="round"
        initial={{ pathLength: reduce ? 1 : 0, pathOffset: 0 }}
        animate={
          reduce
            ? { pathLength: 1 }
            : { pathLength: [0, 1, 1], pathOffset: [0, 0, 1] }
        }
        transition={
          reduce
            ? { duration: 0 }
            : {
                duration: 2,
                ease: [0.65, 0, 0.35, 1],
                repeat: Infinity,
                times: [0, 0.55, 1],
              }
        }
      />
    </svg>
  );
}

const BURST = ['#9FE3C9', '#BFCBFF', '#D9CCFA', '#BFE3F5'];

/** The rare moment: a kolam draws itself, then its dots scatter like rangoli powder. */
export function KolamBurst({
  show,
  title,
  body,
  onDone,
}: {
  show: boolean;
  title: string;
  body?: string;
  onDone: () => void;
}) {
  const reduce = useReducedMotion();
  const { lang } = useI18n();
  useEffect(() => {
    if (!show) return;
    const t = setTimeout(onDone, reduce ? 2200 : 3200);
    return () => clearTimeout(t);
  }, [show, onDone, reduce]);
  const bits = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => {
        const a = (i / 34) * Math.PI * 2 + (i % 3) * 0.21;
        const dist = 100 + ((i * 47) % 110);
        return {
          x: Math.cos(a) * dist,
          y: Math.sin(a) * dist + 30,
          r: 3 + (i % 4),
          c: BURST[i % BURST.length],
        };
      }),
    [],
  );
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="burst"
          role="status"
          aria-live="polite"
          onClick={onDone}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2, ease: EASE } }}
          transition={{ duration: 0.3, ease: EASE }}
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 120,
            display: 'grid',
            placeItems: 'center',
            background: 'rgba(238,241,251,0.92)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            pointerEvents: 'auto',
          }}
        >
          <div
            style={{
              display: 'grid',
              justifyItems: 'center',
              gap: 14,
              padding: 24,
              textAlign: 'center',
            }}
          >
            <div style={{ position: 'relative', width: 200, height: 200 }}>
              {!reduce &&
                bits.map((b, i) => (
                  <motion.span
                    key={i}
                    aria-hidden="true"
                    initial={{ x: 0, y: 0, scale: 0.9, opacity: 0 }}
                    animate={{
                      x: b.x,
                      y: [0, b.y - 40, b.y],
                      scale: [0.9, 1.2, 1],
                      opacity: [0, 1, 0],
                    }}
                    transition={{
                      delay: 0.7 + (i % 6) * 0.03,
                      duration: 1.4,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    style={{
                      position: 'absolute',
                      left: 100 - b.r,
                      top: 100 - b.r,
                      width: b.r * 2,
                      height: b.r * 2,
                      borderRadius: 999,
                      background: b.c,
                    }}
                  />
                ))}
              <svg
                width={200}
                height={200}
                viewBox="-70 -70 140 140"
                aria-hidden="true"
                style={{ position: 'absolute', inset: 0 }}
              >
                {DOTS.map(([x, y], i) => (
                  <motion.circle
                    key={i}
                    cx={x}
                    cy={y}
                    r={3.6}
                    fill={COLORS.accent}
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{
                      type: 'spring',
                      duration: 0.5,
                      bounce: 0,
                      delay: reduce ? 0 : i * 0.04,
                    }}
                  />
                ))}
                <motion.path
                  d={KOLAM_PATH}
                  fill="none"
                  stroke={COLORS.accent}
                  strokeWidth={4}
                  strokeLinecap="round"
                  initial={{ pathLength: reduce ? 1 : 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{
                    duration: reduce ? 0 : 0.9,
                    ease: [0.16, 1, 0.3, 1],
                    delay: reduce ? 0 : 0.15,
                  }}
                />
              </svg>
            </div>
            <motion.h2
              initial={{ y: 14, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{
                type: 'spring',
                duration: 0.5,
                bounce: 0,
                delay: reduce ? 0 : 0.5,
              }}
              style={{
                margin: 0,
                ...bodyStyle(lang, 26),
                fontWeight: 600,
                maxWidth: 300,
                textWrap: 'balance',
              }}
            >
              {title}
            </motion.h2>
            {body && (
              <motion.p
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{
                  type: 'spring',
                  duration: 0.5,
                  bounce: 0,
                  delay: reduce ? 0 : 0.62,
                }}
                style={{
                  margin: 0,
                  ...bodyStyle(lang, 16),
                  color: COLORS.ink2,
                  maxWidth: 280,
                  textWrap: 'balance',
                }}
              >
                {body}
              </motion.p>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Quiet confirmation for every place after the first: a glass pill drops in, its kolam draws itself once. */
export function KolamToast({
  show,
  text,
  onDone,
}: {
  show: boolean;
  text: string;
  onDone: () => void;
}) {
  const reduce = useReducedMotion();
  const { lang } = useI18n();
  useEffect(() => {
    if (!show) return;
    const t = setTimeout(onDone, 2600);
    return () => clearTimeout(t);
  }, [show, onDone]);
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="toast"
          role="status"
          aria-live="polite"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: -16 }}
          animate={{
            opacity: 1,
            y: 0,
            transition: { duration: 0.4, ease: EASE },
          }}
          exit={{ opacity: 0, transition: { duration: 0.2, ease: EASE } }}
          style={{
            position: 'absolute',
            top: 'calc(var(--vw-top, 56px) + 4px)',
            left: 0,
            right: 0,
            zIndex: 130,
            display: 'flex',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              ...GLASS,
              ...bodyStyle(lang, 15),
              fontWeight: 600,
              color: COLORS.ink,
              display: 'inline-flex',
              alignItems: 'center',
              gap: SP.sm,
              minHeight: 48,
              padding: '0 20px 0 14px',
              borderRadius: 999,
              maxWidth: 'calc(100% - 40px)',
            }}
          >
            <svg
              width={30}
              height={30}
              viewBox="-60 -60 120 120"
              aria-hidden="true"
            >
              {DOTS.map(([x, y], i) => (
                <circle
                  key={i}
                  cx={x}
                  cy={y}
                  r={4}
                  fill={COLORS.accent}
                  opacity={0.5}
                />
              ))}
              <motion.path
                d={KOLAM_PATH}
                fill="none"
                stroke={COLORS.accent}
                strokeWidth={5}
                strokeLinecap="round"
                initial={{ pathLength: reduce ? 1 : 0 }}
                animate={{ pathLength: 1 }}
                transition={{
                  duration: reduce ? 0 : 0.9,
                  ease: EASE,
                  delay: 0.2,
                }}
              />
            </svg>
            <span
              style={{
                minWidth: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {text}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
