import { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../errors/AppError';

/** Rota que não existe: 404 em JSON. */
export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({ error: `Rota não encontrada: ${req.method} ${req.path}` });
};

/**
 * Último middleware: recebe qualquer erro lançado nas rotas e responde
 * sempre no mesmo formato: { error: "mensagem", details?: ... }.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message, details: err.details });
    return;
  }

  // Corpo da requisição não passou na validação do Zod.
  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    res.status(400).json({ error: details[0]?.message ?? 'Dados inválidos.', details });
    return;
  }

  // JSON malformado no corpo (erro gerado pelo express.json()).
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'O corpo da requisição não é um JSON válido.' });
    return;
  }

  console.error(err);
  res.status(500).json({ error: 'Erro interno no servidor.' });
};
