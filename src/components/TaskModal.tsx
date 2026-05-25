import { useState, useEffect, FormEvent } from 'react';
import { db } from '../lib/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Task, Category, OperationType } from '../types';
import { handleFirestoreError } from '../lib/firebase-errors';
import { X } from 'lucide-react';

interface TaskModalProps {
  task?: Task | null; // If provided, edit mode
  categories: Category[];
  userId: string;
  onClose: () => void;
}

export default function TaskModal({ task, categories, userId, onClose }: TaskModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'todo' | 'in_progress' | 'completed'>('todo');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [dueDate, setDueDate] = useState('');
  const [category, setCategory] = useState('General');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description);
      setStatus(task.status);
      setPriority(task.priority);
      setDueDate(task.dueDate || '');
      setCategory(task.category || 'General');
    } else {
      setTitle('');
      setDescription('');
      setStatus('todo');
      setPriority('medium');
      setDueDate(new Date(Date.now() + 86400000).toISOString().split('T')[0]); // Default to tomorrow
      setCategory(categories[0]?.name || 'General');
    }
  }, [task, categories]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (title.length > 200) {
      setError('Title must be 200 characters or less');
      return;
    }
    if (description.length > 4000) {
      setError('Description must be 4000 characters or less');
      return;
    }

    setLoading(true);
    setError(null);

    const taskId = task?.id || `task-${Date.now()}`;
    const colPath = 'tasks';

    // Must construct a complete 10-key document to support rule isValidTask
    const payload = {
      id: taskId,
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      dueDate,
      ownerId: userId,
      category,
      createdAt: task ? task.createdAt : serverTimestamp(), // Preserve original or set new
      updatedAt: serverTimestamp() // Updated to server time
    };

    try {
      // Always use setDoc to ensure the full blueprint of 10 keys is written
      await setDoc(doc(db, colPath, taskId), payload);
      onClose();
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, `${colPath}/${taskId}`);
      setError(err.message || 'An error occurred while saving the task.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-white border border-slate-200 shadow-2xl rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto font-sans relative">
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100">
          <h3 className="text-lg font-medium text-slate-950">
            {task ? 'Edit Task Settings' : 'Create New Directive'}
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-50 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-100 font-mono break-words">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Task Document Title (Required)
            </label>
            <input
              type="text"
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Implement Firebase Rules"
              className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:border-slate-850 transition placeholder-slate-400 text-slate-900"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Context & Description
            </label>
            <textarea
              rows={3}
              maxLength={4000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide a detailed log or notes about this action item..."
              className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:border-slate-850 transition placeholder-slate-400 text-slate-900"
            />
          </div>

          {/* Status & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-hidden focus:border-slate-850 text-slate-800"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                Priority Tier
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as any)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-hidden focus:border-slate-850 text-slate-800"
              >
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High priority</option>
              </select>
            </div>
          </div>

          {/* Date & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                Target Deadline (Due Date)
              </label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-hidden focus:border-slate-850 text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                Category Mapping
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-hidden focus:border-slate-850 text-slate-800"
              >
                <option value="General">General</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-500 hover:text-slate-800 rounded-xl hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-slate-950 text-white rounded-xl text-sm font-medium hover:bg-slate-850 cursor-pointer transition disabled:opacity-50"
            >
              {loading ? 'Committing...' : task ? 'Update Directive' : 'Create Directive'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
