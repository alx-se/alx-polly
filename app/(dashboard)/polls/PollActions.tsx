import { createClient } from '@/lib/supabase/server';

export async function deletePoll(pollId: string) {
  const supabase = createClient();

  // Get current user
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('Unauthorized: No user session');
  }

  // Verify poll ownership before deleting
  const { data: poll, error: pollError } = await supabase
    .from('polls')
    .select('id, user_id')
    .eq('id', pollId)
    .single();

  if (pollError || !poll) {
    throw new Error('Poll not found');
  }

  if (poll.user_id !== user.id) {
    throw new Error('Forbidden: You do not own this poll');
  }

  // Proceed with deletion
  const { error: deleteError } = await supabase
    .from('polls')
    .delete()
    .eq('id', pollId);

  if (deleteError) {
    throw new Error('Failed to delete poll');
  }

  return { success: true };
}
