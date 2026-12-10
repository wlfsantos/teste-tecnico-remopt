/**
 * Erro "esperado" da aplicação: já sabe qual status HTTP e qual mensagem devolver.
 * O middleware de erros transforma isso em resposta JSON.
 */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}
