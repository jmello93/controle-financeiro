import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, DashboardData } from '../services/api';
import { currentMonth, formatBRL, formatDate, formatMonth } from '../utils/format';

function SummaryCard({ label, value, tone }: { label: string; value: number; tone: 'green' | 'red' | 'blue' }) {
  const colors = { green: 'text-green-600', red: 'text-red-600', blue: 'text-indigo-600' } as const;
  return (
    <div className="rounded-lg bg-white p-5 shadow">
      <p className="text-sm text-gray-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${colors[tone]}`}>{formatBRL(value)}</p>
    </div>
  );
}

export default function Dashboard() {
  const [month, setMonth] = useState(currentMonth());
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get<DashboardData>('/dashboard', { params: { month } })
      .then((response) => setData(response.data))
      .catch(() => setError('Não foi possível carregar o dashboard.'))
      .finally(() => setLoading(false));
  }, [month]);

  if (loading) return <p className="text-gray-500">Carregando...</p>;
  if (error || !data) return <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard — {formatMonth(data.month)}</h1>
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

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Receitas previstas" value={data.receitas} tone="green" />
        <SummaryCard label="Despesas previstas" value={data.despesas} tone="red" />
        <SummaryCard label="Saldo previsto" value={data.saldoPrevisto} tone="blue" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg bg-white p-5 shadow">
          <h2 className="mb-4 font-semibold text-gray-900">Receitas x Despesas — últimos 6 meses</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthly}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(value: number) => `R$ ${value / 1000}k`} />
                <Tooltip formatter={(value: number | string) => formatBRL(Number(value))} />
                <Legend />
                <Bar dataKey="receitas" name="Receitas" fill="#22c55e" />
                <Bar dataKey="despesas" name="Despesas" fill="#ef4444" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg bg-white p-5 shadow">
          <h2 className="mb-4 font-semibold text-gray-900">Despesas por categoria</h2>
          {data.expensesByCategory.length === 0 ? (
            <p className="text-sm text-gray-500">Sem despesas neste mês.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data.expensesByCategory} dataKey="total" nameKey="name" outerRadius={90} label>
                    {data.expensesByCategory.map((entry) => (
                      <Cell key={entry.categoryId} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number | string) => formatBRL(Number(value))} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 rounded-lg bg-white p-5 shadow">
        <h2 className="mb-3 font-semibold text-gray-900">Próximas contas a vencer</h2>
        {data.upcoming.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhuma conta pendente.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {data.upcoming.map((transaction) => (
              <li key={transaction.id} className="flex items-center justify-between py-2 text-sm">
                <span>
                  {transaction.description}{' '}
                  <span className="text-gray-400">· {transaction.category.name} · vence {formatDate(transaction.dueDate)}</span>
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
  );
}
