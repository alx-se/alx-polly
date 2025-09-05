'use client';

import { ReactNode, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/lib/context/auth-context';

export default function AuthLayout({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  // Validate user object before redirecting
  useEffect(() => {
    if (!loading && user && typeof user.id === 'string') {
      router.push('/polls');
    } else if (!loading && !user) {
      console.log('Unauthenticated access to AuthLayout');
    }
  }, [user, loading, router]);

  // Normalize loading state to avoid timing leaks
  if (loading || user === undefined) {
    return (
      <div className="flex items-center justify-center h-screen">
        Loading...
      </div>
    );
  }

  // Fallback for unexpected auth failures
  if (!user && !loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <header className="py-4 px-6 border-b bg-white">
          <div className="container mx-auto flex justify-center">
            <h1 className="text-2xl font-bold text-slate-800">ALX Polly</h1>
          </div>
        </header>
        <main className="flex-1 flex items-center justify-center p-4">
          {children}
        </main>
        <footer className="py-4 px-6 border-t bg-white">
          <div className="container mx-auto text-center text-sm text-slate-500">
            &copy; {new Date().getFullYear()} ALX Polly. All rights reserved.
          </div>
        </footer>
      </div>
    );
  }

  // If user is authenticated, redirect should already be triggered
  return null;
}
