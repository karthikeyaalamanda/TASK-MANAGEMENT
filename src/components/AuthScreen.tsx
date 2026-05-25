import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider, db } from '../lib/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { LogIn, CheckSquare, Shield, Sparkles, AlertCircle } from 'lucide-react';
import { handleFirestoreError } from '../lib/firebase-errors';
import { OperationType } from '../types';

export default function AuthScreen() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;

      if (!user) throw new Error("Authentication failed");

      // Register or update user profile in Firestore according to our security spec
      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef).catch(err => {
        handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
        throw err;
      });

      if (!userSnap.exists()) {
        const profileData = {
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || 'Anonymous User',
          photoURL: user.photoURL || '',
          createdAt: serverTimestamp() // Validates incoming().createdAt == request.time
        };
        await setDoc(userRef, profileData).catch(err => {
          handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
          throw err;
        });
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to authenticate. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-6 lg:px-8 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="h-14 w-14 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center shadow-md">
            <CheckSquare className="h-7 w-7 text-white" />
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-medium tracking-tight text-slate-900 font-sans">
          Task Manager
        </h2>
        <p className="mt-2 text-center text-sm text-slate-500">
          A secure, real-time collaboration canvas for your daily checklist.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 border border-slate-200/80 shadow-md rounded-2xl sm:px-10">
          <div className="space-y-6">
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">
              <div className="flex">
                <div className="shrink-0">
                  <Shield className="h-5 w-5 text-slate-600" />
                </div>
                <div className="ml-3">
                  <h3 className="text-xs font-medium text-slate-700">Zero-Trust Secured</h3>
                  <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                    Hardened security rules guarantee that your personal tasks are private, fully immutable where necessary, and verifiable on every write transaction.
                  </p>
                </div>
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 p-4 border border-red-100">
                <div className="flex">
                  <div className="shrink-0">
                    <AlertCircle className="h-5 w-5 text-red-600" />
                  </div>
                  <div className="ml-3">
                    <h3 className="text-xs font-medium text-red-800">Connection Error</h3>
                    <p className="mt-1 text-xs text-red-700 leading-normal break-words font-mono">
                      {error}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <button
              id="google-signin-btn"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full flex justify-center items-center gap-3 px-4 py-3.5 border border-slate-200 rounded-xl shadow-xs bg-white hover:bg-slate-50 font-medium text-slate-700 hover:text-slate-900 transition-colors duration-150 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <div className="h-5 w-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22c-.1-.28-.19-.58-.19-.63z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      fill="#EA4335"
                    />
                  </svg>
                  <span className="font-sans font-medium text-sm text-slate-800">Sign in with Google</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-8 border-t border-slate-100 pt-6">
            <div className="flex justify-between items-center text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <Sparkles className="h-3 w-3 text-slate-400" />
                Vite + React 19
              </span>
              <span>Fully Offline-First Ready</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
