import AccountTreeRoundedIcon from '@mui/icons-material/AccountTreeRounded';
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded';
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import SettingsBrightnessRoundedIcon from '@mui/icons-material/SettingsBrightnessRounded';
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Container,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Toolbar,
  Typography,
  useColorScheme,
} from '@mui/material';
import { useState } from 'react';
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { useDesign } from '../design/context';
import { useMe } from '../lib/queries';

export function AppLayout() {
  const { signOut } = useAuth();
  const { data: me } = useMe();
  const { mode, setMode } = useColorScheme();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { replayKey } = useDesign();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const close = () => setAnchor(null);

  const nextMode = mode === 'light' ? 'dark' : mode === 'dark' ? 'system' : 'light';
  const modeIcon =
    mode === 'light' ? <LightModeRoundedIcon fontSize="small" /> : mode === 'dark' ? <DarkModeRoundedIcon fontSize="small" /> : <SettingsBrightnessRoundedIcon fontSize="small" />;

  return (
    <Box className="app-canvas" sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar
        position="sticky"
        color="inherit"
        elevation={0}
        sx={{ borderBottom: 1, borderColor: 'divider', backdropFilter: 'blur(8px)' }}
      >
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ gap: { xs: 1, sm: 2 } }}>
            <Box
              component={RouterLink}
              to="/trees"
              sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'inherit', textDecoration: 'none' }}
            >
              <AccountTreeRoundedIcon color="primary" />
              <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>
                Linkpost
              </Typography>
            </Box>
            <Button
              component={RouterLink}
              to="/trees"
              color="inherit"
              sx={{ ml: { xs: 0, sm: 2 }, whiteSpace: 'nowrap', flexShrink: 0 }}
            >
              My pages
            </Button>
            <Box sx={{ flexGrow: 1 }} />
            <IconButton onClick={(e) => setAnchor(e.currentTarget)} aria-label="Account menu">
              <Avatar src={me?.photoURL ?? undefined} alt={me?.displayName ?? ''} sx={{ width: 34, height: 34 }}>
                {me?.displayName?.[0]?.toUpperCase()}
              </Avatar>
            </IconButton>
            <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={close}>
              <Box sx={{ px: 2, py: 1 }}>
                <Typography variant="subtitle2">{me?.displayName ?? 'Your account'}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {me?.email ?? me?.phone}
                </Typography>
              </Box>
              <Divider />
              <MenuItem
                onClick={() => {
                  close();
                  void navigate('/profile');
                }}
              >
                <ListItemIcon>
                  <PersonRoundedIcon fontSize="small" />
                </ListItemIcon>
                Profile
              </MenuItem>
              <MenuItem onClick={() => setMode(nextMode)}>
                <ListItemIcon>{modeIcon}</ListItemIcon>
                Theme: {mode ?? 'system'}
              </MenuItem>
              <MenuItem
                onClick={() => {
                  close();
                  void signOut();
                }}
              >
                <ListItemIcon>
                  <LogoutRoundedIcon fontSize="small" />
                </ListItemIcon>
                Sign out
              </MenuItem>
            </Menu>
          </Toolbar>
        </Container>
      </AppBar>
      {/* Keyed by path so the page entrance animation runs on each navigation. */}
      <Container key={`${pathname}#${replayKey}`} className="app-page" maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
        <Outlet />
      </Container>
    </Box>
  );
}
