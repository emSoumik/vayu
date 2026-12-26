/** The centred paragraph under the number. Key words dark, the rest soft. When it changes, only the words that differ blur out and settle in; the words that stay slide to their new place. */
import type { CSSProperties } from 'react';
import type { Lang } from '../../../i18n/useI18n';
import { INNER_FILL, displayStyle } from '../../theme';
import { srOnly } from '../../chrome/srOnly';
import { plainOf } from './marked';
import { SettleWords } from './SettleWords';
import { useStableHeight } from './useStableHeight';

const SIZE = 26;

export function DayParagraph({
  text,
  lang,
  loadingLabel,
  scope,
}: {
  /** Null while loading. */
  text: string | null;
  lang: Lang;
  loadingLabel: string;
  /** The place: a tall paragraph for one city leaves no gap under a short one for another. */
  scope: string;
}) {
  const lineH = Math.round(SIZE * (lang === 'en' ? 1.3 : 1.45));
  const { inner, minHeight } = useStableHeight(`${lang}:${scope}`, lineH * 3);
  const type: CSSProperties = {
    ...displayStyle(lang, SIZE),
    lineHeight: `${lineH}px`,
    margin: 0,
    textAlign: 'center',
    textWrap: 'balance',
    overflowWrap: 'break-word',
  };

  return (
    <div style={{ minHeight, minWidth: 0 }}>
      <div ref={inner} style={{ position: 'relative', minWidth: 0 }}>
        {text == null ? (
          <div role="status" aria-busy="true" aria-label={loadingLabel}>
            {['88%', '96%', '56%'].map((w) => (
              <div
                key={w}
                aria-hidden="true"
                style={{ height: lineH, display: 'grid', placeItems: 'center' }}
              >
                <div
                  style={{
                    height: 20,
                    width: w,
                    borderRadius: 10,
                    background: INNER_FILL,
                  }}
                />
              </div>
            ))}
          </div>
        ) : (
          <>
            <p style={srOnly}>{plainOf(text)}</p>
            <p aria-hidden="true" style={type}>
              <SettleWords text={text} />
            </p>
          </>
        )}
      </div>
    </div>
  );
}
