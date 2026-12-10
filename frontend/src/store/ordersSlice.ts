import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { api, ApiError, Order } from '@/lib/api';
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
  async (_, { getState, rejectWithValue }) => {
    const items = getState().cart.items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
    }));
    try {
      return await api.createOrder(items);
    } catch (error) {
      return rejectWithValue(error instanceof ApiError ? error.message : 'Erro ao finalizar a compra.');
    }
  },
);

export const fetchOrders = createAsyncThunk<Order[], void, { rejectValue: string }>(
  'orders/fetchHistory',
  async (_, { rejectWithValue }) => {
    try {
      return await api.listOrders();
    } catch (error) {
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
