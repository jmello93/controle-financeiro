import { useCallback, useEffect, useState } from 'react';
import TransactionForm from '../components/TransactionForm';
import { api, Category, Transaction } from '../services/api';
import { currentMonth, formatBRL, formatDate } from '../utils/format';

export default function Transactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);

  // Filtros
  const [month, setMonth] = useState(currentMonth());
  const [type, setType] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [transactionsResponse, categoriesResponse] = await Promise.all([
        api.get<Transaction[]>('/transactions', {
          params: {
            month: month || undefined,
            type: type || undefined,
            categoryId: categoryId || undefined,
            status: status || undefined,
            search: search || undefined,
          },
        }),
        api.get<Category[]>('/categories'),
      ]);
      setTransactions(transactionsResponse.data);
      setCategories(categoriesResponse.data);
    } catch {
      setError('Não foi possível carregar as transações.');
    } finally {
      setLoading(false);
    }
  }, [month, type, categoryId, status, search]);

  useEffect(() => {
    load();
  }, [load]);

  async function togglePaid(transaction: Transaction): Promise<void> {
    await api.patch(`/transactions/${transaction.id}/paid`);
    load();
  }

  async function handleDelete(transaction: Transaction): Promise<void> {
    if (!window.confirm(`Excluir "${transaction.description}"?`)) return;
    await api.delete(`/transactions/${transaction.id}`);
    load();
  }

  function openEdit(transaction: Transaction): void {
    setEditing(transaction);
    setShowForm(true);
  }

  function openCreate(): void {
    setEditing(null);
    setShowForm(true);
  }

  const inputClass = 'rounded border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none';

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Transações</h1>
        <button onClick={openCreate} className="rounded bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">
          Nova transação
        </button>
      </div>

      {showForm && (
        <div className="mt-5">
          <TransactionForm
            categories={categories}
            editing={editing}
            onSaved={() => {
              setShowForm(false);
              setEditing(null);
              load();
            }}
            onCancel={() => {
              setShowForm(false);
              setEditing(null);
            }}
          />
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className={inputClass} />
        <select value={type} onChange={(e) => setType(e.target.value)} className={inputClass}>
          <option value="">Todos os tipos</option>
          <option value="RECEITA">Receitas</option>
          <option value="DESPESA">Despesas</option>
        </select>
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={inputClass}>
          <option value="">Todas as categorias</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass}>
          <option value="">Pago e pendente</option>
          <option value="pago">Pago</option>
          <option value="pendente">Pendente</option>
        </select>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por descrição..."
          className={inputClass}
        />
      </div>

      {error && <p className="mt-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="mt-4 overflow-x-auto rounded-lg bg-white shadow">
        {loading ? (
          <p className="p-5 text-sm text-gray-500">Carregando...</p>
        ) : transactions.length === 0 ? (
          <p className="p-5 text-sm text-gray-500">Nenhuma transação encontrada com estes filtros.</p>
        ) : (
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b bg-gray-50 text-gray-500">
              <tr>
                <th className="px-4 py-3 font-medium">Descrição</th>
                <th className="px-4 py-3 font-medium">Categoria</th>
                <th className="px-4 py-3 font-medium">Vencimento</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Valor</th>
                <th className="px-4 py-3 text-right font-medium">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {transactions.map((transaction) => (
                <tr key={transaction.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{transaction.description}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: transaction.category.color }} />
                      {transaction.category.name}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{formatDate(transaction.dueDate)}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => togglePaid(transaction)}
                      title="Clique para alternar pago/pendente"
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        transaction.paid ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {transaction.paid ? 'Pago' : 'Pendente'}
                    </button>
                  </td>
                  <td className={`px-4 py-3 text-right font-medium ${transaction.type === 'RECEITA' ? 'text-green-600' : 'text-red-600'}`}>
                    {transaction.type === 'RECEITA' ? '+' : '-'} {formatBRL(transaction.amount)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => openEdit(transaction)} className="mr-3 font-medium text-indigo-600 hover:underline">
                      Editar
                    </button>
                    <button onClick={() => handleDelete(transaction)} className="font-medium text-red-600 hover:underline">
                      Excluir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
