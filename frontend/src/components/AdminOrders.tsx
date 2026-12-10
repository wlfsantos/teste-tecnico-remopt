'use client';

import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SearchIcon from '@mui/icons-material/Search';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  CircularProgress,
  InputAdornment,
  Pagination,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { AdminOrderPage, api, ApiError } from '@/lib/api';
import { formatCents } from '@/lib/money';

const PAGE_SIZE = 10;

type Props = {
  token: string;
  /** Chamado quando a API responde 401 (sessão expirada). */
  onUnauthorized: () => void;
};

/** Histórico de compras de TODOS os clientes, para o administrador. */
export function AdminOrders({ token, onUnauthorized }: Props) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AdminOrderPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    // Espera a pessoa parar de digitar (300 ms) antes de buscar.
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const result = await api.listAllOrders(token, {
          search,
          page,
          pageSize: PAGE_SIZE,
        });
        if (!cancelled) {
          setData(result);
          setError(null);
        }
      } catch (e) {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 401) onUnauthorized();
        setError(e instanceof ApiError ? e.message : 'Erro ao carregar as compras.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [token, search, page, onUnauthorized]);

  return (
    <>
      <TextField
        fullWidth
        label="Buscar por nome ou e-mail do cliente"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
        sx={{ mb: 2, bgcolor: 'background.paper' }}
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

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading && !data ? (
        <Box sx={{ display: 'grid', placeItems: 'center', py: 8 }}>
          <CircularProgress aria-label="Carregando compras" />
        </Box>
      ) : data && data.items.length === 0 ? (
        <Typography color="text.secondary">
          {search.trim() ? 'Nenhuma compra encontrada para essa busca.' : 'Nenhuma compra feita ainda.'}
        </Typography>
      ) : (
        data && (
          <>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              {data.total === 1 ? '1 compra' : `${data.total} compras`}
            </Typography>
            {data.items.map((order) => (
              <Accordion key={order.id} disableGutters variant="outlined">
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 1,
                      width: '100%',
                      pr: 1,
                    }}
                  >
                    <Box>
                      <Typography sx={{ fontWeight: 700 }}>
                        Pedido nº {order.id} · {order.customer.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {order.customer.email} · {new Date(order.createdAt).toLocaleString('pt-BR')}
                      </Typography>
                    </Box>
                    <Typography color="primary" sx={{ fontWeight: 700 }}>
                      {formatCents(order.totalCents)}
                    </Typography>
                  </Box>
                </AccordionSummary>
                <AccordionDetails>
                  <Table size="small" aria-label={`Itens do pedido ${order.id}`}>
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
                </AccordionDetails>
              </Accordion>
            ))}
            {data.totalPages > 1 && (
              <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
                <Pagination
                  count={data.totalPages}
                  page={data.page}
                  onChange={(_, value) => setPage(value)}
                  color="primary"
                />
              </Box>
            )}
          </>
        )
      )}
    </>
  );
}
