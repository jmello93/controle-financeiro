import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest } from '../middlewares/auth';


// Arredonda para 2 casas decimais (evita erros de ponto flutuante como 965.3000000000002).
const round2 = (value: number): number => Math.round(value * 100) / 100;

export const reportsRouter = Router();

// GET /api/reports/monthly?month=2026-12
// Relatório mensal: totais, contas pagas x pendentes e o detalhamento por categoria.
reportsRouter.get('/monthly', async (req: AuthenticatedRequest, res, next) => {
  try {
    const month = typeof req.query.month === 'string' ? req.query.month : undefined;
    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
      res.status(400).json({ error: 'Informe o mês no formato AAAA-MM, ex.: 2026-12.' });
      return;
    }

    const year = Number(month.slice(0, 4));
    const monthNumber = Number(month.slice(5, 7));
    const start = new Date(Date.UTC(year, monthNumber - 1, 1));
    const end = new Date(Date.UTC(year, monthNumber, 1));

    const transactions = await prisma.transaction.findMany({
      where: { userId: req.userId, dueDate: { gte: start, lt: end } },
      include: { category: { select: { id: true, name: true, color: true } } },
      orderBy: { dueDate: 'asc' },
    });

    const sum = (type: 'RECEITA' | 'DESPESA', paid?: boolean) =>
      round2(
        transactions
          .filter((t) => t.type === type && (paid === undefined || t.paid === paid))
          .reduce((acc, t) => acc + t.amount.toNumber(), 0),
      );

    const byCategoryMap = new Map<string, { name: string; color: string; receitas: number; despesas: number }>();
    for (const t of transactions) {
      const entry = byCategoryMap.get(t.category.id) ?? {
        name: t.category.name,
        color: t.category.color,
        receitas: 0,
        despesas: 0,
      };
      if (t.type === 'RECEITA') entry.receitas = round2(entry.receitas + t.amount.toNumber());
      else entry.despesas = round2(entry.despesas + t.amount.toNumber());
      byCategoryMap.set(t.category.id, entry);
    }

    res.json({
      month,
      resumo: {
        receitas: sum('RECEITA'),
        despesas: sum('DESPESA'),
        saldo: round2(sum('RECEITA') - sum('DESPESA')),
        receitasPagas: sum('RECEITA', true),
        despesasPagas: sum('DESPESA', true),
        pendentes: transactions.filter((t) => !t.paid).length,
      },
      porCategoria: [...byCategoryMap.entries()].map(([categoryId, data]) => ({
        categoryId,
        ...data,
      })),
      transacoes: transactions.map((t) => ({
        ...t,
        amount: t.amount.toNumber(),
        dueDate: t.dueDate.toISOString().slice(0, 10),
      })),
    });
  } catch (err) {
    next(err);
  }
});
