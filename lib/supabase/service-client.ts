import { createClient } from '@supabase/supabase-js';
import { getSupabaseUrl, getSupabaseServiceRoleKey } from '@/app/lib/utils/env-utils';

/**
 * Creates a Supabase client with service role privileges for server-side operations
 * that require elevated permissions.
 * 
 * IMPORTANT: This client should ONLY be used in server-side code and never exposed to the client.
 * It has admin privileges and can bypass RLS policies.
 */
export function createServiceClient() {
  // This should only be called in server-side code
  if (typeof window !== 'undefined') {
    throw new Error('createServiceClient must only be called from server-side code');
  }
  
  return createClient(
    getSupabaseUrl(),
    getSupabaseServiceRoleKey(),
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    }
  );
}