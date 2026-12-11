import GitHubIcon from '@mui/icons-material/GitHub';
import GoogleIcon from '@mui/icons-material/Google';
import PhoneIphoneRoundedIcon from '@mui/icons-material/PhoneIphoneRounded';
import { Alert, Box, Button, Card, CardContent, Divider, Stack, TextField, Typography } from '@mui/material';
import { FirebaseError } from 'firebase/app';
import {
  type ConfirmationResult,
  GithubAuthProvider,
  GoogleAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
} from 'firebase/auth';
import { useRef, useState } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { FullPageSpinner } from '../components/FullPageSpinner';
import { LogoMark } from '../components/LogoMark';
import { auth } from '../lib/firebase';
import { E164_PATTERN } from '../lib/validation';

const FRIENDLY_ERRORS: Record<string, string> = {
  'auth/popup-closed-by-user': 'The sign-in window was closed before finishing.',
  'auth/account-exists-with-different-credential':
    'An account with this email already exists. Sign in with the provider you used before.',
  'auth/invalid-phone-number': 'That phone number is not valid. Include the country code, e.g. +91…',
  'auth/invalid-verification-code': 'That code is not correct.',
  'auth/code-expired': 'The code has expired. Request a new one.',
  'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
};

const describe = (err: unknown) =>
  err instanceof FirebaseError ? (FRIENDLY_ERRORS[err.code] ?? err.message) : 'Sign-in failed';

export function LoginPage() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState('+91');
  const [code, setCode] = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const recaptcha = useRef<RecaptchaVerifier | null>(null);

  if (loading) return <FullPageSpinner />;
  if (user) {
    const from = (location.state as { from?: string } | null)?.from ?? '/trees';
    return <Navigate to={from} replace />;
  }

  const run = async (action: () => Promise<unknown>) => {
    setError(null);
    setBusy(true);
    try {
      await action();
    } catch (err) {
      setError(describe(err));
    } finally {
      setBusy(false);
    }
  };

  const normalisedPhone = phone.replace(/[\s()-]/g, '');

  const sendCode = () =>
    run(async () => {
      recaptcha.current?.clear();
      recaptcha.current = new RecaptchaVerifier(auth, 'recaptcha-container', { size: 'invisible' });
      setConfirmation(await signInWithPhoneNumber(auth, normalisedPhone, recaptcha.current));
    });

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        p: 2,
        background: (t) =>
          `radial-gradient(circle at 20% 10%, ${t.palette.primary.main}22, transparent 50%), radial-gradient(circle at 80% 90%, ${t.palette.secondary.main}22, transparent 50%)`,
      }}
    >
      <Card sx={{ width: '100%', maxWidth: 400 }}>
        <CardContent sx={{ p: 4 }}>
          <Stack spacing={3}>
            <Stack spacing={1} sx={{ alignItems: 'center', textAlign: 'center' }}>
              {/* The app icon: the mark on a dark rounded tile (docs/brand/linkpost-app-icon.svg). */}
              <Box
                sx={{
                  display: 'grid',
                  placeItems: 'center',
                  width: 56,
                  height: 56,
                  borderRadius: '22%',
                  bgcolor: 'text.primary',
                  color: 'background.paper',
                }}
              >
                <LogoMark sx={{ fontSize: 36 }} />
              </Box>
              <Typography variant="h5">Welcome to Linkpost</Typography>
              <Typography color="text.secondary">One page for all your links.</Typography>
            </Stack>

            {error && <Alert severity="error">{error}</Alert>}

            <Stack spacing={1.5}>
              <Button
                variant="outlined"
                size="large"
                startIcon={<GoogleIcon />}
                disabled={busy}
                onClick={() => run(() => signInWithPopup(auth, new GoogleAuthProvider()))}
              >
                Continue with Google
              </Button>
              <Button
                variant="outlined"
                size="large"
                startIcon={<GitHubIcon />}
                disabled={busy}
                onClick={() => run(() => signInWithPopup(auth, new GithubAuthProvider()))}
              >
                Continue with GitHub
              </Button>
            </Stack>

            <Divider>or use your phone</Divider>

            {!confirmation ? (
              <Stack
                component="form"
                spacing={1.5}
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendCode();
                }}
              >
                <TextField
                  label="Phone number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  helperText="Include the country code"
                  autoComplete="tel"
                  slotProps={{ input: { startAdornment: <PhoneIphoneRoundedIcon sx={{ mr: 1 }} color="action" /> } }}
                />
                <Button type="submit" variant="contained" disabled={busy || !E164_PATTERN.test(normalisedPhone)}>
                  Send code
                </Button>
              </Stack>
            ) : (
              <Stack
                component="form"
                spacing={1.5}
                onSubmit={(e) => {
                  e.preventDefault();
                  void run(() => confirmation.confirm(code.trim()));
                }}
              >
                <Typography variant="body2" color="text.secondary">
                  We sent a 6-digit code to {normalisedPhone}.
                </Typography>
                <TextField
                  label="Code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  autoComplete="one-time-code"
                  autoFocus
                  slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 6 } }}
                />
                <Button type="submit" variant="contained" disabled={busy || code.trim().length !== 6}>
                  Verify and sign in
                </Button>
                <Button
                  onClick={() => {
                    setConfirmation(null);
                    setCode('');
                  }}
                >
                  Use a different number
                </Button>
              </Stack>
            )}
            <div id="recaptcha-container" />
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
