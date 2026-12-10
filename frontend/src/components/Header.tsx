'use client';

import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import WifiIcon from '@mui/icons-material/Wifi';
import { AppBar, Badge, Box, Button, Container, Toolbar, Typography } from '@mui/material';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAppSelector } from '@/store/hooks';

export function Header() {
  const pathname = usePathname();
  const cartCount = useAppSelector((s) => s.cart.items.reduce((sum, i) => sum + i.quantity, 0));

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
            <Typography variant="h6" component="span">
              Conecta Mercado
            </Typography>
          </Box>

          <Button
            component={Link}
            href="/"
            color="inherit"
            startIcon={
              <Badge badgeContent={cartCount} color="secondary">
                <ShoppingCartIcon />
              </Badge>
            }
            sx={{ opacity: pathname === '/' ? 1 : 0.75 }}
          >
            Loja
          </Button>
          <Button
            component={Link}
            href="/historico"
            color="inherit"
            startIcon={<ReceiptLongIcon />}
            sx={{ opacity: pathname === '/historico' ? 1 : 0.75 }}
          >
            Histórico
          </Button>
        </Toolbar>
      </Container>
    </AppBar>
  );
}
