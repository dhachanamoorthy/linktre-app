import { Box, CircularProgress, Typography } from '@mui/material';
import { useEffect, useState } from 'react';

/**
 * Shown while the API wakes up (a cold start can take several seconds), so the
 * message changes with the time waited instead of one spinner sitting there.
 */
const MESSAGES: { after: number; text: string }[] = [
  { after: 0, text: 'Loading…' },
  { after: 2500, text: 'Hold on…' },
  { after: 5000, text: 'Warming up the server…' },
  { after: 8000, text: 'Heading your way…' },
  { after: 12000, text: 'Almost there…' },
  { after: 18000, text: 'Still working on it. The server was asleep and is waking up.' },
];

export function FullPageSpinner() {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const id = window.setInterval(() => setElapsed(Date.now() - start), 500);
    return () => window.clearInterval(id);
  }, []);

  const message = [...MESSAGES].reverse().find((m) => elapsed >= m.after)!.text;

  return (
    <Box sx={{ minHeight: '60vh', display: 'grid', placeItems: 'center', alignContent: 'center', gap: 2, textAlign: 'center', px: 2 }}>
      <CircularProgress aria-label="Loading" />
      <Typography role="status" aria-live="polite" color="text.secondary">
        {message}
      </Typography>
    </Box>
  );
}
