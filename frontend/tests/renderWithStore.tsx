import { ThemeProvider } from '@mui/material';
import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { makeStore, RootState } from '@/store';
import { theme } from '@/theme';

/** Renderiza um componente com Redux (opcionalmente com estado inicial) e o tema do MUI. */
export function renderWithStore(ui: React.ReactElement, preloadedState?: Partial<RootState>) {
  const store = makeStore(preloadedState);
  const result = render(
    <Provider store={store}>
      <ThemeProvider theme={theme}>{ui}</ThemeProvider>
    </Provider>,
  );
  return { store, ...result };
}
