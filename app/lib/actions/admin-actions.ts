"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

// Admin user IDs - in production, this should be stored in the database
const ADMIN_USER_IDS = [
  "admin-user-id-1", // Replace with actual admin user IDs
  "admin-user-id-2"
];

async function checkAdminAccess() {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  
  if (userError || !user) {
    return { error: "Authentication required", user: null };
  }
  
  if (!ADMIN_USER_IDS.includes(user.id)) {
    return { error: "Admin access required", user: null };
  }
  
  return { error: null, user };
}

// GET ALL POLLS (Admin only)
export async function getAllPolls() {
  const { error: authError, user } = await checkAdminAccess();
  if (authError) {
    return { polls: [], error: authError };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("polls")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return { polls: [], error: error.message };
  return { polls: data ?? [], error: null };
}

// DELETE ANY POLL (Admin only)
export async function adminDeletePoll(pollId: string) {
  const { error: authError } = await checkAdminAccess();
  if (authError) {
    return { error: authError };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("polls")
    .delete()
    .eq("id", pollId);

  if (error) return { error: error.message };
  revalidatePath("/admin");
  return { error: null };
}

// GET POLL STATISTICS (Admin only)
export async function getPollStatistics() {
  const { error: authError } = await checkAdminAccess();
  if (authError) {
    return { stats: null, error: authError };
  }

  const supabase = await createClient();
  
  // Get total polls count
  const { count: totalPolls, error: pollsError } = await supabase
    .from("polls")
    .select("*", { count: "exact", head: true });

  if (pollsError) {
    return { stats: null, error: pollsError.message };
  }

  // Get total votes count
  const { count: totalVotes, error: votesError } = await supabase
    .from("votes")
    .select("*", { count: "exact", head: true });

  if (votesError) {
    return { stats: null, error: votesError.message };
  }

  // Get total users count
  const { count: totalUsers, error: usersError } = await supabase
    .from("auth.users")
    .select("*", { count: "exact", head: true });

  if (usersError) {
    return { stats: null, error: usersError.message };
  }

  return {
    stats: {
      totalPolls: totalPolls || 0,
      totalVotes: totalVotes || 0,
      totalUsers: totalUsers || 0,
    },
    error: null
  };
}
