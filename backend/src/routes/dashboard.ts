import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest } from '../middlewares/auth';


// Arredonda para 2 casas decimais (evita erros de ponto flutuante como 965.3000000000002).
const round2 = (value: number): number => Math.round(value * 100) / 100;

export const dashboardRouter = Router();

// GET /api/dashboard?month=2026-12
// Resumo do mês: receitas, despesas, saldo e contas a vencer nos próximos dias.
dashboardRouter.get('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const month = typeof req.query.month === 'string' ? req.query.month : undefined;
    const now = new Date();
    const year = month ? Number(month.slice(0, 4)) : now.getUTCFullYear();
    const monthNumber = month ? Number(month.slice(5, 7)) : now.getUTCMonth() + 1;

    const start = new Date(Date.UTC(year, monthNumber - 1, 1));
    const end = new Date(Date.UTC(year, monthNumber, 1));

    // Soma receitas e despesas do mês (só as pagas contam no "realizado").
    const totals = await prisma.transaction.groupBy({
      by: ['type'],
      where: { userId: req.userId, dueDate: { gte: start, lt: end } },
      _sum: { amount: true },
    });

    const paidTotals = await prisma.transaction.groupBy({
      by: ['type'],
      where: { userId: req.userId, dueDate: { gte: start, lt: end }, paid: true },
      _sum: { amount: true },
    });

    const byType = (rows: typeof totals, type: 'RECEITA' | 'DESPESA') =>
      Number(rows.find((row) => row.type === type)?._sum.amount ?? 0);

    const receitas = round2(byType(totals, 'RECEITA'));
    const despesas = round2(byType(totals, 'DESPESA'));
    const receitasPagas = round2(byType(paidTotals, 'RECEITA'));
    const despesasPagas = round2(byType(paidTotals, 'DESPESA'));

    // Despesas por categoria no mês (para o gráfico de pizza).
    const byCategory = await prisma.transaction.groupBy({
      by: ['categoryId'],
      where: { userId: req.userId, type: 'DESPESA', dueDate: { gte: start, lt: end } },
      _sum: { amount: true },
    });
    const categories = await prisma.category.findMany({ where: { userId: req.userId } });
    const expensesByCategory = byCategory
      .map((row) => {
        const category = categories.find((c) => c.id === row.categoryId);
        return {
          categoryId: row.categoryId,
          name: category?.name ?? 'Sem categoria',
          color: category?.color ?? '#64748b',
          total: round2(Number(row._sum.amount ?? 0)),
        };
      })
      .sort((a, b) => b.total - a.total);

    // Evolução dos últimos 6 meses (para o gráfico de barras).
    const monthly: { month: string; receitas: number; despesas: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const ref = new Date(Date.UTC(year, monthNumber - 1 - i, 1));
      const mStart = new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), 1));
      const mEnd = new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth() + 1, 1));
      const rows = await prisma.transaction.groupBy({
        by: ['type'],
        where: { userId: req.userId, dueDate: { gte: mStart, lt: mEnd } },
        _sum: { amount: true },
      });
      monthly.push({
        month: `${ref.getUTCFullYear()}-${String(ref.getUTCMonth() + 1).padStart(2, '0')}`,
        receitas: round2(byType(rows, 'RECEITA')),
        despesas: round2(byType(rows, 'DESPESA')),
      });
    }

    // Próximas contas a vencer (pendentes, ordenadas pela data).
    const upcoming = await prisma.transaction.findMany({
      where: { userId: req.userId, paid: false, dueDate: { gte: new Date() } },
      include: { category: { select: { id: true, name: true, color: true } } },
      orderBy: { dueDate: 'asc' },
      take: 5,
    });

    res.json({
      month: `${year}-${String(monthNumber).padStart(2, '0')}`,
      receitas,
      despesas,
      saldoPrevisto: round2(receitas - despesas),
      receitasPagas,
      despesasPagas,
      saldoRealizado: round2(receitasPagas - despesasPagas),
      expensesByCategory,
      monthly,
      upcoming: upcoming.map((t) => ({
        ...t,
        amount: t.amount.toNumber(),
        dueDate: t.dueDate.toISOString().slice(0, 10),
      })),
    });
  } catch (err) {
    next(err);
  }
});
