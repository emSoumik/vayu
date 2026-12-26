/** The search field: a combobox over the rows below it, with a clear button and, in a sheet, Cancel. */
import type { KeyboardEvent, RefObject } from 'react';
import { motion } from 'motion/react';
import { Search, X } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import {
  COLORS,
  INNER_FILL,
  PRESS,
  PRESS_T,
  SHEET,
  SP,
  TYPE,
  bodyStyle,
} from '../theme';
import { ACCENT_TEXT } from '../you/YouParts';

export function SearchField({
  input,
  mode,
  hint,
  value,
  onChange,
  onKeyDown,
  onCancel,
  listIds,
  activeId,
}: {
  input: RefObject<HTMLInputElement>;
  mode: 'sheet' | 'inline' | 'card';
  hint: string;
  value: string;
  onChange: (value: string) => void;
  onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => void;
  onCancel?: () => void;
  /** Ids of the lists it searches, and of the row Enter would pick. */
  listIds: string;
  activeId?: string;
}) {
  const { s, lang } = useI18n();
  const card = mode === 'card';
  return (
    <form
      role="search"
      onSubmit={(e) => e.preventDefault()}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: SP.xs,
        padding: card
          ? `${SP.sm}px ${SP.md}px ${SP.md}px`
          : `0 ${mode === 'sheet' ? SHEET.padX : SP.lg}px ${SP.sm}px`,
        flexShrink: 0,
        margin: 0,
      }}
    >
      <div
        className="place-search-field"
        onClick={() => input.current?.focus()}
        style={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          height: card ? 56 : 48,
          boxSizing: 'border-box',
          padding: '0 4px 0 16px',
          borderRadius: card ? 20 : 999,
          background: INNER_FILL,
          cursor: 'text',
        }}
      >
        <Search
          size={18}
          strokeWidth={1.75}
          color={COLORS.ink2}
          aria-hidden="true"
          style={{ flexShrink: 0 }}
        />
        <input
          ref={input}
          role="combobox"
          aria-expanded="true"
          aria-controls={listIds}
          aria-activedescendant={activeId}
          aria-autocomplete="list"
          aria-label={hint}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={hint}
          type="search"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="words"
          spellCheck={false}
          data-1p-ignore=""
          data-lpignore="true"
          style={{
            flex: 1,
            minWidth: 0,
            height: 48,
            padding: 0,
            border: 0,
            outline: 'none',
            background: 'transparent',
            fontSize: 16,
            fontFamily: 'inherit',
            color: COLORS.ink,
            textOverflow: 'ellipsis',
          }}
        />
        <span
          style={{
            width: 44,
            height: 44,
            flexShrink: 0,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {value && (
            <motion.button
              type="button"
              aria-label={s('clear')}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
                input.current?.focus({ preventScroll: true });
              }}
              whileTap={{ scale: PRESS }}
              transition={PRESS_T}
              className="app-focus"
              style={{
                width: 44,
                height: 44,
                border: 0,
                background: 'transparent',
                color: COLORS.ink2,
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
                touchAction: 'manipulation',
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 10,
                  display: 'grid',
                  placeItems: 'center',
                  background: 'rgba(16,22,43,0.62)',
                  color: COLORS.white,
                }}
              >
                <X size={12} strokeWidth={2.25} />
              </span>
            </motion.button>
          )}
        </span>
      </div>
      {mode !== 'inline' && onCancel && (
        <motion.button
          type="button"
          onClick={onCancel}
          whileTap={{ scale: PRESS }}
          transition={PRESS_T}
          className="app-focus"
          style={{
            ...bodyStyle(lang, TYPE.bodyL),
            flexShrink: 0,
            minHeight: 44,
            padding: '0 4px 0 8px',
            border: 0,
            background: 'transparent',
            color: ACCENT_TEXT,
            cursor: 'pointer',
            touchAction: 'manipulation',
            fontWeight: 500,
          }}
        >
          {s('cancel')}
        </motion.button>
      )}
    </form>
  );
}
