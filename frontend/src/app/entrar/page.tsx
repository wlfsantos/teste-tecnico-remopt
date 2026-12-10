'use client';

import { Alert, Box, Button, CircularProgress, Paper, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, Suspense, useEffect, useState } from 'react';
import { clearAuthError, login, register } from '@/store/authSlice';
import { useAppDispatch, useAppSelector } from '@/store/hooks';

function AuthForm() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const next = useSearchParams().get('next') ?? '/';
  const { user, status, error } = useAppSelector((s) => s.auth);

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const loading = status === 'loading';

  // Já logado (ou acabou de entrar): volta para onde estava.
  useEffect(() => {
    if (user) router.replace(next.startsWith('/') ? next : '/');
  }, [user, next, router]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (mode === 'login') dispatch(login({ email, password }));
    else dispatch(register({ name, email, password }));
  }

  return (
    <Paper variant="outlined" sx={{ p: 4, maxWidth: 440, mx: 'auto' }}>
      <Typography variant="h5" color="primary" sx={{ mb: 2 }}>
        {mode === 'login' ? 'Entrar na sua conta' : 'Criar conta'}
      </Typography>

      <Tabs
        value={mode}
        onChange={(_, value) => {
          setMode(value);
          dispatch(clearAuthError());
        }}
        sx={{ mb: 3 }}
      >
        <Tab value="login" label="Entrar" />
        <Tab value="register" label="Criar conta" />
      </Tabs>

      <Box component="form" onSubmit={handleSubmit} noValidate>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          {mode === 'register' && (
            <TextField label="Nome" value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />
          )}
          <TextField
            label="E-mail"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
          <TextField
            label="Senha"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            helperText={mode === 'register' ? 'Pelo menos 6 caracteres.' : undefined}
          />
          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={18} color="inherit" /> : undefined}
          >
            {mode === 'login' ? 'Entrar' : 'Criar conta'}
          </Button>
        </Stack>
      </Box>
    </Paper>
  );
}

export default function LoginPage() {
  // useSearchParams precisa de Suspense no App Router.
  return (
    <Suspense>
      <AuthForm />
    </Suspense>
  );
}
