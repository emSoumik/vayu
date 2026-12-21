/** You > hero. A round avatar tinted by the air of the active place, a small greeting by the hour and the name as an editable field; the whole block focuses the input. */
import { useContext, useId, useState } from 'react';
import { Pencil } from 'lucide-react';
import {
  DEFAULT_PROFILE_NAME,
  initials,
  normaliseProfileName,
  useProfileName,
} from '../../hooks/useProfileName';
import { useI18n } from '../../i18n/useI18n';
import { useCopy } from '../copy';
import {
  AQI_STRIP,
  INNER_FILL,
  SP,
  TYPE,
  COLORS,
  bandIndex,
  bodyStyle,
} from '../theme';
import { ThemePickerCtx } from '../themes/picker';
import { Block } from './YouParts';
import { YOU_COPY } from './copy';
import { greetingKey } from './hooks';

import { srOnly } from '../chrome/srOnly';

export function ProfileGroup({ i }: { i: number }) {
  const { s, lang } = useI18n();
  const t = useCopy(YOU_COPY);
  const { aqi } = useContext(ThemePickerCtx);
  const { name, setName } = useProfileName();
  const stored = name === DEFAULT_PROFILE_NAME ? '' : name;
  const [draft, setDraft] = useState<string | null>(null);
  const [hour] = useState(() => new Date().getHours());
  const value = draft ?? stored;
  const id = useId();
  const hintId = useId();
  // Empty field = the default name, so show the initial of the localised word for "You" (Y, आ, ನೀ), not the stored English default.
  const letters = value.trim()
    ? initials(normaliseProfileName(value))
    : initials(s('tabYou'));
  const tint =
    aqi == null
      ? INNER_FILL
      : `color-mix(in srgb, ${AQI_STRIP[bandIndex(aqi)]} 35%, #fff)`;
  return (
    <Block i={i}>
      <h1 style={srOnly}>{s('tabYou')}</h1>
      <label
        htmlFor={id}
        className="you-profile"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: SP.lg,
          cursor: 'text',
        }}
      >
        <span
          aria-hidden="true"
          style={{
            width: 84,
            height: 84,
            borderRadius: 42,
            background: tint,
            transition: 'background-color 400ms cubic-bezier(0.23,1,0.32,1)',
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
            ...bodyStyle(lang, 30),
            lineHeight: 1,
            fontWeight: 600,
            color: COLORS.ink,
          }}
        >
          {letters}
        </span>
        <span style={{ flex: 1, minWidth: 0, display: 'block' }}>
          <span
            aria-hidden="true"
            className="you-profile-caption"
            style={{
              display: 'block',
              ...bodyStyle(lang, TYPE.body),
              color: COLORS.ink2,
              transition: 'color 200ms cubic-bezier(0.23,1,0.32,1)',
            }}
          >
            {t(greetingKey(hour))}
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: SP.sm }}>
            <input
              id={id}
              className="you-name"
              value={value}
              maxLength={40}
              autoComplete="name"
              autoCapitalize="words"
              spellCheck={false}
              enterKeyHint="done"
              aria-label={s('yoNameLabel')}
              aria-describedby={hintId}
              placeholder={s('tabYou')}
              onFocus={() => setDraft(stored)}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={() => {
                if (draft !== null) setName(draft);
                setDraft(null);
              }}
              onKeyDown={(e) =>
                e.key === 'Enter' &&
                (e.currentTarget.blur(), e.preventDefault())
              }
              style={{
                display: 'block',
                flex: 1,
                minWidth: 0,
                minHeight: 44,
                margin: 0,
                padding: 0,
                border: 'none',
                background: 'transparent',
                color: COLORS.ink,
                caretColor: COLORS.accent,
                textOverflow: 'ellipsis',
                ...bodyStyle(lang, 34),
                lineHeight: lang === 'en' ? 1.2 : 1.45,
                fontWeight: 600,
                letterSpacing: lang === 'en' ? '-0.02em' : 0,
              }}
            />
            <Pencil
              aria-hidden="true"
              size={16}
              strokeWidth={1.75}
              color={COLORS.ink3}
              style={{ flexShrink: 0 }}
            />
          </span>
          <span id={hintId} style={srOnly}>
            {s('yoNameHint')}
          </span>
        </span>
      </label>
    </Block>
  );
}
