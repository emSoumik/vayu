/** You > Clear data. A red row in a card of its own; the confirmation is a bottom sheet. */
import { useState } from 'react';
import { useI18n } from '../../i18n/useI18n';
import { clearVayuStorage } from '../lib/newPlace';
import { Card } from '../chrome/Ui';
import { FLAT } from './surface';
import { Cell, RowText } from './YouParts';
import { ConfirmSheet } from './ConfirmSheet';

export function ClearRow() {
  const { s } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Card className="you-card" radius={20} style={{ padding: 0, ...FLAT }}>
        <Cell onClick={() => setOpen(true)}>
          <RowText title={s('setClearData')} tone="danger" />
        </Cell>
      </Card>
      <ConfirmSheet
        open={open}
        onClose={() => setOpen(false)}
        title={s('yoClearTitle')}
        body={s('yoClearBody')}
        confirm={s('setClearData')}
        onConfirm={() => {
          clearVayuStorage(window.localStorage);
          window.location.reload();
        }}
      />
    </>
  );
}
