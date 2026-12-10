'use client';

import { CssBaseline, ThemeProvider } from '@mui/material';
import { useEffect, useState } from 'react';
import { Provider } from 'react-redux';
import { makeStore } from '@/store';
import { CartItem, hydrateCart } from '@/store/cartSlice';
import { theme } from '@/theme';

const CART_KEY = 'mercado:cart';

/** Envolve o app com o tema do MUI e o store do Redux. */
export function Providers({ children }: { children: React.ReactNode }) {
  // useState garante um único store durante a vida da página.
  const [store] = useState(makeStore);

  // Carrinho mantido depois de recarregar a página (extra opcional):
  // lê do localStorage ao abrir e salva sempre que o carrinho muda.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(CART_KEY);
      if (saved) store.dispatch(hydrateCart(JSON.parse(saved) as CartItem[]));
    } catch {
      localStorage.removeItem(CART_KEY);
    }

    let lastItems = store.getState().cart.items;
    return store.subscribe(() => {
      const items = store.getState().cart.items;
      if (items !== lastItems) {
        lastItems = items;
        localStorage.setItem(CART_KEY, JSON.stringify(items));
      }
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
