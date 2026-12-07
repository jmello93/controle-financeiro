import { useState } from 'react';
import { api, Category, Transaction } from '../services/api';

interface Props {
  categories: Category[];
  // Quando definido, o formulário edita esta transação; senão, cria uma nova.
  editing?: Transaction | null;
  onSaved: () => void;
  onCancel: () => void;
}

// Formulário de criar/editar transação, usado na página de Transações.
export default function TransactionForm({ categories, editing, onSaved, onCancel }: Props) {
  const [description, setDescription] = useState(editing?.description ?? '');
  const [amount, setAmount] = useState(editing ? String(editing.amount) : '');
  const [type, setType] = useState<'RECEITA' | 'DESPESA'>(editing?.type ?? 'DESPESA');
  const [categoryId, setCategoryId] = useState(editing?.categoryId ?? categories[0]?.id ?? '');
  const [dueDate, setDueDate] = useState(editing?.dueDate ?? new Date().toISOString().slice(0, 10));
  const [paid, setPaid] = useState(editing?.paid ?? false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        description,
        amount: Number(amount.replace(',', '.')),
        type,
        categoryId,
        dueDate,
        paid,
      };
      if (editing) {
        await api.put(`/transactions/${editing.id}`, payload);
      } else {
        await api.post('/transactions', payload);
      }
      onSaved();
    } catch (err) {
      const message =
        (err as { response?: { data?: { error?: string } } }).response?.data?.error ??
        'Não foi possível salvar. Confira os dados e tente novamente.';
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  const inputClass = 'w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none';

  return (
    <form onSubmit={handleSubmit} className="mb-6 rounded-lg bg-white p-5 shadow">
      <h2 className="mb-4 text-lg font-semibold">{editing ? 'Editar transação' : 'Nova transação'}</h2>

      {error && <p className="mb-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium text-gray-700">
          Descrição
          <input className={inputClass} value={description} onChange={(e) => setDescription(e.target.value)} required minLength={2} />
        </label>

        <label className="block text-sm font-medium text-gray-700">
          Valor (R$)
          <input
            className={inputClass}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            inputMode="decimal"
            placeholder="1500,00"
          />
        </label>

        <label className="block text-sm font-medium text-gray-700">
          Tipo
          <select className={inputClass} value={type} onChange={(e) => setType(e.target.value as 'RECEITA' | 'DESPESA')}>
            <option value="DESPESA">Despesa</option>
            <option value="RECEITA">Receita</option>
          </select>
        </label>

        <label className="block text-sm font-medium text-gray-700">
          Categoria
          <select className={inputClass} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-medium text-gray-700">
          Data de vencimento
          <input type="date" className={inputClass} value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
        </label>

        <label className="flex items-end gap-2 pb-2 text-sm font-medium text-gray-700">
          <input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} className="h-4 w-4" />
          Já pago / recebido
        </label>
      </div>

      <div className="mt-4 flex gap-2">
        <button type="submit" disabled={saving} className="rounded bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50">
          {saving ? 'Salvando...' : 'Salvar'}
        </button>
        <button type="button" onClick={onCancel} className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
          Cancelar
        </button>
      </div>
    </form>
  );
}
