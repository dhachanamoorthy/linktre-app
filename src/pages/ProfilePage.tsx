import { Alert, Avatar, Box, Button, Card, CardContent, Divider, Skeleton, Stack, TextField, Typography } from '@mui/material';
import { useSnackbar } from 'notistack';
import { useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { AccountData } from '../components/AccountData';
import { ImageUploadButton } from '../components/ImageUploadButton';
import { errorMessage } from '../lib/api';
import { useMe, useUpdateMe } from '../lib/queries';

const PROVIDER_NAMES: Record<string, string> = {
  'google.com': 'Google',
  'github.com': 'GitHub',
  phone: 'Phone',
  password: 'Email',
};

export function ProfilePage() {
  const { user, signOut } = useAuth();
  const { data: me, isPending, error } = useMe();
  const update = useUpdateMe();
  const { enqueueSnackbar } = useSnackbar();
  // null = not edited, show the saved name.
  const [editedName, setDisplayName] = useState<string | null>(null);

  if (error) return <Alert severity="error">{errorMessage(error)}</Alert>;
  if (isPending || !me) return <Skeleton variant="rounded" height={360} />;

  const displayName = editedName ?? me.displayName ?? '';
  const saved = (msg: string) => () => enqueueSnackbar(msg, { variant: 'success' });
  const providers = user?.providerData.map((p) => PROVIDER_NAMES[p.providerId] ?? p.providerId) ?? [];

  return (
    <Stack spacing={3} sx={{ maxWidth: 640 }}>
      <Typography variant="h4">Profile</Typography>
      <Card>
        <CardContent sx={{ p: 3 }}>
          <Stack spacing={3}>
            <Stack direction="row" spacing={2.5} sx={{ alignItems: 'center' }}>
              <Avatar src={me.photoURL ?? undefined} sx={{ width: 80, height: 80, fontSize: 32 }}>
                {me.displayName?.[0]?.toUpperCase()}
              </Avatar>
              <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
                <ImageUploadButton onUploaded={(url) => update.mutate({ photoURL: url }, { onSuccess: saved('Photo updated') })} />
                {me.photoURL && (
                  <Button onClick={() => update.mutate({ photoURL: null }, { onSuccess: saved('Photo removed') })}>Remove</Button>
                )}
              </Stack>
            </Stack>

            <Stack
              component="form"
              direction="row"
              spacing={1}
              sx={{ alignItems: 'flex-start' }}
              onSubmit={(e) => {
                e.preventDefault();
                update.mutate(
                  { displayName: displayName.trim() },
                  {
                    onSuccess: () => {
                      setDisplayName(null);
                      saved('Name updated')();
                    },
                  },
                );
              }}
            >
              <TextField
                label="Display name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                slotProps={{ htmlInput: { maxLength: 60 } }}
              />
              <Button
                type="submit"
                variant="contained"
                loading={update.isPending}
                disabled={!displayName.trim() || displayName.trim() === (me.displayName ?? '')}
              >
                Save
              </Button>
            </Stack>

            <Divider />
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              <TextField label="Email" value={me.email ?? '—'} disabled helperText="From your sign-in provider" />
              <TextField label="Phone" value={me.phone ?? '—'} disabled helperText="From your sign-in provider" />
            </Box>
            <Typography variant="body2" color="text.secondary">
              Signed in with {providers.join(', ') || 'unknown'}
              {me.createdAt && ` · Member since ${new Date(me.createdAt).toLocaleDateString()}`}
            </Typography>
          </Stack>
        </CardContent>
      </Card>
      <AccountData />
      <Button variant="outlined" color="error" onClick={() => void signOut()} sx={{ alignSelf: 'flex-start' }}>
        Sign out
      </Button>
    </Stack>
  );
}
