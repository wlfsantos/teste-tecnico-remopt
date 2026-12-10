'use client';

import { CssBaseline, ThemeProvider } from '@mui/material';
import { useEffect, useState } from 'react';
import { Provider } from 'react-redux';
import type { AuthResult } from '@/lib/api';
import { makeStore } from '@/store';
import { hydrateAuth } from '@/store/authSlice';
import { CartItem, hydrateCart } from '@/store/cartSlice';
import { theme } from '@/theme';

const CART_KEY = 'mercado:cart';
const AUTH_KEY = 'mercado:auth';

function readJson<T>(key: string): T | null {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : null;
  } catch {
    localStorage.removeItem(key);
    return null;
  }
}

/** Envolve o app com o tema do MUI e o store do Redux. */
export function Providers({ children }: { children: React.ReactNode }) {
  // useState garante um único store durante a vida da página.
  const [store] = useState(makeStore);

  // Carrinho e sessão mantidos depois de recarregar a página:
  // lê do localStorage ao abrir e salva sempre que mudam.
  useEffect(() => {
    const savedCart = readJson<CartItem[]>(CART_KEY);
    if (savedCart) store.dispatch(hydrateCart(savedCart));
    store.dispatch(hydrateAuth(readJson<AuthResult>(AUTH_KEY)));

    let { cart, auth } = store.getState();
    return store.subscribe(() => {
      const state = store.getState();
      if (state.cart.items !== cart.items) {
        localStorage.setItem(CART_KEY, JSON.stringify(state.cart.items));
      }
      if (state.auth.token !== auth.token) {
        if (state.auth.token && state.auth.user) {
          localStorage.setItem(AUTH_KEY, JSON.stringify({ token: state.auth.token, user: state.auth.user }));
        } else {
          localStorage.removeItem(AUTH_KEY);
        }
      }
      ({ cart, auth } = state);
    });
  }, [store]);

  return (
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </Provider>
  );
}
