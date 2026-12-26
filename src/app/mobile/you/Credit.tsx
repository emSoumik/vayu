/** The last lines of You: who built Vayu (linked to their portfolio) and where the app lives. */
import { ArrowUpRight } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import { useCopy } from '../copy';
import { TYPE, COLORS, bodyStyle } from '../theme';
import { YOU_COPY } from './copy';
import { ACCENT_TEXT } from './YouParts';

export function Credit() {
  const { lang } = useI18n();
  const t = useCopy(YOU_COPY);
  const line = {
    margin: 0,
    textAlign: 'center',
    ...bodyStyle(lang, TYPE.caption),
    color: COLORS.ink2,
  } as const;
  return (
    <div>
      <p style={{ ...line, ...bodyStyle(lang, TYPE.body) }}>
        {t('builtBy')}{' '}
        <a
          href="https://soumik.design/"
          target="_blank"
          rel="noreferrer"
          className="app-focus"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 3,
            minHeight: 44,
            borderRadius: 8,
            color: ACCENT_TEXT,
            fontWeight: 500,
            textDecoration: 'none',
          }}
        >
          Soumik Halder
          <ArrowUpRight size={15} strokeWidth={2} aria-hidden="true" />
        </a>
      </p>
      <p style={{ ...line, marginTop: -6 }}>vayu.soumik.design</p>
    </div>
  );
}
