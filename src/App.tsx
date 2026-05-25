import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { collection, query, where, onSnapshot, doc, getDocFromServer } from 'firebase/firestore';
import { auth, db } from './lib/firebase';
import { Task, Category, OperationType } from './types';
import { handleFirestoreError } from './lib/firebase-errors';

import AuthScreen from './components/AuthScreen';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import TaskBoard from './components/TaskBoard';
import TaskModal from './components/TaskModal';
import CategoryManager from './components/CategoryManager';

import { LogOut, Tags, Plus, CheckSquare, Sparkles, AlertTriangle, ShieldCheck } from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [connectionTested, setConnectionTested] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const [tasks, setTasks] = useState<Task[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  // Modals / Overlays
  const [activeModalTask, setActiveModalTask] = useState<Task | null | undefined>(undefined); // undefined means closed, null means new task, Task means edit
  const [showCategoryManager, setShowCategoryManager] = useState(false);

  // Time stamp state
  const [currentTime, setCurrentTime] = useState<string>('');

  // 1. Initial connection validate test according to CRITICAL CONSTRAINT
  useEffect(() => {
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
        setConnectionTested(true);
      } catch (error: any) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
          setConnectionError("Firestore connection offline or missing credential parameters.");
        }
        // General firewall permissions etc. might fail getDoc on "test/connection" since we locked down databases, 
        // but if it is a standard security-rules rejection that actually means the client is ONLINE.
        // So we only log failures if they are specific offline limits.
        setConnectionTested(true);
      }
    }
    testConnection();
  }, []);

  // Update dynamic clock indicator
  useEffect(() => {
    const updateTime = () => {
      const date = new Date();
      setCurrentTime(date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // 2. Authentication flow
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // 3. Real-Time synchronizations
  useEffect(() => {
    if (!authReady || !currentUser) {
      setTasks([]);
      setCategories([]);
      return;
    }

    // Subscribe to tasks
    const tasksQuery = query(
      collection(db, 'tasks'),
      where('ownerId', '==', currentUser.uid)
    );

    const unsubscribeTasks = onSnapshot(
      tasksQuery,
      (snapshot) => {
        const loadedTasks: Task[] = [];
        snapshot.forEach((doc) => {
          loadedTasks.push(doc.data() as Task);
        });
        // Sort descending by updatedAt / createdAt
        loadedTasks.sort((a, b) => {
          const timeA = a.updatedAt ? (a.updatedAt.seconds || new Date(a.updatedAt).getTime()) : 0;
          const timeB = b.updatedAt ? (b.updatedAt.seconds || new Date(b.updatedAt).getTime()) : 0;
          return timeB - timeA;
        });
        setTasks(loadedTasks);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'tasks');
      }
    );

    // Subscribe to categories
    const categoriesQuery = query(
      collection(db, 'categories'),
      where('ownerId', '==', currentUser.uid)
    );

    const unsubscribeCategories = onSnapshot(
      categoriesQuery,
      (snapshot) => {
        const loadedCategories: Category[] = [];
        snapshot.forEach((doc) => {
          loadedCategories.push(doc.data() as Category);
        });
        setCategories(loadedCategories);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'categories');
      }
    );

    return () => {
      unsubscribeTasks();
      unsubscribeCategories();
    };
  }, [authReady, currentUser]);

  const handleSignOut = () => {
    signOut(auth).catch((err) => console.error(err));
  };

  if (!authReady || !connectionTested) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
        <div className="h-12 w-12 border-3 border-slate-900 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-xs text-slate-500 font-mono tracking-widest uppercase">
          Securing Connection...
        </p>
      </div>
    );
  }

  if (!currentUser) {
    return <AuthScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-slate-200">
      {/* Top Navigation */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-45">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center">
              <CheckSquare className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-slate-950 tracking-tight flex items-center gap-1.5 leading-none">
                Task Manager
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-slate-100 text-slate-500 border border-slate-200/50 uppercase tracking-widest">
                  Secure
                </span>
              </h1>
              <span className="text-[10px] text-slate-400 font-medium font-mono mt-0.5 block">
                UTC: {currentTime || 'Loading...'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2.5 bg-slate-50 p-1.5 pr-3 rounded-xl border border-slate-200/50">
              {currentUser.photoURL ? (
                <img
                  referrerPolicy="no-referrer"
                  src={currentUser.photoURL}
                  alt={currentUser.displayName || ''}
                  className="h-7 w-7 rounded-sm shadow-xs border border-white"
                />
              ) : (
                <div className="h-7 w-7 rounded-sm bg-slate-200 flex items-center justify-center text-xs font-semibold text-slate-600">
                  {currentUser.displayName?.[0] || 'U'}
                </div>
              )}
              <div className="text-left">
                <p className="text-xs font-semibold text-slate-800 line-clamp-1">{currentUser.displayName}</p>
                <p className="text-[9px] text-slate-400 font-medium font-mono line-clamp-1">{currentUser.email}</p>
              </div>
            </div>

            <button
              onClick={handleSignOut}
              className="text-slate-500 hover:text-slate-950 p-2 border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer transition flex items-center gap-1.5 text-xs font-medium"
              title="Sign Out"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {connectionError && (
          <div className="p-4 bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-semibold">Offline Synchronization Mode</h4>
              <p className="text-xs text-amber-700 mt-1 leading-normal">
                {connectionError} Changes will keep waiting recursively inside Firestore client queue. Ensure your project keys are active.
              </p>
            </div>
          </div>
        )}

        {/* Global Action Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-950 font-sans tracking-tight">Focus Workspace</h2>
            <p className="text-xs text-slate-500 mt-0.5">Create, prioritize and execute key active tasks in real-time.</p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setShowCategoryManager(true)}
              className="flex items-center gap-1.5 px-3.5 py-2.5 border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-5s0 cursor-pointer transition"
            >
              <Tags className="h-4 w-4" />
              Categories
            </button>

            <button
              id="create-task-btn"
              onClick={() => setActiveModalTask(null)}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-slate-950 hover:bg-slate-850 border border-transparent rounded-xl text-xs font-bold text-white shadow-xs cursor-pointer transition"
            >
              <Plus className="h-4 w-4" />
              New Task
            </button>
          </div>
        </div>

        {/* Analytics Section */}
        <AnalyticsDashboard tasks={tasks} />

        {/* Kanban Task Board */}
        <TaskBoard
          tasks={tasks}
          categories={categories}
          userId={currentUser.uid}
          onEditTask={(t) => setActiveModalTask(t)}
          onAddTask={() => setActiveModalTask(null)}
        />
      </main>

      {/* Overlays / Modals */}
      {showCategoryManager && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <CategoryManager
            categories={categories}
            userId={currentUser.uid}
            onClose={() => setShowCategoryManager(false)}
          />
        </div>
      )}

      {activeModalTask !== undefined && (
        <TaskModal
          task={activeModalTask}
          categories={categories}
          userId={currentUser.uid}
          onClose={() => setActiveModalTask(undefined)}
        />
      )}

      {/* Humble Security Footer info */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-400">
        <div className="flex justify-center items-center gap-2 mb-2 font-mono text-[10px]">
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          <span>Attribute-Based Security Protection Enabled</span>
        </div>
        <p className="font-sans leading-relaxed px-4">
          Designed with hardened zero-trust rules on Firestore collections. 
          Please review of security rules configuration is advised before broad production deployment.
        </p>
      </footer>
    </div>
  );
}
