import { Task } from '../types';
import { CheckCircle, Clock, CircleEqual, BarChart3 } from 'lucide-react';

interface AnalyticsDashboardProps {
  tasks: Task[];
}

export default function AnalyticsDashboard({ tasks }: AnalyticsDashboardProps) {
  const total = tasks.length;
  const completed = tasks.filter(t => t.status === 'completed').length;
  const inProgress = tasks.filter(t => t.status === 'in_progress').length;
  const todo = tasks.filter(t => t.status === 'todo').length;

  // Percentages
  const completedPct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const inProgressPct = total > 0 ? Math.round((inProgress / total) * 100) : 0;
  const todoPct = total > 0 ? Math.round((todo / total) * 100) : 0;

  // Interactive high priority counters
  const highPriority = tasks.filter(t => t.priority === 'high' && t.status !== 'completed').length;

  // SVG circular progress offsets
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (completedPct / 100) * circumference;

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 w-full">
      {/* Circle completion card */}
      <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between shadow-xs">
        <div>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Completed</span>
          <span className="text-2xl font-bold text-slate-950 font-sans mt-1 block">
            {completed} <span className="text-xs font-normal text-slate-400">/ {total}</span>
          </span>
          <span className="text-xs text-emerald-600 font-medium mt-1 inline-flex items-center gap-1">
            {completedPct}% total yield
          </span>
        </div>

        <div className="relative h-20 w-20 flex items-center justify-center">
          <svg className="w-full h-full transform -rotate-90">
            <circle
              cx="40"
              cy="40"
              r={radius}
              className="stroke-slate-100"
              strokeWidth="6"
              fill="transparent"
            />
            <circle
              cx="40"
              cy="40"
              r={radius}
              className="stroke-emerald-600 transition-all duration-500 ease-out"
              strokeWidth="6"
              fill="transparent"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
            />
          </svg>
          <span className="absolute text-xs font-semibold text-slate-700">{completedPct}%</span>
        </div>
      </div>

      {/* Progress metrics card */}
      <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center gap-4 shadow-xs">
        <div className="h-10 w-10 bg-blue-50 text-blue-800 border border-blue-100 rounded-xl flex items-center justify-center">
          <Clock className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">In Progress</span>
          <span className="text-2xl font-bold text-slate-950 font-sans mt-0.5 block">{inProgress}</span>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
            <div className="bg-blue-500 h-full rounded-full" style={{ width: `${inProgressPct}%` }}></div>
          </div>
        </div>
      </div>

      {/* Todo metrics card */}
      <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center gap-4 shadow-xs">
        <div className="h-10 w-10 bg-amber-50 text-amber-800 border border-amber-100 rounded-xl flex items-center justify-center">
          <CircleEqual className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Remaining</span>
          <span className="text-2xl font-bold text-slate-950 font-sans mt-0.5 block">{todo}</span>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
            <div className="bg-amber-500 h-full rounded-full" style={{ width: `${todoPct}%` }}></div>
          </div>
        </div>
      </div>

      {/* High Alert priority metrics */}
      <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center gap-4 shadow-xs">
        <div className="h-10 w-10 bg-rose-50 text-rose-800 border border-rose-100 rounded-xl flex items-center justify-center">
          <BarChart3 className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Urgent Tasks</span>
          <span className="text-2xl font-bold text-slate-950 font-sans mt-0.5 block">{highPriority}</span>
          <span className="text-xs text-slate-400 font-medium block mt-1">
            Active high-priority duties.
          </span>
        </div>
      </div>
    </div>
  );
}
