import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { api, ApiError, ProductPage, ProductQuery, Product } from '@/lib/api';
import type { RootState } from './index';

export const PAGE_SIZE = 6;

type ProductsState = {
  items: Product[];
  query: ProductQuery; // última busca/página pedida
  total: number;
  totalPages: number;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
};

const initialState: ProductsState = {
  items: [],
  query: { search: '', page: 1, pageSize: PAGE_SIZE },
  total: 0,
  totalPages: 1,
  status: 'idle',
  error: null,
};

/**
 * Busca uma página de produtos na API.
 * Sem argumento, repete a última busca (útil para atualizar o estoque depois de uma compra).
 */
export const fetchProducts = createAsyncThunk<
  ProductPage,
  Partial<ProductQuery> | undefined,
  { state: RootState; rejectValue: string }
>('products/fetch', async (query, { getState, rejectWithValue }) => {
  const fullQuery = { ...getState().products.query, ...query };
  try {
    return await api.listProducts(fullQuery);
  } catch (error) {
    return rejectWithValue(error instanceof ApiError ? error.message : 'Erro ao carregar produtos.');
  }
});

const productsSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state, action) => {
        state.status = 'loading';
        state.error = null;
        state.query = { ...state.query, ...action.meta.arg };
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload.items;
        state.total = action.payload.total;
        state.totalPages = action.payload.totalPages;
        state.query.page = action.payload.page;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'Erro ao carregar produtos.';
      });
  },
});

export default productsSlice.reducer;
