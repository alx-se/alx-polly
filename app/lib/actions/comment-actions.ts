"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Comment } from "@/app/lib/types";

/**
 * Validation schemas for comment operations.
 * Why: Ensure consistent input constraints, normalize user input, and fail fast with clear errors.
 */
const CommentSchema = z.object({
  content: z.string().transform((s) => s.trim()).pipe(z.string().min(1).max(500))
});

const isUuid = (id: string) => /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(id);

// Constants for better maintainability
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX_COMMENTS = 5;
const EDIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

/**
 * Helper function to authenticate user and return user object or error
 */
async function authenticateUser(supabase: any) {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) {
    return { user: null, error: userError.message };
  }
  if (!user) {
    return { user: null, error: "Authentication required." };
  }
  return { user, error: null };
}

/**
 * Helper function to validate comment ownership and edit window
 */
async function validateCommentOwnership(supabase: any, commentId: string, userId: string) {
  const { data: comment, error: commentError } = await supabase
    .from("comments")
    .select("user_id, created_at, poll_id")
    .eq("id", commentId)
    .single();

  if (commentError || !comment) {
    return { comment: null, error: "Comment not found." };
  }

  if (comment.user_id !== userId) {
    return { comment: null, error: "You can only modify your own comments." };
  }

  // Check if comment is within edit window
  const commentAge = Date.now() - new Date(comment.created_at).getTime();
  if (commentAge > EDIT_WINDOW_MS) {
    return { comment: null, error: "Comments can only be modified within 15 minutes of posting." };
  }

  return { comment, error: null };
}

/**
 * Creates a comment for a poll by the current authenticated user.
 * Why: Enables user engagement and discussion around polls with proper validation.
 * Inputs: pollId (uuid), FormData with content field
 * Output: { error: string | null }
 * Security: requires authentication, validates poll existence, prevents spam through rate limiting
 */
export async function createComment(pollId: string, formData: FormData) {
  const supabase = await createClient();
  
  // Validate inputs
  if (!isUuid(pollId)) {
    return { error: "Invalid poll ID format." };
  }
  
  const content = (formData.get("content") as string) ?? "";
  const parsed = CommentSchema.safeParse({ content });
  if (!parsed.success) {
    return { error: "Comment must be between 1 and 500 characters." };
  }

  // Authenticate user
  const { user, error: authError } = await authenticateUser(supabase);
  if (authError) {
    return { error: authError };
  }

  // Verify poll exists
  const { data: poll, error: pollError } = await supabase
    .from("polls")
    .select("id")
    .eq("id", pollId)
    .single();
  
  if (pollError || !poll) {
    return { error: "Poll not found." };
  }

  // Rate limiting: Check if user has posted more than allowed comments recently
  const rateLimitCutoff = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();
  const { count: recentComments, error: countError } = await supabase
    .from("comments")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", rateLimitCutoff);

  if (countError) {
    return { error: countError.message };
  }

  if ((recentComments ?? 0) >= RATE_LIMIT_MAX_COMMENTS) {
    return { error: "Please wait before posting another comment." };
  }

  // Insert comment
  const { error } = await supabase
    .from("comments")
    .insert([{
      poll_id: pollId,
      user_id: user.id,
      content: parsed.data.content,
    }]);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/polls/${pollId}`);
  return { error: null };
}

/**
 * Retrieves all comments for a specific poll with user information.
 * Why: Display poll discussions to users.
 * Inputs: pollId (uuid)
 * Output: { comments: Comment[], error: string | null }
 * Security: validates UUID format, joins with user data safely
 */
export async function getCommentsByPoll(pollId: string) {
  const supabase = await createClient();
  
  if (!isUuid(pollId)) {
    return { comments: [], error: "Invalid poll ID format." };
  }

  const { data, error } = await supabase
    .from("comments")
    .select(`
      id,
      poll_id,
      user_id,
      content,
      created_at,
      updated_at,
      profiles:user_id (
        name:display_name,
        email
      )
    `)
    .eq("poll_id", pollId)
    .order("created_at", { ascending: true });

  if (error) {
    return { comments: [], error: error.message };
  }

  const comments: Comment[] = (data || []).map((row: any) => ({
    id: row.id,
    poll_id: row.poll_id,
    user_id: row.user_id,
    content: row.content,
    created_at: new Date(row.created_at),
    updated_at: new Date(row.updated_at),
    user: row.profiles ? {
      name: row.profiles.name,
      email: row.profiles.email,
    } : undefined,
  }));

  return { comments, error: null };
}

/**
 * Updates a comment if owned by the current user and within edit window.
 * Why: Allow users to correct mistakes or clarify their comments.
 * Inputs: commentId (uuid), FormData with content
 * Output: { error: string | null }
 * Security: enforces ownership, time limits for editing (15 minutes)
 */
export async function updateComment(commentId: string, formData: FormData) {
  const supabase = await createClient();
  
  if (!isUuid(commentId)) {
    return { error: "Invalid comment ID format." };
  }

  const content = (formData.get("content") as string) ?? "";
  const parsed = CommentSchema.safeParse({ content });
  if (!parsed.success) {
    return { error: "Comment must be between 1 and 500 characters." };
  }

  // Authenticate user
  const { user, error: authError } = await authenticateUser(supabase);
  if (authError) {
    return { error: authError };
  }

  // Validate comment ownership and edit window
  const { comment, error: ownershipError } = await validateCommentOwnership(supabase, commentId, user.id);
  if (ownershipError) {
    return { error: ownershipError };
  }

  // Update comment
  const { error } = await supabase
    .from("comments")
    .update({
      content: parsed.data.content,
      updated_at: new Date().toISOString(),
    })
    .eq("id", commentId)
    .eq("user_id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/polls/${comment.poll_id}`);
  return { error: null };
}

/**
 * Deletes a comment if owned by the current user and within edit window.
 * Why: Allow users to remove their inappropriate or mistaken comments.
 * Inputs: commentId (uuid)
 * Output: { error: string | null }
 * Security: enforces ownership, time limits for deletion (15 minutes)
 */
export async function deleteComment(commentId: string) {
  const supabase = await createClient();
  
  if (!isUuid(commentId)) {
    return { error: "Invalid comment ID format." };
  }

  // Authenticate user
  const { user, error: authError } = await authenticateUser(supabase);
  if (authError) {
    return { error: authError };
  }

  // Validate comment ownership and edit window
  const { comment, error: ownershipError } = await validateCommentOwnership(supabase, commentId, user.id);
  if (ownershipError) {
    return { error: ownershipError };
  }

  // Delete comment
  const { error } = await supabase
    .from("comments")
    .delete()
    .eq("id", commentId)
    .eq("user_id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/polls/${comment.poll_id}`);
  return { error: null };
}

/**
 * Gets comment count for a specific poll.
 * Why: Display comment count on poll cards and summaries.
 * Inputs: pollId (uuid)
 * Output: { count: number, error: string | null }
 */
export async function getCommentCount(pollId: string) {
  const supabase = await createClient();
  
  if (!isUuid(pollId)) {
    return { count: 0, error: "Invalid poll ID format." };
  }

  const { count, error } = await supabase
    .from("comments")
    .select("id", { count: "exact", head: true })
    .eq("poll_id", pollId);

  if (error) {
    return { count: 0, error: error.message };
  }

  return { count: count ?? 0, error: null };
}
