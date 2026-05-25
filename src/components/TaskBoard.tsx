import { useState } from 'react';
import { db } from '../lib/firebase';
import { doc, deleteDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Task, Category, OperationType } from '../types';
import { handleFirestoreError } from '../lib/firebase-errors';
import { Search, Plus, Filter, Calendar, Edit2, Trash2, Tag, ArrowRight, Circle, CheckCircle2, ChevronDown, RefreshCw } from 'lucide-react';

interface TaskBoardProps {
  tasks: Task[];
  categories: Category[];
  userId: string;
  onEditTask: (task: Task) => void;
  onAddTask: () => void;
}

export default function TaskBoard({ tasks, categories, userId, onEditTask, onAddTask }: TaskBoardProps) {
  const [search, setSearch] = useState('');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  // Filter Tasks
  const filteredTasks = tasks.filter((t) => {
    const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase()) || 
                          t.description.toLowerCase().includes(search.toLowerCase());
    const matchesPriority = filterPriority === 'all' || t.priority === filterPriority;
    const matchesCategory = filterCategory === 'all' || t.category === filterCategory;

    return matchesSearch && matchesPriority && matchesCategory;
  });

  const handleStatusChange = async (task: Task, nextStatus: 'todo' | 'in_progress' | 'completed') => {
    setLoadingId(task.id);
    const colPath = 'tasks';
    const payload = {
      ...task,
      status: nextStatus,
      updatedAt: serverTimestamp() // Required by rules update timestamp gate
    };

    try {
      await setDoc(doc(db, colPath, task.id), payload);
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, `${colPath}/${task.id}`);
    } finally {
      setLoadingId(null);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm('Are you sure you want to delete this task? This action is permanent.')) return;
    setLoadingId(taskId);
    const colPath = 'tasks';
    try {
      await deleteDoc(doc(db, colPath, taskId));
    } catch (err: any) {
      handleFirestoreError(err, OperationType.DELETE, `${colPath}/${taskId}`);
    } finally {
      setLoadingId(null);
    }
  };

  // Separation by status for columns
  const todoTasks = filteredTasks.filter((t) => t.status === 'todo');
  const inProgressTasks = filteredTasks.filter((t) => t.status === 'in_progress');
  const completedTasks = filteredTasks.filter((t) => t.status === 'completed');

  // Priority color tags
  const getPriorityClasses = (priority: 'low' | 'medium' | 'high') => {
    switch (priority) {
      case 'high':
        return 'bg-red-50 text-red-700 border-red-100';
      case 'medium':
        return 'bg-amber-50 text-amber-700 border-amber-100';
      case 'low':
        return 'bg-slate-50 text-slate-600 border-slate-100';
    }
  };

  // Helper matching local categories list colors
  const getCategoryColorClass = (categoryName: string) => {
    const found = categories.find((c) => c.name === categoryName);
    if (!found) return 'bg-slate-100 text-slate-700 border-slate-200';
    switch (found.color) {
      case 'emerald': return 'bg-emerald-50 text-emerald-800 border-emerald-100';
      case 'blue': return 'bg-blue-50 text-blue-800 border-blue-100';
      case 'amber': return 'bg-amber-50 text-amber-800 border-amber-100';
      case 'rose': return 'bg-rose-50 text-rose-800 border-rose-100';
      case 'violet': return 'bg-violet-50 text-violet-800 border-violet-100';
      default: return 'bg-slate-50 text-slate-800 border-slate-150';
    }
  };

  // Renderer for standard individual task card
  const renderTaskCard = (task: Task) => {
    const isTaskLoading = loadingId === task.id;
    return (
      <div
        key={task.id}
        className="group relative bg-white border border-slate-200 hover:border-slate-350 p-4 rounded-xl shadow-xs transition duration-150 hover:shadow-xs flex flex-col gap-3"
      >
        <div className="flex justify-between items-start gap-2">
          {/* Tags */}
          <div className="flex flex-wrap gap-1.5">
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border uppercase tracking-wider ${getPriorityClasses(task.priority)}`}>
              {task.priority}
            </span>
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border uppercase tracking-wider ${getCategoryColorClass(task.category)}`}>
              {task.category}
            </span>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-1 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => onEditTask(task)}
              className="text-slate-400 hover:text-slate-800 p-1 rounded-lg hover:bg-slate-50 cursor-pointer"
              title="Edit Task"
            >
              <Edit2 className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => handleDeleteTask(task.id)}
              className="text-slate-400 hover:text-red-600 p-1 rounded-lg hover:bg-red-50 cursor-pointer"
              title="Delete Task"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Info */}
        <div>
          <h4 className="text-sm font-semibold text-slate-900 group-hover:text-black transition">
            {task.title}
          </h4>
          {task.description && (
            <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
              {task.description}
            </p>
          )}
        </div>

        {/* Footer info & Cycle progress actions */}
        <div className="flex items-center justify-between mt-1 pt-3 border-t border-slate-100 text-[11px] text-slate-400 font-medium">
          <div className="flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            <span>{task.dueDate}</span>
          </div>

          <div className="flex items-center gap-1.5">
            {isTaskLoading ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin text-slate-500" />
            ) : (
              <>
                {task.status !== 'completed' && (
                  <button
                    onClick={() => handleStatusChange(task, task.status === 'todo' ? 'in_progress' : 'completed')}
                    className="flex items-center gap-1 px-2 py-1 text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-300 rounded-lg cursor-pointer transition font-sans"
                  >
                    <span>{task.status === 'todo' ? 'Start' : 'Complete'}</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                )}
                {task.status === 'completed' && (
                  <div className="flex items-center gap-1 text-emerald-600">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Done</span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 w-full font-sans">
      {/* Header filter drawer */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        {/* Search */}
        <div className="relative w-full md:max-w-xs">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search keywords..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 focus:outline-hidden focus:border-slate-800 rounded-xl transition placeholder-slate-400"
          />
        </div>

        {/* Desktop filters */}
        <div className="hidden md:flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Priority:</span>
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white focus:outline-hidden font-medium text-slate-700"
            >
              <option value="all">All Priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Category:</span>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white focus:outline-hidden font-medium text-slate-700"
            >
              <option value="all">All Categories</option>
              <option value="General">General</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Mobile Filter toggle */}
        <div className="md:hidden w-full flex items-center justify-between border-t border-slate-100 pt-3 md:pt-0 md:border-0">
          <button
            onClick={() => setShowFiltersMobile(!showFiltersMobile)}
            className="flex items-center gap-1.5 text-xs font-medium text-slate-600 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl cursor-pointer"
          >
            <Filter className="h-3.5 w-3.5" />
            Filters
            <ChevronDown className={`h-3.5 w-3.5 transition ${showFiltersMobile ? 'rotate-180' : ''}`} />
          </button>

          <button
            onClick={onAddTask}
            className="flex items-center gap-1 text-xs font-medium bg-slate-900 border border-transparent text-white px-3 py-2 rounded-xl cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Task
          </button>
        </div>
      </div>

      {/* Mobile filter expanded */}
      {showFiltersMobile && (
        <div className="md:hidden bg-white border border-slate-200 rounded-2xl p-4 shadow-xs grid grid-cols-1 gap-3">
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Priority</label>
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white"
            >
              <option value="all">All Priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Category</label>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white"
            >
              <option value="all">All Categories</option>
              <option value="General">General</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Core Kanban columns / List layouts */}
      {filteredTasks.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center shadow-xs">
          <p className="text-slate-400 italic font-sans text-sm">
            No tasks found matching your filters. Write a new directive to get started.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Todo column */}
          <div className="bg-slate-50/50 border border-slate-200 p-4 rounded-2xl flex flex-col gap-4">
            <div className="flex justify-between items-center px-1">
              <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                <Circle className="h-4 w-4 text-slate-400 shrink-0" />
                To Do
              </h3>
              <span className="text-xs bg-slate-200 text-slate-700 font-bold px-2 py-0.5 rounded-full">
                {todoTasks.length}
              </span>
            </div>

            <div className="flex flex-col gap-3 max-h-[70vh] overflow-y-auto">
              {todoTasks.length === 0 ? (
                <div className="p-4 border border-dashed border-slate-200 bg-white/40 text-xs italic text-slate-400 rounded-xl text-center">
                  Drag / Add a task here
                </div>
              ) : (
                todoTasks.map(renderTaskCard)
              )}
            </div>
          </div>

          {/* In progress column */}
          <div className="bg-slate-50/50 border border-slate-200 p-4 rounded-2xl flex flex-col gap-4">
            <div className="flex justify-between items-center px-1">
              <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                <Circle className="h-4 w-4 text-blue-500 fill-blue-50/50 shrink-0" />
                In Progress
              </h3>
              <span className="text-xs bg-slate-200 text-slate-700 font-bold px-2 py-0.5 rounded-full">
                {inProgressTasks.length}
              </span>
            </div>

            <div className="flex flex-col gap-3 max-h-[70vh] overflow-y-auto">
              {inProgressTasks.length === 0 ? (
                <div className="p-4 border border-dashed border-slate-200 bg-white/40 text-xs italic text-slate-400 rounded-xl text-center">
                  No duties currently active
                </div>
              ) : (
                inProgressTasks.map(renderTaskCard)
              )}
            </div>
          </div>

          {/* Completed Column */}
          <div className="bg-slate-50/50 border border-slate-200 p-4 rounded-2xl flex flex-col gap-4">
            <div className="flex justify-between items-center px-1">
              <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                Completed
              </h3>
              <span className="text-xs bg-slate-200 text-slate-700 font-bold px-2 py-0.5 rounded-full">
                {completedTasks.length}
              </span>
            </div>

            <div className="flex flex-col gap-3 max-h-[70vh] overflow-y-auto">
              {completedTasks.length === 0 ? (
                <div className="p-4 border border-dashed border-slate-200 bg-white/40 text-xs italic text-slate-400 rounded-xl text-center">
                  Completed milestones appear here
                </div>
              ) : (
                completedTasks.map(renderTaskCard)
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
