'use client';

import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Snackbar,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Typography,
} from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { AdminOrders } from '@/components/AdminOrders';
import { ProductFormDialog } from '@/components/ProductFormDialog';
import { api, ApiError, Product, ProductInput } from '@/lib/api';
import { formatCents } from '@/lib/money';
import { logout } from '@/store/authSlice';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchProducts } from '@/store/productsSlice';

/** Tela de administração (só para admin): produtos e compras de todos os clientes. */
export default function AdminPage() {
  const dispatch = useAppDispatch();
  const { user, token, hydrated } = useAppSelector((s) => s.auth);
  const isAdmin = user?.role === 'admin';

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [tab, setTab] = useState<'produtos' | 'compras'>('produtos');
  const handleUnauthorized = useCallback(() => dispatch(logout()), [dispatch]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const page = await api.listProducts({ search: '', page: 1, pageSize: 100 });
      setProducts(page.items);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Erro ao carregar produtos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  async function handleSave(input: ProductInput) {
    try {
      const product =
        editing === 'new'
          ? await api.createProduct(token!, input)
          : await api.updateProduct(token!, (editing as Product).id, input);
      setSaved(`Produto "${product.name}" salvo.`);
      setEditing(null);
      await load();
      dispatch(fetchProducts()); // atualiza também a vitrine da loja
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) dispatch(logout());
      throw e; // o formulário mostra a mensagem
    }
  }

  if (!hydrated) return null;
  if (!isAdmin) {
    return <Alert severity="warning">Esta área é só para administradores. Entre com uma conta de admin.</Alert>;
  }

  return (
    <>
      <Typography variant="h4" color="primary" sx={{ mb: 1 }}>
        Administração
      </Typography>
      <Tabs value={tab} onChange={(_, value) => setTab(value)} sx={{ mb: 3 }}>
        <Tab value="produtos" label="Produtos" />
        <Tab value="compras" label="Compras dos clientes" />
      </Tabs>

      {tab === 'compras' ? (
        <AdminOrders token={token!} onUnauthorized={handleUnauthorized} />
      ) : (
        <>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 3 }}>
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEditing('new')}>
              Novo produto
            </Button>
          </Box>

          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

          {loading && products.length === 0 ? (
            <Box sx={{ display: 'grid', placeItems: 'center', py: 8 }}>
              <CircularProgress />
            </Box>
          ) : (
            <TableContainer component={Paper} variant="outlined">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Nº</TableCell>
                    <TableCell>Nome</TableCell>
                    <TableCell align="right">Preço</TableCell>
                    <TableCell align="right">Estoque</TableCell>
                    <TableCell align="right">Ações</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {products.map((product) => (
                    <TableRow key={product.id} hover>
                      <TableCell>{product.id}</TableCell>
                      <TableCell>{product.name}</TableCell>
                      <TableCell align="right">{formatCents(product.priceCents)}</TableCell>
                      <TableCell align="right">
                        {product.stock > 0 ? product.stock : <Chip label="Esgotado" color="error" size="small" />}
                      </TableCell>
                      <TableCell align="right">
                        <IconButton aria-label={`Editar ${product.name}`} onClick={() => setEditing(product)}>
                          <EditIcon />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </>
      )}

      {editing && (
        <ProductFormDialog
          key={editing === 'new' ? 'new' : editing.id}
          product={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSave={handleSave}
        />
      )}

      <Snackbar
        open={Boolean(saved)}
        autoHideDuration={3000}
        onClose={() => setSaved(null)}
        message={saved}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </>
  );
}
