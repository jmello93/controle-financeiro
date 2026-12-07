import { z } from 'zod';

// Validação dos corpos de requisição com zod. O middleware de erro
// transforma um ZodError em resposta HTTP 400 com os campos inválidos.

export const registerSchema = z.object({
  name: z.string().min(2, 'Informe um nome com pelo menos 2 caracteres.'),
  email: z.string().email('Informe um e-mail válido.'),
  password: z.string().min(6, 'A senha precisa ter pelo menos 6 caracteres.'),
});

export const loginSchema = z.object({
  email: z.string().email('Informe um e-mail válido.'),
  password: z.string().min(1, 'Informe a senha.'),
});

export const categorySchema = z.object({
  name: z.string().min(2, 'Informe um nome com pelo menos 2 caracteres.'),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Informe uma cor hexadecimal, ex.: #6366f1.')
    .optional(),
});

export const transactionSchema = z.object({
  description: z.string().min(2, 'Informe uma descrição com pelo menos 2 caracteres.'),
  // Aceita número ou string ("1500.50") e converte para número.
  amount: z.coerce.number().positive('O valor precisa ser maior que zero.'),
  type: z.enum(['RECEITA', 'DESPESA'], { message: 'O tipo precisa ser RECEITA ou DESPESA.' }),
  categoryId: z.string().uuid('Informe uma categoria válida.'),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'A data precisa estar no formato AAAA-MM-DD.'),
  paid: z.boolean().optional().default(false),
});

// Atualização parcial: todos os campos são opcionais.
export const updateTransactionSchema = transactionSchema.partial();

// Filtros da listagem de transações (query string).
export const transactionFiltersSchema = z.object({
  type: z.enum(['RECEITA', 'DESPESA']).optional(),
  categoryId: z.string().uuid().optional(),
  status: z.enum(['pago', 'pendente']).optional(),
  month: z.string().regex(/^\d{4}-\d{2}$/, 'O mês precisa estar no formato AAAA-MM.').optional(),
  search: z.string().optional(),
});
