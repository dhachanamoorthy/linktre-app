import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  InputAdornment,
  Stack,
  TextField,
} from '@mui/material';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { errorMessage } from '../lib/api';
import { config } from '../lib/config';
import { useCreateTree } from '../lib/queries';
import { useNameCheck } from './useNameCheck';

export function NewTreeDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const status = useNameCheck(name);
  const create = useCreateTree();
  const navigate = useNavigate();

  const close = () => {
    setName('');
    setTitle('');
    create.reset();
    onClose();
  };

  const submit = () =>
    create.mutate(
      { name: name.trim().toLowerCase(), title: title.trim() || undefined },
      { onSuccess: (tree) => void navigate(`/trees/${tree.id}`) },
    );

  const host = config.publicSiteUrl.replace(/^https?:\/\//, '');

  return (
    <Dialog open={open} onClose={close} maxWidth="xs" fullWidth>
      <Stack
        component="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (status.state === 'ok') submit();
        }}
      >
        <DialogTitle>New tree</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {create.error && <Alert severity="error">{errorMessage(create.error)}</Alert>}
            <TextField
              label="Page name"
              value={name}
              onChange={(e) => setName(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
              autoFocus
              error={status.state === 'error'}
              helperText={status.state === 'error' ? status.message : status.state === 'ok' ? 'Available' : 'This is your public link'}
              slotProps={{
                input: {
                  startAdornment: <InputAdornment position="start">{host}/</InputAdornment>,
                  endAdornment: status.state === 'checking' ? <CircularProgress size={16} /> : undefined,
                },
              }}
            />
            <TextField
              label="Title (optional)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              helperText="Shown at the top of your page"
              slotProps={{ htmlInput: { maxLength: 60 } }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={close}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={status.state !== 'ok' || create.isPending}>
            Create
          </Button>
        </DialogActions>
      </Stack>
    </Dialog>
  );
}
