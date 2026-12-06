import { Button, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';

export function NotFoundPage() {
  return (
    <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center', py: 10 }}>
      <Typography variant="h4">Page not found</Typography>
      <Typography color="text.secondary">That page does not exist.</Typography>
      <Button component={RouterLink} to="/trees" variant="contained">
        Go to your pages
      </Button>
    </Stack>
  );
}
