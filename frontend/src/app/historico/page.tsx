'use client';

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import Link from 'next/link';
import { useEffect } from 'react';
import { formatCents } from '@/lib/money';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchOrders } from '@/store/ordersSlice';

export default function HistoryPage() {
  const dispatch = useAppDispatch();
  const { history, historyStatus, historyError } = useAppSelector((s) => s.orders);
  const { user, hydrated } = useAppSelector((s) => s.auth);

  // Espera ler a sessão salva antes de buscar (senão pediria sem token).
  useEffect(() => {
    if (hydrated && user) dispatch(fetchOrders());
  }, [dispatch, hydrated, user]);

  if (hydrated && !user) {
    return (
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <Typography variant="h5" color="primary" gutterBottom>
          Entre para ver suas compras
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Cada pessoa vê apenas o próprio histórico.
        </Typography>
        <Button variant="contained" component={Link} href="/entrar?next=/historico">
          Entrar
        </Button>
      </Box>
    );
  }

  return (
    <>
      <Typography variant="h4" color="primary" sx={{ mb: 3 }}>
        Histórico de compras
      </Typography>

      {historyError && <Alert severity="error">{historyError}</Alert>}

      {historyStatus === 'loading' && history.length === 0 && (
        <Box sx={{ display: 'grid', placeItems: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      )}

      {historyStatus === 'succeeded' && history.length === 0 && (
        <Typography color="text.secondary">Nenhuma compra feita ainda.</Typography>
      )}

      <Stack spacing={2}>
        {history.map((order) => (
          <Card key={order.id}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                <Box>
                  <Typography variant="h6">Pedido nº {order.id}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {new Date(order.createdAt).toLocaleString('pt-BR')}
                  </Typography>
                </Box>
                <Typography variant="h6" color="primary">
                  {formatCents(order.totalCents)}
                </Typography>
              </Box>
              <Divider sx={{ my: 2 }} />
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ pl: 0 }}>Produto</TableCell>
                    <TableCell align="right">Qtd.</TableCell>
                    <TableCell align="right">Preço unitário</TableCell>
                    <TableCell align="right" sx={{ pr: 0 }}>
                      Subtotal
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {order.items.map((item) => (
                    <TableRow key={item.productId}>
                      <TableCell sx={{ pl: 0 }}>{item.productName}</TableCell>
                      <TableCell align="right">{item.quantity}</TableCell>
                      <TableCell align="right">{formatCents(item.unitPriceCents)}</TableCell>
                      <TableCell align="right" sx={{ pr: 0 }}>
                        {formatCents(item.subtotalCents)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ))}
      </Stack>
    </>
  );
}
