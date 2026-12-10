'use client';

import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import { Box, Button, Card, CardActions, CardContent, Chip, Typography } from '@mui/material';
import { useState } from 'react';
import type { Product } from '@/lib/api';
import { formatCents } from '@/lib/money';
import { addItem } from '@/store/cartSlice';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { ProductIcon } from './ProductIcon';
import { QuantityPicker } from './QuantityPicker';

export function ProductCard({ product }: { product: Product }) {
  const dispatch = useAppDispatch();
  const inCart = useAppSelector(
    (s) => s.cart.items.find((i) => i.productId === product.id)?.quantity ?? 0,
  );
  const [quantity, setQuantity] = useState(1);

  const soldOut = product.stock <= 0;
  // Quanto ainda dá para adicionar, descontando o que já está no carrinho.
  const remaining = Math.max(0, product.stock - inCart);
  const pickerValue = Math.min(quantity, Math.max(remaining, 1));

  function handleAdd() {
    dispatch(addItem({ product, quantity: pickerValue }));
    setQuantity(1);
  }

  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', opacity: soldOut ? 0.65 : 1 }}>
      <CardContent sx={{ flexGrow: 1 }}>
        <Box
          sx={{
            width: 48,
            height: 48,
            borderRadius: 3,
            bgcolor: soldOut ? 'grey.200' : 'primary.main',
            color: soldOut ? 'grey.600' : 'secondary.main',
            display: 'grid',
            placeItems: 'center',
            mb: 2,
          }}
        >
          <ProductIcon name={product.name} />
        </Box>
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }} gutterBottom>
          {product.name}
        </Typography>
        <Typography variant="h6" color="primary">
          {formatCents(product.priceCents)}
        </Typography>
        <Box sx={{ mt: 1 }}>
          {soldOut ? (
            <Chip label="Esgotado" color="error" size="small" />
          ) : (
            <Typography variant="body2" color="text.secondary">
              {product.stock} {product.stock === 1 ? 'disponível' : 'disponíveis'}
              {inCart > 0 && ` · ${inCart} no carrinho`}
            </Typography>
          )}
        </Box>
      </CardContent>

      <CardActions sx={{ px: 2, pb: 2, gap: 1, justifyContent: 'space-between' }}>
        <QuantityPicker
          value={pickerValue}
          max={remaining}
          onChange={setQuantity}
          disabled={soldOut || remaining === 0}
          label={`quantidade de ${product.name}`}
        />
        <Button
          variant="contained"
          size="small"
          startIcon={<AddShoppingCartIcon />}
          disabled={soldOut || remaining === 0}
          onClick={handleAdd}
        >
          {soldOut ? 'Esgotado' : remaining === 0 ? 'No limite' : 'Adicionar'}
        </Button>
      </CardActions>
    </Card>
  );
}
