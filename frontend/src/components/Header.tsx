'use client';

import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import LoginIcon from '@mui/icons-material/Login';
import LogoutIcon from '@mui/icons-material/Logout';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import WifiIcon from '@mui/icons-material/Wifi';
import { AppBar, Badge, Box, Button, Container, IconButton, Toolbar, Tooltip, Typography } from '@mui/material';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logout } from '@/store/authSlice';
import { useAppDispatch, useAppSelector } from '@/store/hooks';

export function Header() {
  const dispatch = useAppDispatch();
  const pathname = usePathname();
  const user = useAppSelector((s) => s.auth.user);
  const cartCount = useAppSelector((s) => s.cart.items.reduce((sum, i) => sum + i.quantity, 0));

  const navButton = (href: string) => ({
    component: Link,
    href,
    color: 'inherit' as const,
    sx: { opacity: pathname === href ? 1 : 0.75 },
  });

  return (
    <AppBar position="sticky" color="primary" elevation={0}>
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ gap: 1 }}>
          <Box
            component={Link}
            href="/"
            sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'inherit', textDecoration: 'none', flexGrow: 1 }}
          >
            <WifiIcon sx={{ color: 'secondary.main' }} />
            <Typography variant="h6" component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
              Conecta Mercado
            </Typography>
          </Box>

          <Button
            {...navButton('/')}
            startIcon={
              <Badge badgeContent={cartCount} color="secondary">
                <ShoppingCartIcon />
              </Badge>
            }
          >
            Loja
          </Button>
          <Button {...navButton('/historico')} startIcon={<ReceiptLongIcon />}>
            Histórico
          </Button>
          {user?.role === 'admin' && (
            <Button {...navButton('/admin')} startIcon={<AdminPanelSettingsIcon />}>
              Admin
            </Button>
          )}

          {user ? (
            <>
              <Typography variant="body2" sx={{ ml: 1, display: { xs: 'none', md: 'block' } }}>
                Olá, {user.name.split(' ')[0]}
              </Typography>
              <Tooltip title="Sair">
                <IconButton color="inherit" aria-label="Sair" onClick={() => dispatch(logout())}>
                  <LogoutIcon />
                </IconButton>
              </Tooltip>
            </>
          ) : (
            <Button {...navButton('/entrar')} startIcon={<LoginIcon />}>
              Entrar
            </Button>
          )}
        </Toolbar>
      </Container>
    </AppBar>
  );
}
