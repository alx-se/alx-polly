'use server';

import { createClient } from '@/lib/supabase/server';

// Admin emails that are allowed to access admin functionality
const ADMIN_EMAILS = ['admin@example.com'];

/**
 * Check if the current user is an admin
 * @returns {Promise<boolean>} True if the user is an admin, false otherwise
 */
export async function isAdmin(): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  
  if (!data.user) {
    return false;
  }
  
  // Check if the user's email is in the admin list
  return ADMIN_EMAILS.includes(data.user.email || '');
}

/**
 * Check if the current user is the owner of a resource
 * @param userId The ID of the user to check against
 * @returns {Promise<boolean>} True if the current user is the owner, false otherwise
 */
export async function isResourceOwner(userId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  
  if (!data.user) {
    return false;
  }
  
  return data.user.id === userId;
}