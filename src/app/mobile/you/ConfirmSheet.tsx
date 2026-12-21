/** Destructive confirmation as a bottom sheet (drag down, X, Esc or Cancel dismiss). Red action first, Cancel under it, both full width and thumb-reachable. */
import { useI18n } from '../../i18n/useI18n';
import { Overlay, Tray } from '../chrome/Tray';
import { SP, TYPE, COLORS, bodyStyle } from '../theme';
import { ActionButton } from './YouParts';
import { useOverlayHeight } from './hooks';

export function ConfirmSheet({
  open,
  onClose,
  title,
  body,
  confirm,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  body?: string;
  confirm: string;
  onConfirm: () => void;
}) {
  const { s, lang } = useI18n();
  const H = useOverlayHeight();
  const height = Math.min(H - 24, body ? (lang === 'en' ? 340 : 400) : 252);
  return (
    <Overlay>
      <Tray open={open} onClose={onClose} title={title} height={height}>
        {body && (
          <p
            style={{
              margin: `0 0 ${SP.xl}px`,
              ...bodyStyle(lang, TYPE.body),
              color: COLORS.ink2,
            }}
          >
            {body}
          </p>
        )}
        <div style={{ display: 'grid', gap: SP.sm }}>
          <ActionButton
            tone="danger"
            onClick={onConfirm}
            style={{ minHeight: 52, fontSize: TYPE.bodyL, fontWeight: 600 }}
          >
            {confirm}
          </ActionButton>
          <ActionButton
            onClick={onClose}
            style={{ minHeight: 52, fontSize: TYPE.bodyL }}
          >
            {s('cancel')}
          </ActionButton>
        </div>
      </Tray>
    </Overlay>
  );
}
