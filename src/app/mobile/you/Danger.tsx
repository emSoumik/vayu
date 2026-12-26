/** You > Clear data. A red row on its own at the end of the lists; the confirmation is a bottom sheet. */
import { useState } from 'react';
import { useI18n } from '../../i18n/useI18n';
import { clearVayuStorage } from '../lib/newPlace';
import { Cell, RowText } from './YouParts';
import { ConfirmSheet } from './ConfirmSheet';

export function ClearButton() {
  const { s } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Cell onClick={() => setOpen(true)} popup>
        <RowText title={s('setClearData')} tone="danger" />
      </Cell>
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
