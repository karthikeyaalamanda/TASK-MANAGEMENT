import { useState, FormEvent } from 'react';
import { db } from '../lib/firebase';
import { collection, doc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { handleFirestoreError } from '../lib/firebase-errors';
import { Category, OperationType } from '../types';
import { Plus, Tag, Trash2, X } from 'lucide-react';

interface CategoryManagerProps {
  categories: Category[];
  userId: string;
  onClose?: () => void;
}

const PALETTE = [
  { name: 'emerald', bg: 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100', hex: '#10b981' },
  { name: 'blue', bg: 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100', hex: '#3b82f6' },
  { name: 'amber', bg: 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100', hex: '#f59e0b' },
  { name: 'rose', bg: 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100', hex: '#f43f5e' },
  { name: 'violet', bg: 'bg-violet-50 text-violet-800 border-violet-200 hover:bg-violet-100', hex: '#8b5cf6' },
  { name: 'slate', bg: 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100', hex: '#64748b' }
];

export default function CategoryManager({ categories, userId, onClose }: CategoryManagerProps) {
  const [name, setName] = useState('');
  const [selectedColor, setSelectedColor] = useState('emerald');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (name.length > 30) {
      setError('Category name must be under 30 characters');
      return;
    }

    setLoading(true);
    setError(null);
    const newId = `cat-${Date.now()}`;
    const colPath = 'categories';
    const payload = {
      id: newId,
      name: name.trim(),
      color: selectedColor,
      ownerId: userId,
      createdAt: serverTimestamp() // Validates incoming().createdAt == request.time
    };

    try {
      await setDoc(doc(db, colPath, newId), payload);
      setName('');
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, `${colPath}/${newId}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this category? Tasks with this category will remain, but the tag will be removed.')) return;
    setLoading(true);
    setError(null);
    const colPath = 'categories';
    try {
      await deleteDoc(doc(db, colPath, id));
    } catch (err: any) {
      handleFirestoreError(err, OperationType.DELETE, `${colPath}/${id}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs max-w-md w-full relative">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-medium text-slate-900 flex items-center gap-2">
          <Tag className="h-5 w-5 text-slate-600" />
          Manage Categories
        </h3>
        {onClose && (
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-50 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 text-xs text-red-600 bg-red-50 p-3 rounded-lg border border-red-100 font-mono">
          {error}
        </div>
      )}

      {/* Add New Category Form */}
      <form onSubmit={handleAdd} className="space-y-4 mb-6">
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Category Name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Design, Personal, Marketing"
            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:border-slate-800 transition"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Select Accent Color
          </label>
          <div className="flex gap-2 flex-wrap">
            {PALETTE.map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => setSelectedColor(item.name)}
                className={`px-3 py-1.5 text-xs rounded-xl border font-medium cursor-pointer transition ${
                  selectedColor === item.name
                    ? 'ring-2 ring-slate-800 border-transparent ' + item.bg
                    : 'border-slate-200 ' + item.bg
                }`}
              >
                {item.name}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full flex justify-center items-center gap-1.5 px-4 py-2.5 bg-slate-900 border border-transparent rounded-xl text-sm font-medium text-white hover:bg-slate-800 cursor-pointer transition disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Add Category
        </button>
      </form>

      {/* Categories List */}
      <div>
        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
          Existing Categories
        </label>
        {categories.length === 0 ? (
          <p className="text-xs text-slate-400 italic">No custom categories yet. Build your first categorizer above.</p>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {categories.map((cat) => {
              const theme = PALETTE.find(p => p.name === cat.color) || PALETTE[0];
              return (
                <div
                  key={cat.id}
                  className="flex justify-between items-center p-3 border border-slate-100 rounded-xl bg-slate-50"
                >
                  <span className={`px-2.5 py-1 text-xs font-medium border rounded-lg ${theme.bg}`}>
                    {cat.name}
                  </span>
                  <button
                    onClick={() => handleDelete(cat.id)}
                    disabled={loading}
                    className="text-slate-400 hover:text-red-600 p-1 rounded-lg hover:bg-red-50 cursor-pointer transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
