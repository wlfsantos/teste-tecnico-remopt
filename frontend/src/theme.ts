'use client';

import { ptBR } from '@mui/material/locale';
import { createTheme } from '@mui/material/styles';

// Identidade visual: verde escuro, fundo creme e destaque amarelo, fonte DM Sans.
// O segundo argumento (ptBR) traduz os textos internos do MUI, como os da paginação.
export const theme = createTheme(
  {
    palette: {
      primary: { main: '#194639', dark: '#0f2f2a', contrastText: '#ffffff' },
      secondary: { main: '#FFD230', contrastText: '#194639' },
      background: { default: '#F1F2EB', paper: '#ffffff' },
      text: { primary: '#1d2b26' },
    },
    shape: { borderRadius: 8 },
    typography: {
      fontFamily: '"DM Sans", "Helvetica", "Arial", sans-serif',
      h4: { fontWeight: 700 },
      h5: { fontWeight: 700 },
      h6: { fontWeight: 700 },
      button: { fontWeight: 700, letterSpacing: '0.04em' },
    },
    components: {
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: { root: { borderRadius: 8, textTransform: 'uppercase' } },
      },
      MuiCard: {
        defaultProps: { elevation: 0 },
        styleOverrides: { root: { borderRadius: 20, border: '1px solid #e2e4d9' } },
      },
      MuiPaper: {
        styleOverrides: { rounded: { borderRadius: 20 } },
      },
    },
  },
  ptBR,
);
