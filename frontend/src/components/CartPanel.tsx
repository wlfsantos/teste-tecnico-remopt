'use client';

import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  IconButton,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import Link from 'next/link';
import { formatCents } from '@/lib/money';
import { cartTotalCents, removeItem, setQuantity } from '@/store/cartSlice';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { checkout } from '@/store/ordersSlice';
import { fetchProducts } from '@/store/productsSlice';
import { QuantityPicker } from './QuantityPicker';

export function CartPanel() {
  const dispatch = useAppDispatch();
  const items = useAppSelector((s) => s.cart.items);
  const { checkoutStatus, checkoutError } = useAppSelector((s) => s.orders);
  const loading = checkoutStatus === 'loading';
  const user = useAppSelector((s) => s.auth.user);

  async function handleCheckout() {
    await dispatch(checkout());
    // Dando certo ou não, busca o estoque atualizado no backend (mesma busca e página).
    dispatch(fetchProducts());
  }

  return (
    <Paper variant="outlined" sx={{ p: 3, position: { md: 'sticky' }, top: { md: 96 } }}>
      <Typography variant="h6" sx={{ mb: 2 }}>
        Seu carrinho
      </Typography>

      {checkoutStatus === 'failed' && checkoutError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          <strong>Compra não realizada.</strong> {checkoutError}
        </Alert>
      )}

      {items.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
          <ShoppingCartOutlinedIcon sx={{ fontSize: 48, mb: 1 }} />
          <Typography>O carrinho está vazio.</Typography>
        </Box>
      ) : (
        <Stack divider={<Divider flexItem />} spacing={2}>
          {items.map((item) => (
            <Box key={item.productId}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
                <Box>
                  <Typography sx={{ fontWeight: 700 }}>{item.name}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {formatCents(item.priceCents)} cada · máx. {item.stock}
                  </Typography>
                </Box>
                <IconButton
                  size="small"
                  aria-label={`Remover ${item.name}`}
                  onClick={() => dispatch(removeItem(item.productId))}
                >
                  <DeleteOutlinedIcon fontSize="small" />
                </IconButton>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1 }}>
                <QuantityPicker
                  value={item.quantity}
                  max={item.stock}
                  onChange={(quantity) => dispatch(setQuantity({ productId: item.productId, quantity }))}
                  disabled={loading}
                  label={`quantidade de ${item.name}`}
                />
                <Typography sx={{ fontWeight: 700 }}>{formatCents(item.priceCents * item.quantity)}</Typography>
              </Box>
            </Box>
          ))}
        </Stack>
      )}

      <Divider sx={{ my: 2 }} />
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 2 }}>
        <Typography variant="subtitle1">Total</Typography>
        <Typography variant="h5" color="primary">
          {formatCents(cartTotalCents(items))}
        </Typography>
      </Box>

      {user ? (
        <Button
          fullWidth
          size="large"
          variant="contained"
          color="secondary"
          disabled={items.length === 0 || loading}
          onClick={handleCheckout}
          startIcon={loading ? <CircularProgress size={18} color="inherit" /> : undefined}
        >
          {loading ? 'Finalizando...' : 'Finalizar compra'}
        </Button>
      ) : (
        // Comprar exige login; o carrinho continua salvo enquanto a pessoa entra.
        <Button fullWidth size="large" variant="contained" color="secondary" component={Link} href="/entrar?next=/">
          Entrar para finalizar
        </Button>
      )}
    </Paper>
  );
}
