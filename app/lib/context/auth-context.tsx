'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useMemo,
} from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Session, User } from '@supabase/supabase-js';
import { z } from 'zod';

// Runtime validation for user object
const UserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  // Add more fields if needed (e.g., role, metadata)
});

const AuthContext = createContext<{
  session: Session | null;
  user: User | null;
  signOut: () => void;
  loading: boolean;
}>({
  session: null,
  user: null,
  signOut: () => {},
  loading: true,
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const supabase = useMemo(() => createClient(), []);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const loadSessionAndUser = async () => {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const { data: userData, error } = await supabase.auth.getUser();

        if (error) {
          console.error('AuthProvider: Failed to fetch user', error);
        }

        const validUser = userData.user && UserSchema.safeParse(userData.user).success
          ? userData.user
          : null;

        if (mounted) {
          setSession(sessionData.session ?? null);
          setUser(validUser);
          setLoading(false);
          console.log('AuthProvider: Initial user loaded', validUser);
        }
      } catch (err) {
        console.error('AuthProvider: Unexpected error', err);
        if (mounted) {
          setSession(null);
          setUser(null);
          setLoading(false);
        }
      }
    };

    loadSessionAndUser();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        const validUser = newSession?.user && UserSchema.safeParse(newSession.user).success
          ? newSession.user
          : null;

        setSession(newSession ?? null);
        setUser(validUser);
        console.log('AuthProvider: Auth state changed', _event, newSession);
      }
    );

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [supabase]);

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('AuthProvider: Sign-out failed', err);
    }
  };

  return (
    <AuthContext.Provider value={{ session, user, signOut, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
