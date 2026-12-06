import PhotoCameraRoundedIcon from '@mui/icons-material/PhotoCameraRounded';
import { Button } from '@mui/material';
import { useSnackbar } from 'notistack';
import { useRef, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { errorMessage } from '../lib/api';
import { uploadImage } from '../lib/firebase';

/** Picks an image, uploads it to Firebase Storage and hands back the URL. */
export function ImageUploadButton({ label = 'Upload photo', onUploaded }: { label?: string; onUploaded: (url: string) => void }) {
  const { user } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const onFile = async (file: File | undefined) => {
    if (!file || !user) return;
    setBusy(true);
    try {
      onUploaded(await uploadImage(user.uid, file));
    } catch (err) {
      enqueueSnackbar(errorMessage(err), { variant: 'error' });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
      <Button
        variant="outlined"
        startIcon={<PhotoCameraRoundedIcon />}
        loading={busy}
        onClick={() => input.current?.click()}
      >
        {label}
      </Button>
    </>
  );
}
