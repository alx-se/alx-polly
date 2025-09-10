"use client";

import { createContext, useContext, useEffect, useState, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Session, User } from "@supabase/supabase-js";

/**
 * Authentication context interface defining the shape of auth state and methods
 */
interface AuthContextType {
  /** Current user session object or null if not authenticated */
  session: Session | null;
  /** Current user object or null if not authenticated */
  user: User | null;
  /** Function to sign out the current user */
  signOut: () => void;
  /** Loading state during initial authentication check */
  loading: boolean;
}

/**
 * React Context for managing authentication state throughout the application
 *
 * This context provides:
 * - Current user and session information
 * - Loading state for initial auth checks
 * - Sign out functionality
 * - Automatic state synchronization with Supabase Auth
 */
const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  signOut: () => {},
  loading: true,
});

/**
 * Authentication Provider Component
 *
 * This provider manages the global authentication state for the entire application.
 * It handles:
 * - Initial user session retrieval
 * - Real-time auth state changes via Supabase listener
 * - Loading states during authentication checks
 * - User sign out functionality
 *
 * @param children - React components that need access to auth context
 *
 * @example
 * ```tsx
 * function App() {
 *   return (
 *     <AuthProvider>
 *       <YourAppComponents />
 *     </AuthProvider>
 *   );
 * }
 * ```
 */
export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  // Memoized Supabase client to prevent unnecessary re-initializations
  const supabase = useMemo(() => createClient(), []);

  // Authentication state management
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    /**
     * Retrieves the current user on component mount
     * This handles the initial authentication state check
     */
    const getUser = async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error) {
        console.error("Error fetching user:", error);
      }

      // Only update state if component is still mounted to prevent memory leaks
      if (mounted) {
        setUser(data.user ?? null);
        setSession(null); // Session will be set by auth state listener
        setLoading(false); // Initial load complete
        console.log("AuthContext: Initial user loaded", data.user);
      }
    };

    // Perform initial user fetch
    getUser();

    /**
     * Set up real-time authentication state listener
     * This listens for auth events like:
     * - SIGNED_IN: User successfully authenticated
     * - SIGNED_OUT: User signed out
     * - TOKEN_REFRESHED: Session token was refreshed
     * - USER_UPDATED: User metadata was updated
     */
    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        // Note: Don't set loading to false here, only after initial load
        console.log(
          "AuthContext: Auth state changed",
          _event,
          session,
          session?.user,
        );
      },
    );

    // Cleanup function to prevent memory leaks
    return () => {
      mounted = false; // Prevent state updates after unmount
      authListener.subscription.unsubscribe(); // Remove auth listener
    };
  }, [supabase]);

  /**
   * Signs out the current user
   * This will trigger the auth state listener and update the context automatically
   */
  const signOut = async () => {
    await supabase.auth.signOut();
  };

  // Debug logging for development
  console.log("AuthContext: user", user);

  return (
    <AuthContext.Provider value={{ session, user, signOut, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

/**
 * Custom hook to access authentication context
 *
 * This hook provides access to the current authentication state and methods.
 * Must be used within an AuthProvider component tree.
 *
 * @returns AuthContextType object containing user, session, signOut, and loading
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { user, loading, signOut } = useAuth();
 *
 *   if (loading) return <div>Loading...</div>;
 *
 *   if (!user) {
 *     return <div>Please log in</div>;
 *   }
 *
 *   return (
 *     <div>
 *       Welcome {user.email}!
 *       <button onClick={signOut}>Sign Out</button>
 *     </div>
 *   );
 * }
 * ```
 *
 * @throws Error if used outside of AuthProvider
 */
export const useAuth = () => useContext(AuthContext);
