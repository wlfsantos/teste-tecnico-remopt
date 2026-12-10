import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { api, ApiError, AuthResult, User } from '@/lib/api';

type AuthState = {
  user: User | null;
  token: string | null;
  hydrated: boolean; // já leu a sessão salva no localStorage?
  status: 'idle' | 'loading' | 'failed';
  error: string | null;
};

const initialState: AuthState = { user: null, token: null, hydrated: false, status: 'idle', error: null };

const message = (error: unknown, fallback: string) => (error instanceof ApiError ? error.message : fallback);

export const login = createAsyncThunk<AuthResult, { email: string; password: string }, { rejectValue: string }>(
  'auth/login',
  async (input, { rejectWithValue }) => {
    try {
      return await api.login(input);
    } catch (error) {
      return rejectWithValue(message(error, 'Erro ao entrar.'));
    }
  },
);

export const register = createAsyncThunk<
  AuthResult,
  { name: string; email: string; password: string },
  { rejectValue: string }
>('auth/register', async (input, { rejectWithValue }) => {
  try {
    return await api.register(input);
  } catch (error) {
    return rejectWithValue(message(error, 'Erro ao criar a conta.'));
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    /** Restaura a sessão salva (ou marca que não havia nenhuma). */
    hydrateAuth(state, action: PayloadAction<AuthResult | null>) {
      state.user = action.payload?.user ?? null;
      state.token = action.payload?.token ?? null;
      state.hydrated = true;
    },
    logout(state) {
      state.user = null;
      state.token = null;
      state.error = null;
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    const pending = (state: AuthState) => {
      state.status = 'loading';
      state.error = null;
    };
    const fulfilled = (state: AuthState, action: PayloadAction<AuthResult>) => {
      state.status = 'idle';
      state.user = action.payload.user;
      state.token = action.payload.token;
    };
    const rejected = (state: AuthState, action: { payload?: string }) => {
      state.status = 'failed';
      state.error = action.payload ?? 'Erro inesperado.';
    };
    builder
      .addCase(login.pending, pending)
      .addCase(login.fulfilled, fulfilled)
      .addCase(login.rejected, rejected)
      .addCase(register.pending, pending)
      .addCase(register.fulfilled, fulfilled)
      .addCase(register.rejected, rejected);
  },
});

export const { hydrateAuth, logout, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
