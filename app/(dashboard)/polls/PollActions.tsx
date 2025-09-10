"use client";

import Link from "next/link";
import { useAuth } from "@/app/lib/context/auth-context";
import { Button } from "@/components/ui/button";
import { deletePoll } from "@/app/lib/actions/poll-actions";

/**
 * Poll data structure for the component
 */
interface Poll {
  /** Unique identifier for the poll */
  id: string;
  /** The poll question/title */
  question: string;
  /** Array of poll options */
  options: any[];
  /** ID of the user who created the poll */
  user_id: string;
}

/**
 * Props for the PollActions component
 */
interface PollActionsProps {
  /** Poll object to display and manage */
  poll: Poll;
}

/**
 * Poll Actions Component - Individual Poll Card with Management Actions
 *
 * This component renders a single poll in the user's dashboard with:
 * - Clickable card that navigates to poll details
 * - Visual feedback on hover interactions
 * - Contextual action buttons (edit/delete) for poll owners
 * - Owner-only action visibility based on authentication
 * - Confirmation dialog for destructive actions
 *
 * The component handles both display and management functionality,
 * showing different UI elements based on user ownership permissions.
 *
 * @param poll - Poll object containing question, options, and metadata
 *
 * @example
 * ```tsx
 * <PollActions poll={pollData} />
 * ```
 */
export default function PollActions({ poll }: PollActionsProps) {
  // Get current authenticated user to check ownership permissions
  const { user } = useAuth();

  /**
   * Handles poll deletion with user confirmation
   *
   * This function:
   * - Shows confirmation dialog to prevent accidental deletions
   * - Calls server action to delete poll from database
   * - Refreshes page to reflect changes in poll list
   *
   * Uses window.location.reload() for simplicity, but could be optimized
   * with client-side state management for better UX.
   */
  const handleDelete = async () => {
    // Show confirmation dialog for destructive action
    if (confirm("Are you sure you want to delete this poll?")) {
      // Call server action to delete poll
      await deletePoll(poll.id);
      // Refresh page to show updated poll list
      // TODO: Consider optimistic UI updates instead of full page reload
      window.location.reload();
    }
  };

  return (
    {/* Poll card container with hover effects and shadow transitions */}
    <div className="border rounded-md shadow-md hover:shadow-lg transition-shadow bg-white">
      {/* Clickable area that navigates to poll detail page */}
      <Link href={`/polls/${poll.id}`}>
        <div className="group p-4">
          <div className="h-full">
            <div>
              {/* Poll question with hover color transition */}
              <h2 className="group-hover:text-blue-600 transition-colors font-bold text-lg">
                {poll.question}
              </h2>
              {/* Poll metadata showing number of options */}
              <p className="text-slate-500">{poll.options.length} options</p>
            </div>
          </div>
        </div>
      </Link>

      {/* Management actions - only visible to poll owner */}
      {user && user.id === poll.user_id && (
        <div className="flex gap-2 p-2">
          {/* Edit poll button */}
          <Button asChild variant="outline" size="sm">
            <Link href={`/polls/${poll.id}/edit`}>Edit</Link>
          </Button>
          {/* Delete poll button with destructive styling */}
          <Button variant="destructive" size="sm" onClick={handleDelete}>
            Delete
          </Button>
        </div>
      )}
    </div>
  );
}
