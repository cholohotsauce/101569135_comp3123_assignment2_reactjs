import { AppBar, Box, Button, Container, Toolbar, Typography, Chip } from '@mui/material';
import BadgeIcon from '@mui/icons-material/Badge';
import LogoutIcon from '@mui/icons-material/Logout';
import { Link as RouterLink, NavLink } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import { useAuth } from '../context/AuthContext';

const navButtonSx = { color: 'inherit', '&.active': { bgcolor: 'rgba(255,255,255,0.16)' } };

// The menu changes depending on whether the user is logged in.
export default function NavBar() {
  const { isAuthenticated, user, logout } = useAuth();
  const { enqueueSnackbar } = useSnackbar();

  const handleLogout = () => {
    logout();
    enqueueSnackbar('You have been logged out.', { variant: 'info' });
  };

  return (
    <AppBar position="sticky" color="primary">
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ gap: { xs: 0.5, sm: 1 }, flexWrap: 'wrap', py: { xs: 1, sm: 0 } }}>
          <BadgeIcon aria-hidden />
          <Typography
            component={RouterLink}
            to={isAuthenticated ? '/employees' : '/login'}
            variant="h6"
            sx={{ color: 'inherit', textDecoration: 'none', fontWeight: 700, mr: 2, fontSize: { xs: '1.05rem', sm: '1.25rem' } }}
          >
            Employee Manager
          </Typography>
          <Box sx={{ flexGrow: 1 }} />
          {isAuthenticated ? (
            <>
              <Button component={NavLink} to="/employees" end sx={navButtonSx}>
                Employees
              </Button>
              <Button component={NavLink} to="/employees/add" sx={{ ...navButtonSx, display: { xs: 'none', sm: 'inline-flex' } }}>
                Add employee
              </Button>
              {user?.username && (
                <Chip
                  label={user.username}
                  size="small"
                  sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: 'inherit', display: { xs: 'none', sm: 'inline-flex' } }}
                />
              )}
              <Button color="inherit" variant="outlined" startIcon={<LogoutIcon />} onClick={handleLogout}>
                Logout
              </Button>
            </>
          ) : (
            <>
              <Button component={NavLink} to="/login" sx={navButtonSx}>
                Login
              </Button>
              <Button component={NavLink} to="/signup" sx={navButtonSx}>
                Sign up
              </Button>
            </>
          )}
        </Toolbar>
      </Container>
    </AppBar>
  );
}
