import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { api, ApiError, Product } from '@/lib/api';

type ProductsState = {
  items: Product[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
};

const initialState: ProductsState = { items: [], status: 'idle', error: null };

/** Busca os produtos na API (com filtro opcional por nome). */
export const fetchProducts = createAsyncThunk<Product[], string | undefined, { rejectValue: string }>(
  'products/fetch',
  async (search, { rejectWithValue }) => {
    try {
      return await api.listProducts(search);
    } catch (error) {
      return rejectWithValue(error instanceof ApiError ? error.message : 'Erro ao carregar produtos.');
    }
  },
);

const productsSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'Erro ao carregar produtos.';
      });
  },
});

export default productsSlice.reducer;
