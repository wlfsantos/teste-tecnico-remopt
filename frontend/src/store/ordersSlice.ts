import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { api, ApiError, Order } from '@/lib/api';
import { logout } from './authSlice';
import { clearCart, ensureCheckoutKey } from './cartSlice';
import type { RootState } from './index';

type OrdersState = {
  history: Order[];
  historyStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  historyError: string | null;
  checkoutStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  checkoutError: string | null;
  lastOrder: Order | null; // compra recém-finalizada, para a confirmação
};

const initialState: OrdersState = {
  history: [],
  historyStatus: 'idle',
  historyError: null,
  checkoutStatus: 'idle',
  checkoutError: null,
  lastOrder: null,
};

/**
 * Finaliza a compra: manda só { productId, quantity } de cada item do carrinho.
 * Preço e total são calculados pelo backend e voltam na resposta.
 */
export const checkout = createAsyncThunk<Order, void, { state: RootState; rejectValue: string }>(
  'orders/checkout',
  async (_, { getState, dispatch, rejectWithValue }) => {
    const token = getState().auth.token;
    if (!token) return rejectWithValue('Entre na sua conta para finalizar a compra.');

    // Chave de idempotência: a mesma enquanto o carrinho não mudar.
    // Se este pedido for reenviado (duplo clique, nova tentativa), o backend devolve a mesma compra.
    dispatch(ensureCheckoutKey());
    const { items: cartItems, checkoutKey } = getState().cart;
    const items = cartItems.map((item) => ({ productId: item.productId, quantity: item.quantity }));

    try {
      const order = await api.createOrder(token, items, checkoutKey!);
      dispatch(clearCart()); // compra feita: esvazia o carrinho
      return order;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) dispatch(logout());
      return rejectWithValue(error instanceof ApiError ? error.message : 'Erro ao finalizar a compra.');
    }
  },
);

export const fetchOrders = createAsyncThunk<Order[], void, { state: RootState; rejectValue: string }>(
  'orders/fetchHistory',
  async (_, { getState, dispatch, rejectWithValue }) => {
    const token = getState().auth.token;
    if (!token) return rejectWithValue('Entre na sua conta para ver suas compras.');
    try {
      return await api.listOrders(token);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) dispatch(logout());
      return rejectWithValue(error instanceof ApiError ? error.message : 'Erro ao carregar o histórico.');
    }
  },
);

const ordersSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    dismissCheckoutResult(state) {
      state.checkoutStatus = 'idle';
      state.checkoutError = null;
      state.lastOrder = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Ao sair da conta, esquece o histórico de quem estava logado.
      .addCase(logout, () => initialState)
      .addCase(checkout.pending, (state) => {
        state.checkoutStatus = 'loading';
        state.checkoutError = null;
      })
      .addCase(checkout.fulfilled, (state, action) => {
        state.checkoutStatus = 'succeeded';
        state.lastOrder = action.payload;
        state.history.unshift(action.payload);
      })
      .addCase(checkout.rejected, (state, action) => {
        state.checkoutStatus = 'failed';
        state.checkoutError = action.payload ?? 'Erro ao finalizar a compra.';
      })
      .addCase(fetchOrders.pending, (state) => {
        state.historyStatus = 'loading';
        state.historyError = null;
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.historyStatus = 'succeeded';
        state.history = action.payload;
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.historyStatus = 'failed';
        state.historyError = action.payload ?? 'Erro ao carregar o histórico.';
      });
  },
});

export const { dismissCheckoutResult } = ordersSlice.actions;
export default ordersSlice.reducer;
