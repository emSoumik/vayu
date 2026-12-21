/** Step 1. The wordmark at hero scale, the six-band scale as the quiet hero object, one line of value, three things the app does (bare icon, title, one line). */
import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Bell, Clock, Route, type LucideIcon } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import { AqiScale } from '../chrome/Ui';
import { useCopy } from '../copy';
import { EASE, SP, TYPE, COLORS, bodyStyle, displayStyle } from '../theme';
import { ONB } from './copy';
import { COLOR_T, type Tone } from './tone';

/** First-run entrance: fade up, staggered by block. Later visits (Back) show everything at once. */
function Rise({
  i,
  intro,
  children,
  style,
}: {
  i: number;
  intro: boolean;
  children: ReactNode;
  style?: CSSProperties;
}) {
  const reduce = !!useReducedMotion();
  return (
    <motion.div
      initial={
        intro ? (reduce ? { opacity: 0 } : { opacity: 0, y: 12 }) : false
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE, delay: 0.1 + i * 0.07 }}
      style={style}
    >
      {children}
    </motion.div>
  );
}

function Benefit({
  Icon,
  title,
  sub,
  compact,
}: {
  Icon: LucideIcon;
  title: string;
  sub: string;
  compact: boolean;
}) {
  const { lang } = useI18n();
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: SP.lg }}>
      <span
        aria-hidden="true"
        style={{
          width: 44,
          height: 44,
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
        }}
      >
        <Icon size={22} strokeWidth={1.75} color={COLORS.ink} />
      </span>
      <span style={{ minWidth: 0 }}>
        <span
          style={{
            ...bodyStyle(lang, TYPE.bodyL),
            display: 'block',
            fontWeight: 600,
            lineHeight: lang === 'en' ? 1.3 : 1.5,
          }}
        >
          {title}
        </span>
        {!compact && (
          <span
            style={{
              ...bodyStyle(lang, TYPE.body),
              display: 'block',
              color: COLORS.ink2,
              lineHeight: lang === 'en' ? 1.35 : 1.55,
            }}
          >
            {sub}
          </span>
        )}
      </span>
    </div>
  );
}

export function Welcome({
  intro,
  tone,
  boxH,
  headingRef,
  demoAqi = null,
}: {
  intro: boolean;
  tone: Tone;
  boxH: number;
  headingRef: (el: HTMLHeadingElement | null) => void;
  demoAqi?: number | null;
}) {
  const { s, lang } = useI18n();
  const t = useCopy(ONB);
  const indic = lang !== 'en';
  // Small screens or taller scripts: while the layout would scroll, step down. 0 full, 1 tight with no sublines, 2 hero only. Measured, so any language works.
  const root = useRef<HTMLDivElement>(null);
  const layoutKey = `${lang}|${boxH}`;
  const [fit, setFit] = useState({ key: layoutKey, level: 0 });
  const level = fit.key === layoutKey ? fit.level : 0;
  useLayoutEffect(() => {
    const el = root.current;
    const page = el?.parentElement;
    if (!el || !page) return;
    const check = () => {
      if (
        level < 2 &&
        el.offsetHeight > page.clientHeight - (SP.xl + SP.lg) + 1
      ) {
        setFit({ key: layoutKey, level: level + 1 });
      }
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [level, layoutKey]);
  const tight = level >= 1;
  const mark: CSSProperties = {
    ...displayStyle(lang, TYPE.hero, 500),
    fontSize: tight
      ? 'clamp(64px, 11cqh, 96px)'
      : 'clamp(76px, 13.5cqh, ' + TYPE.hero + 'px)',
    letterSpacing: indic ? 0 : '-0.05em',
    lineHeight: indic ? 1.3 : 1,
    color: tone.ink,
    textShadow: tone.shadow,
    transition: COLOR_T,
  };
  return (
    <div
      ref={root}
      style={{
        minHeight: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: tight ? SP.lg : SP.xl,
      }}
    >
      <div style={{ flex: 1 }} />
      <div>
        <h1
          ref={headingRef}
          tabIndex={-1}
          aria-label={s('v3Welcome')}
          style={{ margin: 0, outline: 'none' }}
        >
          <Rise i={0} intro={intro}>
            <span
              style={{
                ...bodyStyle(lang, TYPE.bodyL),
                display: 'block',
                fontWeight: 500,
                color: tone.ink2,
                textShadow: tone.shadow,
                transition: COLOR_T,
              }}
            >
              {s('v3Hello')}
            </span>
          </Rise>
          <Rise i={1} intro={intro}>
            <span
              aria-hidden="true"
              style={{ ...mark, display: 'block', marginTop: SP.lg }}
            >
              {s('v3Brand')}
            </span>
          </Rise>
        </h1>
        <Rise i={2} intro={intro} style={{ marginTop: tight ? SP.md : SP.lg }}>
          <AqiScale
            compact
            aqi={demoAqi}
            label={s('v4Scale')}
            style={{ width: '100%', margin: 0 }}
          />
        </Rise>
        <Rise i={3} intro={intro} style={{ marginTop: tight ? SP.lg : SP.xl }}>
          <p
            style={{
              ...displayStyle(lang, tight ? 22 : 24),
              margin: 0,
              maxWidth: 320,
              textWrap: 'balance',
            }}
          >
            {t('value')}
          </p>
        </Rise>
      </div>
      {level < 2 && (
        <>
          <div style={{ flex: 1.3 }} />
          <div style={{ display: 'grid', gap: tight ? SP.md : SP.lg }}>
            <Rise i={4} intro={intro}>
              <Benefit
                Icon={Clock}
                title={t('benHourTitle')}
                sub={t('benHourSub')}
                compact={tight}
              />
            </Rise>
            <Rise i={5} intro={intro}>
              <Benefit
                Icon={Route}
                title={t('benRouteTitle')}
                sub={t('benRouteSub')}
                compact={tight}
              />
            </Rise>
            <Rise i={6} intro={intro}>
              <Benefit
                Icon={Bell}
                title={s('v3AlertsTitle')}
                sub={t('benAlertSub')}
                compact={tight}
              />
            </Rise>
          </div>
        </>
      )}
      {level >= 2 && <div style={{ flex: 1.3 }} />}
    </div>
  );
}
