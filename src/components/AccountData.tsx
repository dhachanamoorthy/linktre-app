import { Alert, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material';
import { useMutation } from '@tanstack/react-query';
import { useSnackbar } from 'notistack';
import { useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { api, ApiError, errorMessage } from '../lib/api';
import { downloadJson } from '../lib/download';
import { ConfirmDialog } from './ConfirmDialog';

const CONFIRM_WORD = 'DELETE';

/** Download a copy of everything, or delete the account. */
export function AccountData() {
  const { signOut } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');

  const download = useMutation({
    mutationFn: api.exportAccount,
    onSuccess: (data) => downloadJson(`linkpost-data-${data.exportedAt.slice(0, 10)}.json`, data),
    onError: (err) => enqueueSnackbar(errorMessage(err), { variant: 'error' }),
  });
  const remove = useMutation({
    mutationFn: api.deleteAccount,
    onSuccess: async () => {
      enqueueSnackbar('Your account was deleted', { variant: 'success' });
      await signOut();
    },
  });
  // The API wants a recent sign-in: signing out and in again is the way for every provider.
  const needsSignIn = remove.error instanceof ApiError && remove.error.code === 'REAUTH_REQUIRED';

  const close = () => {
    setOpen(false);
    setTyped('');
    remove.reset();
  };

  return (
    <Card>
      <CardContent sx={{ p: 3 }}>
        <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
          <Typography variant="h6">Your data</Typography>
          <Typography variant="body2" color="text.secondary">
            Download your profile, pages, links and analytics as a JSON file.
          </Typography>
          <Button variant="outlined" loading={download.isPending} onClick={() => download.mutate()}>
            Download my data
          </Button>
          <Typography variant="body2" color="text.secondary">
            Deleting your account removes your pages, links, analytics and uploaded images. It can&apos;t be undone.
          </Typography>
          <Button color="error" onClick={() => setOpen(true)}>
            Delete account
          </Button>
        </Stack>
      </CardContent>

      <ConfirmDialog
        open={open}
        title="Delete your account?"
        confirmLabel="Delete my account"
        busy={typed !== CONFIRM_WORD || remove.isPending || needsSignIn}
        onConfirm={() => remove.mutate()}
        onClose={() => !remove.isPending && close()}
      >
        <Stack spacing={2}>
          <span>
            Your public pages stop working and their names become free for anyone to take. This can&apos;t be undone.
          </span>
          <TextField
            label={`Type ${CONFIRM_WORD} to confirm`}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            sx={{ mt: 1 }}
          />
          {needsSignIn ? (
            <Alert severity="warning" action={<Button onClick={() => void signOut()}>Sign out</Button>}>
              {errorMessage(remove.error)}
            </Alert>
          ) : (
            remove.error && <Alert severity="error">{errorMessage(remove.error)}</Alert>
          )}
        </Stack>
      </ConfirmDialog>
    </Card>
  );
}
