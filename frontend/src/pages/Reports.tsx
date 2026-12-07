import { useEffect, useState } from 'react';
import { api, MonthlyReport } from '../services/api';
import { currentMonth, formatBRL, formatDate, formatMonth } from '../utils/format';

export default function Reports() {
  const [month, setMonth] = useState(currentMonth());
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get<MonthlyReport>('/reports/monthly', { params: { month } })
      .then((response) => setReport(response.data))
      .catch(() => setError('Não foi possível carregar o relatório.'))
      .finally(() => setLoading(false));
  }, [month]);

  if (loading) return <p className="text-gray-500">Carregando...</p>;
  if (error || !report) return <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>;

  const { resumo } = report;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Relatório — {formatMonth(report.month)}</h1>
        <label className="text-sm font-medium text-gray-700">
          Mês{' '}
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </label>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Receitas', value: resumo.receitas, tone: 'text-green-600' },
          { label: 'Despesas', value: resumo.despesas, tone: 'text-red-600' },
          { label: 'Saldo do mês', value: resumo.saldo, tone: 'text-indigo-600' },
          { label: 'Contas pendentes', value: resumo.pendentes, tone: 'text-gray-900', isCount: true },
        ].map((card) => (
          <div key={card.label} className="rounded-lg bg-white p-5 shadow">
            <p className="text-sm text-gray-500">{card.label}</p>
            <p className={`mt-1 text-2xl font-bold ${card.tone}`}>
              {card.isCount ? card.value : formatBRL(card.value)}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg bg-white p-5 shadow">
          <h2 className="mb-3 font-semibold text-gray-900">Por categoria</h2>
          {report.porCategoria.length === 0 ? (
            <p className="text-sm text-gray-500">Sem transações neste mês.</p>
          ) : (
            <ul className="divide-y divide-gray-100 text-sm">
              {report.porCategoria.map((category) => (
                <li key={category.categoryId} className="flex items-center justify-between py-2">
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: category.color }} />
                    {category.name}
                  </span>
                  <span>
                    <span className="mr-3 text-green-600">+ {formatBRL(category.receitas)}</span>
                    <span className="text-red-600">- {formatBRL(category.despesas)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-lg bg-white p-5 shadow">
          <h2 className="mb-3 font-semibold text-gray-900">Todas as transações do mês</h2>
          {report.transacoes.length === 0 ? (
            <p className="text-sm text-gray-500">Sem transações neste mês.</p>
          ) : (
            <ul className="divide-y divide-gray-100 text-sm">
              {report.transacoes.map((transaction) => (
                <li key={transaction.id} className="flex items-center justify-between py-2">
                  <span>
                    {transaction.description}{' '}
                    <span className="text-gray-400">· {formatDate(transaction.dueDate)}</span>
                  </span>
                  <span className={transaction.type === 'RECEITA' ? 'font-medium text-green-600' : 'font-medium text-red-600'}>
                    {transaction.type === 'RECEITA' ? '+' : '-'} {formatBRL(transaction.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
