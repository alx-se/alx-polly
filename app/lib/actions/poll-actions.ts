"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

/**
 * Creates a new poll with the provided question and options
 *
 * This function handles the complete poll creation flow including:
 * - Form data validation and sanitization
 * - User authentication verification
 * - Database insertion with user ownership
 * - Cache revalidation for updated poll lists
 *
 * @param formData - FormData object containing poll question and options
 * @returns Promise<{error: string | null}> - Success/error result
 *
 * @example
 * ```typescript
 * const formData = new FormData();
 * formData.set('question', 'What is your favorite color?');
 * formData.append('options', 'Red');
 * formData.append('options', 'Blue');
 * formData.append('options', 'Green');
 *
 * const result = await createPoll(formData);
 * if (result.error) {
 *   console.error('Poll creation failed:', result.error);
 * }
 * ```
 */
export async function createPoll(formData: FormData) {
  // Initialize Supabase client for server-side operations
  const supabase = await createClient();

  // Extract and sanitize form data
  const question = formData.get("question") as string;
  const options = formData.getAll("options").filter(Boolean) as string[];

  // Validate minimum requirements for a poll
  if (!question || options.length < 2) {
    return { error: "Please provide a question and at least two options." };
  }

  // Verify user authentication - polls must be associated with a user
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError) {
    return { error: userError.message };
  }
  if (!user) {
    return { error: "You must be logged in to create a poll." };
  }

  // Insert new poll into database with user ownership
  const { error } = await supabase.from("polls").insert([
    {
      user_id: user.id, // Associate poll with authenticated user
      question,
      options, // Array of poll options
    },
  ]);

  if (error) {
    return { error: error.message };
  }

  // Revalidate the polls page cache to show the new poll immediately
  revalidatePath("/polls");
  return { error: null };
}
}

/**
 * Retrieves all polls created by the currently authenticated user
 *
 * This function fetches polls owned by the current user, ordered by creation date
 * (most recent first). Used for displaying user's personal poll dashboard.
 *
 * @returns Promise<{polls: Poll[], error: string | null}> - User's polls and any error
 *
 * @example
 * ```typescript
 * const { polls, error } = await getUserPolls();
 * if (error) {
 *   console.error('Failed to fetch polls:', error);
 * } else {
 *   console.log(`User has ${polls.length} polls`);
 * }
 * ```
 */
export async function getUserPolls() {
  // Initialize Supabase client and verify authentication
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { polls: [], error: "Not authenticated" };

  // Fetch polls belonging to the authenticated user, ordered by creation date (newest first)
  const { data, error } = await supabase
    .from("polls")
    .select("*")
    .eq("user_id", user.id) // Filter by user ownership
    .order("created_at", { ascending: false }); // Most recent first

  if (error) return { polls: [], error: error.message };
  return { polls: data ?? [], error: null };
}
}

/**
 * Retrieves a specific poll by its unique identifier
 *
 * This function fetches a single poll from the database using its ID.
 * Used for displaying poll details, voting interface, and results.
 *
 * @param id - Unique identifier of the poll to retrieve
 * @returns Promise<{poll: Poll | null, error: string | null}> - Poll data and any error
 *
 * @example
 * ```typescript
 * const { poll, error } = await getPollById('123e4567-e89b-12d3-a456-426614174000');
 * if (error) {
 *   console.error('Failed to fetch poll:', error);
 * } else if (poll) {
 *   console.log('Poll question:', poll.question);
 * }
 * ```
 */
export async function getPollById(id: string) {
  // Initialize Supabase client
  const supabase = await createClient();

  // Fetch single poll by ID
  const { data, error } = await supabase
    .from("polls")
    .select("*")
    .eq("id", id)
    .single(); // Expect exactly one result

  if (error) return { poll: null, error: error.message };
  return { poll: data, error: null };
}
}

/**
 * Submits a vote for a specific poll option
 *
 * This function handles vote submission including:
 * - Optional user authentication (anonymous voting supported)
 * - Vote recording in the database
 * - Association with poll and user (if authenticated)
 *
 * @param pollId - Unique identifier of the poll being voted on
 * @param optionIndex - Zero-based index of the selected poll option
 * @returns Promise<{error: string | null}> - Success/error result
 *
 * @example
 * ```typescript
 * // Vote for the first option (index 0) of a poll
 * const result = await submitVote('poll-123', 0);
 * if (result.error) {
 *   console.error('Vote submission failed:', result.error);
 * } else {
 *   console.log('Vote recorded successfully');
 * }
 * ```
 */
export async function submitVote(pollId: string, optionIndex: number) {
  // Initialize Supabase client and get current user (if any)
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Note: Anonymous voting is currently allowed
  // Uncomment the following line to require authentication:
  // if (!user) return { error: 'You must be logged in to vote.' };

  // Record the vote in the database
  const { error } = await supabase.from("votes").insert([
    {
      poll_id: pollId, // Link vote to specific poll
      user_id: user?.id ?? null, // Associate with user if authenticated, null for anonymous
      option_index: optionIndex, // Zero-based index of selected option
    },
  ]);

  if (error) return { error: error.message };
  return { error: null };
}
}

/**
 * Deletes a poll and all associated votes
 *
 * This function removes a poll from the database. Due to foreign key constraints,
 * all associated votes are automatically deleted as well. Only the poll owner
 * should be able to delete their polls (authorization should be handled at the UI level).
 *
 * @param id - Unique identifier of the poll to delete
 * @returns Promise<{error: string | null}> - Success/error result
 *
 * @example
 * ```typescript
 * const result = await deletePoll('poll-123');
 * if (result.error) {
 *   console.error('Poll deletion failed:', result.error);
 * } else {
 *   console.log('Poll deleted successfully');
 * }
 * ```
 */
export async function deletePoll(id: string) {
  // Initialize Supabase client
  const supabase = await createClient();

  // Delete poll by ID (associated votes are cascade deleted)
  const { error } = await supabase.from("polls").delete().eq("id", id);
  if (error) return { error: error.message };

  // Revalidate polls page cache to reflect the deletion
  revalidatePath("/polls");
  return { error: null };
}
}

/**
 * Updates an existing poll's question and options
 *
 * This function handles poll modification including:
 * - Form data validation and sanitization
 * - User authentication and ownership verification
 * - Database update with new poll data
 * - Ownership validation to prevent unauthorized edits
 *
 * @param pollId - Unique identifier of the poll to update
 * @param formData - FormData object containing updated question and options
 * @returns Promise<{error: string | null}> - Success/error result
 *
 * @example
 * ```typescript
 * const formData = new FormData();
 * formData.set('question', 'Updated poll question?');
 * formData.append('options', 'New Option 1');
 * formData.append('options', 'New Option 2');
 *
 * const result = await updatePoll('poll-123', formData);
 * if (result.error) {
 *   console.error('Poll update failed:', result.error);
 * }
 * ```
 */
export async function updatePoll(pollId: string, formData: FormData) {
  // Initialize Supabase client for server-side operations
  const supabase = await createClient();

  // Extract and sanitize form data
  const question = formData.get("question") as string;
  const options = formData.getAll("options").filter(Boolean) as string[];

  // Validate minimum requirements for a poll
  if (!question || options.length < 2) {
    return { error: "Please provide a question and at least two options." };
  }

  // Verify user authentication - only authenticated users can update polls
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError) {
    return { error: userError.message };
  }
  if (!user) {
    return { error: "You must be logged in to update a poll." };
  }

  // Update poll with ownership verification (prevents unauthorized edits)
  const { error } = await supabase
    .from("polls")
    .update({ question, options })
    .eq("id", pollId) // Target specific poll
    .eq("user_id", user.id); // Ensure user owns the poll

  if (error) {
    return { error: error.message };
  }

  return { error: null };
}
}
