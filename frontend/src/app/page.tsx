'use client';

import SearchIcon from '@mui/icons-material/Search';
import { Alert, Box, CircularProgress, Grid, InputAdornment, TextField, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { CartPanel } from '@/components/CartPanel';
import { OrderConfirmationDialog } from '@/components/OrderConfirmationDialog';
import { ProductCard } from '@/components/ProductCard';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchProducts } from '@/store/productsSlice';

export default function StorePage() {
  const dispatch = useAppDispatch();
  const { items: products, status, error } = useAppSelector((s) => s.products);
  const [search, setSearch] = useState('');

  // Busca os produtos ao abrir a página e quando a busca muda
  // (espera 300 ms depois da última tecla para não chamar a API a cada letra).
  useEffect(() => {
    const timer = setTimeout(() => dispatch(fetchProducts(search)), 300);
    return () => clearTimeout(timer);
  }, [dispatch, search]);

  return (
    <>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" color="primary" gutterBottom>
          Tecnologia e conectividade
        </Typography>
        <Typography color="text.secondary">
          Roteadores, chips, cabos e acessórios para ficar sempre conectado.
        </Typography>
      </Box>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <TextField
            fullWidth
            placeholder="Buscar produto pelo nome"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ mb: 3, bgcolor: 'background.paper' }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              },
            }}
          />

          {error && <Alert severity="error">{error}</Alert>}

          {status === 'loading' && products.length === 0 ? (
            <Box sx={{ display: 'grid', placeItems: 'center', py: 8 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Grid container spacing={2}>
              {products.map((product) => (
                <Grid key={product.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                  <ProductCard product={product} />
                </Grid>
              ))}
              {status === 'succeeded' && products.length === 0 && (
                <Grid size={12}>
                  <Typography color="text.secondary">Nenhum produto encontrado.</Typography>
                </Grid>
              )}
            </Grid>
          )}
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <CartPanel search={search} />
        </Grid>
      </Grid>

      <OrderConfirmationDialog />
    </>
  );
}
