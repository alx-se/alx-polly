"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { ErrorType, sanitizeError, handleDatabaseError, logError } from "@/app/lib/utils/error-utils";

// CREATE POLL
export async function createPoll(formData: FormData) {
  const supabase = await createClient();

  const rawQuestion = formData.get("question") as string;
  const rawOptions = formData.getAll("options").filter(Boolean) as string[];

  // Import validation utilities
  const { validatePollQuestion, validatePollOptions } = await import('@/app/lib/utils/validation-utils');
  
  // Validate and sanitize question
  const questionValidation = validatePollQuestion(rawQuestion);
  if (!questionValidation.isValid) {
    return sanitizeError(questionValidation.error || "Invalid question format.", ErrorType.VALIDATION);
  }
  
  // Validate and sanitize options
  const optionsValidation = validatePollOptions(rawOptions);
  if (!optionsValidation.isValid) {
    return sanitizeError(optionsValidation.error || "Invalid options format.", ErrorType.VALIDATION);
  }

  // Get user from session
  try {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    
    if (userError) {
      logError(userError, { action: 'createPoll' });
      return sanitizeError(userError, ErrorType.AUTHENTICATION);
    }
    
    if (!user) {
      return sanitizeError('Authentication required', ErrorType.AUTHENTICATION);
    }

    const { data, error } = await supabase.from("polls").insert([
      {
        user_id: user.id,
        question: questionValidation.sanitized,
        options: optionsValidation.sanitized,
      },
    ]).select();

    if (error) {
      logError(error, { action: 'createPoll', userId: user.id });
      return handleDatabaseError(error);
    }
    
    const newPoll = data[0];
    revalidatePath("/polls");
    return { pollId: newPoll.id, error: null };
  } catch (error) {
    logError(error, { action: 'createPoll' });
    return sanitizeError(error, ErrorType.SERVER_ERROR);
  }
}

// GET USER POLLS
export async function getUserPolls() {
  const supabase = await createClient();
  
  try {
    const {
      data: { user },
      error: userError
    } = await supabase.auth.getUser();
    
    if (userError) {
      logError(userError, { action: 'getUserPolls' });
      return sanitizeError(userError, ErrorType.AUTHENTICATION);
    }
    
    if (!user) {
      return sanitizeError('Authentication required', ErrorType.AUTHENTICATION);
    }

    const { data, error } = await supabase
      .from("polls")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      logError(error, { action: 'getUserPolls', userId: user.id });
      return handleDatabaseError(error);
    }
    
    return { polls: data ?? [], error: null };
  } catch (error) {
    logError(error, { action: 'getUserPolls' });
    return sanitizeError(error, ErrorType.SERVER_ERROR);
  }
}

// GET POLL BY ID
export async function getPollById(id: string, checkOwnership = false) {
  const supabase = await createClient();
  
  try {
    // Get the poll data
    const { data: poll, error } = await supabase
      .from("polls")
      .select("*, votes(*)")
      .eq("id", id)
      .single();

    if (error) {
      logError(error, { action: 'getPollById', pollId: id });
      return handleDatabaseError(error);
    }
    
    if (!poll) {
      return sanitizeError('Poll not found', ErrorType.NOT_FOUND);
    }
    
    // If ownership check is requested, verify the current user is the owner
    if (checkOwnership) {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      
      if (userError) {
        logError(userError, { action: 'getPollById', pollId: id });
        return sanitizeError(userError, ErrorType.AUTHENTICATION);
      }
      
      if (!user) {
        return sanitizeError('Authentication required', ErrorType.AUTHENTICATION);
      }
      
      // Check if user is admin
      const isUserAdmin = await import('@/app/lib/utils/auth-utils').then(module => module.isAdmin());
      
      // Only allow access if user is the owner or an admin
      if (poll.user_id !== user.id && !isUserAdmin) {
        return sanitizeError('Insufficient permissions', ErrorType.AUTHORIZATION);
      }
    }
    
    // Count votes per option
    const voteCounts = new Array(poll.options.length).fill(0);
    poll.votes.forEach((vote: { option_index: number }) => {
      if (vote.option_index >= 0 && vote.option_index < voteCounts.length) {
        voteCounts[vote.option_index]++;
      }
    });
    
    // Format the poll data
    const formattedPoll = {
      ...poll,
      voteCounts,
      totalVotes: poll.votes.length,
    };
    
    delete formattedPoll.votes; // Remove the raw votes data
    
    return { poll: formattedPoll, error: null };
  } catch (error) {
    logError(error, { action: 'getPollById', pollId: id });
    return sanitizeError(error, ErrorType.SERVER_ERROR);
  }
}

// SUBMIT VOTE
export async function submitVote(pollId: string, optionIndex: number) {
  const supabase = await createClient();
  
  try {
    // Get the current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError) {
      logError(userError, { action: 'submitVote' });
      return sanitizeError(userError, ErrorType.AUTHENTICATION);
    }
    
    if (!user) {
      return sanitizeError('Authentication required', ErrorType.AUTHENTICATION);
    }
    
    // Check if the poll exists and get its options
    const { data: poll, error: pollError } = await supabase
      .from("polls")
      .select("options")
      .eq("id", pollId)
      .single();
    
    if (pollError) {
      logError(pollError, { action: 'submitVote', pollId });
      return handleDatabaseError(pollError);
    }
    
    if (!poll) {
      return sanitizeError('Poll not found', ErrorType.NOT_FOUND);
    }
    
    // Validate option index
    if (optionIndex < 0 || optionIndex >= poll.options.length) {
      return sanitizeError('Invalid option selected', ErrorType.VALIDATION);
    }
    
    // Check if user has already voted on this poll
    const { data: existingVote, error: voteCheckError } = await supabase
      .from("votes")
      .select("*")
      .eq("poll_id", pollId)
      .eq("user_id", user.id)
      .maybeSingle();
    
    if (voteCheckError && voteCheckError.code !== 'PGRST116') { // Not found error is expected
      logError(voteCheckError, { action: 'submitVote', pollId, userId: user.id });
      return handleDatabaseError(voteCheckError);
    }
    
    if (existingVote) {
      return sanitizeError('You have already voted on this poll', ErrorType.VALIDATION);
    }
    
    // Insert the vote
    const { error } = await supabase.from("votes").insert([
      {
        poll_id: pollId,
        user_id: user.id,
        option_index: optionIndex,
      },
    ]);
    
    if (error) {
      logError(error, { action: 'submitVote', pollId, userId: user.id, optionIndex });
      return handleDatabaseError(error);
    }
    
    revalidatePath(`/polls/${pollId}`);
    return { error: null };
  } catch (error) {
    logError(error, { action: 'submitVote', pollId, optionIndex });
    return sanitizeError(error, ErrorType.SERVER_ERROR);
  }
}

// DELETE POLL
export async function deletePoll(id: string) {
  const supabase = await createClient();
  
  try {
    // Get the current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError) {
      logError(userError, { action: 'deletePoll' });
      return sanitizeError(userError, ErrorType.AUTHENTICATION);
    }
    
    if (!user) {
      return sanitizeError('Authentication required', ErrorType.AUTHENTICATION);
    }
    
    // Get the poll to check ownership
    const { data: poll, error: pollError } = await supabase
      .from("polls")
      .select("user_id")
      .eq("id", id)
      .single();
    
    if (pollError) {
      logError(pollError, { action: 'deletePoll', pollId: id });
      return handleDatabaseError(pollError);
    }
    
    if (!poll) {
      return sanitizeError('Poll not found', ErrorType.NOT_FOUND);
    }
    
    // Check if user is admin
    const isUserAdmin = await import('@/app/lib/utils/auth-utils').then(module => module.isAdmin());
    
    // Only allow deletion if user is the owner or an admin
    if (poll.user_id !== user.id && !isUserAdmin) {
      return sanitizeError('Insufficient permissions', ErrorType.AUTHORIZATION);
    }
    
    // Proceed with deletion
    const { error } = await supabase.from("polls").delete().eq("id", id);
    
    if (error) {
      logError(error, { action: 'deletePoll', pollId: id, userId: user.id });
      return handleDatabaseError(error);
    }
    
    revalidatePath("/polls");
    return { error: null };
  } catch (error) {
    logError(error, { action: 'deletePoll', pollId: id });
    return sanitizeError(error, ErrorType.SERVER_ERROR);
  }
}

// GET ALL POLLS
export async function getAllPolls() {
  const supabase = await createClient();
  
  try {
    const { data, error } = await supabase
      .from("polls")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      logError(error, { action: 'getAllPolls' });
      return handleDatabaseError(error);
    }

    return { polls: data || [], error: null };
  } catch (error) {
    logError(error, { action: 'getAllPolls' });
    return sanitizeError(error, ErrorType.SERVER_ERROR);
  }
}

// UPDATE POLL
export async function updatePoll(pollId: string, formData: FormData) {
  const supabase = await createClient();

  const rawQuestion = formData.get("question") as string;
  const rawOptions = formData.getAll("options").filter(Boolean) as string[];

  // Import validation utilities
  const { validatePollQuestion, validatePollOptions } = await import('@/app/lib/utils/validation-utils');
  
  // Validate and sanitize question
  const questionValidation = validatePollQuestion(rawQuestion);
  if (!questionValidation.isValid) {
    return sanitizeError(questionValidation.error || "Invalid question format.", ErrorType.VALIDATION);
  }
  
  // Validate and sanitize options
  const optionsValidation = validatePollOptions(rawOptions);
  if (!optionsValidation.isValid) {
    return sanitizeError(optionsValidation.error || "Invalid options format.", ErrorType.VALIDATION);
  }

  // Get user from session
  try {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    
    if (userError) {
      logError(userError, { action: 'updatePoll' });
      return sanitizeError(userError, ErrorType.AUTHENTICATION);
    }
    
    if (!user) {
      return sanitizeError('Authentication required', ErrorType.AUTHENTICATION);
    }
    
    // Get the poll to check ownership
    const { data: poll, error: pollError } = await supabase
      .from("polls")
      .select("user_id")
      .eq("id", pollId)
      .single();
    
    if (pollError) {
      logError(pollError, { action: 'updatePoll', pollId });
      return handleDatabaseError(pollError);
    }
    
    if (!poll) {
      return sanitizeError('Poll not found', ErrorType.NOT_FOUND);
    }
    
    // Check if user is admin
    const isUserAdmin = await import('@/app/lib/utils/auth-utils').then(module => module.isAdmin());
    
    // Only allow update if user is the owner or an admin
    if (poll.user_id !== user.id && !isUserAdmin) {
      return sanitizeError('Insufficient permissions', ErrorType.AUTHORIZATION);
    }

    // Update the poll
    const { error } = await supabase
      .from("polls")
      .update({ 
        question: questionValidation.sanitized, 
        options: optionsValidation.sanitized 
      })
      .eq("id", pollId);

    if (error) {
      logError(error, { action: 'updatePoll', pollId, userId: user.id });
      return handleDatabaseError(error);
    }

    return { error: null };
  } catch (error) {
    logError(error, { action: 'updatePoll', pollId });
    return sanitizeError(error, ErrorType.SERVER_ERROR);
  }
}
