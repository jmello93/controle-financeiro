import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

// Middleware final: padroniza os erros devolvidos pela API.
export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction): void {
  // Erros de validação do zod: devolve os campos com problema (HTTP 400).
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Dados inválidos.',
      details: err.errors.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return;
  }

  console.error(err);
  res.status(500).json({ error: 'Erro interno do servidor.' });
}
