import { useEffect, useState } from 'react';
import { api, Category } from '../services/api';

const PRESET_COLORS = ['#6366f1', '#f59e0b', '#0ea5e9', '#ef4444', '#ec4899', '#22c55e', '#14b8a6', '#64748b'];

export default function Categories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState('');
  const [color, setColor] = useState(PRESET_COLORS[0]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function load(): Promise<void> {
    try {
      const { data } = await api.get<Category[]>('/categories');
      setCategories(data);
    } catch {
      setError('Não foi possível carregar as categorias.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setError('');
    try {
      await api.post('/categories', { name, color });
      setName('');
      load();
    } catch (err) {
      const message =
        (err as { response?: { data?: { error?: string } } }).response?.data?.error ??
        'Não foi possível criar a categoria.';
      setError(message);
    }
  }

  async function handleDelete(category: Category): Promise<void> {
    if (!window.confirm(`Excluir a categoria "${category.name}"?`)) return;
    try {
      await api.delete(`/categories/${category.id}`);
      load();
    } catch (err) {
      const message =
        (err as { response?: { data?: { error?: string } } }).response?.data?.error ??
        'Não foi possível excluir a categoria.';
      setError(message);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Categorias</h1>
      <p className="mt-1 text-sm text-gray-500">Organize suas transações por categoria. A cor aparece nos gráficos.</p>

      {error && <p className="mt-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <form onSubmit={handleCreate} className="mt-5 flex flex-wrap items-end gap-2 rounded-lg bg-white p-5 shadow">
        <label className="block text-sm font-medium text-gray-700">
          Nome
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            placeholder="Ex.: Assinaturas"
            className="mt-1 w-64 rounded border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </label>
        <label className="block text-sm font-medium text-gray-700">
          Cor
          <span className="mt-1 flex gap-1.5">
            {PRESET_COLORS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setColor(preset)}
                aria-label={`Cor ${preset}`}
                className={`h-8 w-8 rounded-full border-2 ${color === preset ? 'border-gray-900' : 'border-transparent'}`}
                style={{ backgroundColor: preset }}
              />
            ))}
          </span>
        </label>
        <button type="submit" className="rounded bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500">
          Adicionar
        </button>
      </form>

      <div className="mt-4 rounded-lg bg-white shadow">
        {loading ? (
          <p className="p-5 text-sm text-gray-500">Carregando...</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {categories.map((category) => (
              <li key={category.id} className="flex items-center justify-between px-5 py-3 text-sm">
                <span className="flex items-center gap-2 font-medium text-gray-900">
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: category.color }} />
                  {category.name}
                </span>
                <button onClick={() => handleDelete(category)} className="font-medium text-red-600 hover:underline">
                  Excluir
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
