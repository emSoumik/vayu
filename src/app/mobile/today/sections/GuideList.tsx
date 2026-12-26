/** Variant U: "For you right now" as a plain list on the sheet. No card, no icon boxes: icon, label, verdict as text with a tone dot, hairlines inset to the text edge. */
import type { ReactNode } from 'react';
import { Footprints, Users, Wind } from 'lucide-react';
import { useI18n } from '../../../i18n/useI18n';
import { SYS, type Hue } from '../../pigments';
import { SwapText } from '../../chrome/Ui';
import { SP, TYPE, COLORS, bodyStyle } from '../../theme';
import { useCopy } from '../../copy';
import { COPY } from './guideCopy';
import { MaskIcon } from './icons';
import { VERDICT_KEY } from './guide';
import type { Guide, Verdict } from './guide';

const ICON_W = 20;
const ROW_MIN = 56;
const DOT = 6;

function Row({
  icon,
  label,
  hint,
  first,
  children,
}: {
  icon: ReactNode;
  label: string;
  hint?: string;
  first?: boolean;
  children: ReactNode;
}) {
  const { lang } = useI18n();
  return (
    <li
      style={{
        position: 'relative',
        display: 'grid',
        gridTemplateColumns: `${ICON_W}px minmax(0, 1fr) auto`,
        alignItems: 'center',
        columnGap: SP.md,
        minHeight: ROW_MIN,
        padding: `${SP.sm}px 0`,
      }}
    >
      {!first && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 0,
            left: ICON_W + SP.md,
            right: 0,
            height: 1,
            background: COLORS.hairline,
          }}
        />
      )}
      <span
        aria-hidden="true"
        style={{ display: 'inline-flex', color: COLORS.ink2 }}
      >
        {icon}
      </span>
      <span style={{ minWidth: 0 }}>
        <span style={{ display: 'block', ...bodyStyle(lang, TYPE.body) }}>
          {label}
        </span>
        {hint && (
          <span
            style={{
              display: 'block',
              ...bodyStyle(lang, TYPE.caption),
              color: COLORS.ink2,
            }}
          >
            {hint}
          </span>
        )}
      </span>
      {children}
    </li>
  );
}

export interface GuideListProps {
  guide: Guide | null;
  hue: Hue | null;
  airOut: string | null;
  /** Ozone carries this number: a mask is no answer to it. */
  ozone?: boolean;
}

export function GuideList({
  guide,
  hue,
  airOut,
  ozone = false,
}: GuideListProps) {
  const { lang, s } = useI18n();
  const t = useCopy(COPY);
  const dot = guide
    ? guide.level === 'ok'
      ? SYS.green
      : SYS[hue ?? 'orange']
    : COLORS.ink3;
  const word = {
    ...bodyStyle(lang, TYPE.body),
    fontWeight: 600,
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    whiteSpace: 'nowrap',
  } as const;

  const verdict = (v: Verdict | null) =>
    v == null ? (
      <span style={{ ...word, color: COLORS.ink3 }}>
        <span role="img" aria-label={s('trNoData')}>
          –
        </span>
      </span>
    ) : (
      <span style={word}>
        <span
          aria-hidden="true"
          style={{
            width: DOT,
            height: DOT,
            borderRadius: DOT,
            background: dot,
            flexShrink: 0,
            transition: 'background-color 300ms cubic-bezier(0.23,1,0.32,1)',
          }}
        />
        <SwapText id={v}>{t(VERDICT_KEY[v])}</SwapText>
      </span>
    );

  const icon = { size: ICON_W, strokeWidth: 1.5, 'aria-hidden': true } as const;
  return (
    <ul role="list" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      <Row first icon={<Footprints {...icon} />} label={t('walk')}>
        {verdict(guide?.walk ?? null)}
      </Row>
      <Row
        icon={<Wind {...icon} />}
        label={t('windows')}
        hint={
          guide?.windows === 'shut' && airOut
            ? t('airOutAt', { time: airOut })
            : undefined
        }
      >
        {verdict(guide?.windows ?? null)}
      </Row>
      <Row
        icon={<MaskIcon />}
        label={t('mask')}
        hint={ozone && guide?.mask !== 'none' ? t('maskOzone') : undefined}
      >
        {verdict(
          ozone && guide?.mask === 'n95' ? 'optional' : (guide?.mask ?? null),
        )}
      </Row>
      <Row
        icon={<Users {...icon} />}
        label={t('sensitive')}
        hint={t('sensitiveWho')}
      >
        {verdict(guide?.sensitive ?? null)}
      </Row>
    </ul>
  );
}
