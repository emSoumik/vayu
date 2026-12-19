/** PROTOTYPE (throwaway): You > Clear data. A quiet red text button in the footer; the confirmation is a bottom sheet. */
import { useState } from 'react';
import { useI18n } from '../../../../i18n/useI18n';
import { clearVayuStorage } from '../../../lib/newPlace';
import { TextButton } from '../YouParts';
import { ConfirmSheet } from './ConfirmSheet';

export function ClearButton() {
  const { s } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <TextButton tone="danger" onClick={() => setOpen(true)}>{s('setClearData')}</TextButton>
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
