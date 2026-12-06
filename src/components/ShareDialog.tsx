import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import IosShareRoundedIcon from '@mui/icons-material/IosShareRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Tooltip,
} from '@mui/material';
import { useSnackbar } from 'notistack';
import { QRCodeCanvas } from 'qrcode.react';
import { useRef } from 'react';
import { publicUrl } from '../lib/config';
import type { Tree } from '../lib/types';

/** Public URL with copy, native share, QR code and PNG download. */
export function ShareDialog({ tree, onClose }: { tree: Tree | null; onClose: () => void }) {
  const { enqueueSnackbar } = useSnackbar();
  const qrWrapper = useRef<HTMLDivElement>(null);
  if (!tree) return null;

  const url = publicUrl(tree.name);
  const canShare = typeof navigator.share === 'function';

  const copy = async () => {
    await navigator.clipboard.writeText(url);
    enqueueSnackbar('Link copied', { variant: 'success' });
  };

  const share = () => navigator.share({ title: tree.title, url }).catch(() => undefined);

  const download = () => {
    const canvas = qrWrapper.current?.querySelector('canvas');
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `linkpost-${tree.name}-qr.png`;
    a.click();
  };

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Share {tree.title}</DialogTitle>
      <DialogContent>
        <Stack spacing={3} sx={{ alignItems: 'center', pt: 1 }}>
          <Box
            ref={qrWrapper}
            sx={{ p: 2, bgcolor: '#fff', borderRadius: 3, border: 1, borderColor: 'divider', lineHeight: 0 }}
          >
            <QRCodeCanvas value={url} size={220} marginSize={1} level="M" />
          </Box>
          <TextField
            value={url}
            label="Your link"
            slotProps={{
              input: {
                readOnly: true,
                endAdornment: (
                  <InputAdornment position="end">
                    <Tooltip title="Copy">
                      <IconButton onClick={() => void copy()} edge="end" aria-label="Copy link">
                        <ContentCopyRoundedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </InputAdornment>
                ),
              },
            }}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', gap: 1, px: 3, pb: 2 }}>
        <Button startIcon={<DownloadRoundedIcon />} onClick={download}>
          QR code
        </Button>
        <Button startIcon={<OpenInNewRoundedIcon />} href={url} target="_blank" rel="noopener">
          Open
        </Button>
        {canShare && (
          <Button variant="contained" startIcon={<IosShareRoundedIcon />} onClick={() => void share()}>
            Share
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
