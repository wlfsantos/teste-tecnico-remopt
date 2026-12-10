import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// Limpa a tela renderizada e os mocks entre um teste e outro.
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});
