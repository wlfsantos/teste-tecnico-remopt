'use client';

import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Table,
  TableBody,
  TableCell,
  TableRow,
  Typography,
} from '@mui/material';
import Link from 'next/link';
import { formatCents } from '@/lib/money';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { dismissCheckoutResult } from '@/store/ordersSlice';

/** Confirmação mostrada depois de uma compra com sucesso (dados vindos do backend). */
export function OrderConfirmationDialog() {
  const dispatch = useAppDispatch();
  const order = useAppSelector((s) => s.orders.lastOrder);
  const close = () => dispatch(dismissCheckoutResult());

  return (
    <Dialog open={Boolean(order)} onClose={close} fullWidth maxWidth="xs">
      {order && (
        <>
          <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CheckCircleIcon color="success" /> Compra confirmada!
          </DialogTitle>
          <DialogContent>
            <Typography color="text.secondary" gutterBottom>
              Pedido nº {order.id} · {new Date(order.createdAt).toLocaleString('pt-BR')}
            </Typography>
            <Table size="small">
              <TableBody>
                {order.items.map((item) => (
                  <TableRow key={item.productId}>
                    <TableCell sx={{ pl: 0 }}>
                      {item.quantity}x {item.productName}
                    </TableCell>
                    <TableCell align="right" sx={{ pr: 0 }}>
                      {formatCents(item.subtotalCents)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 2 }}>
              <Typography sx={{ fontWeight: 700 }}>Total pago</Typography>
              <Typography sx={{ fontWeight: 700 }} color="primary">
                {formatCents(order.totalCents)}
              </Typography>
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button component={Link} href="/historico" onClick={close}>
              Ver histórico
            </Button>
            <Button variant="contained" onClick={close}>
              Continuar comprando
            </Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  );
}
