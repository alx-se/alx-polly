import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getUserPolls } from "@/app/lib/actions/poll-actions";
import PollActions from "./PollActions";

/**
 * User Dashboard Polls Page Component
 *
 * This is the main dashboard page that displays all polls created by the current user.
 * It provides:
 * - A grid layout of user's polls with action buttons
 * - Quick access to create new polls
 * - Empty state guidance for new users
 * - Server-side data fetching for immediate poll display
 *
 * This is a server component that fetches data at build time and handles
 * authentication-based poll retrieval.
 *
 * @example
 * // Accessed via route: /polls
 * // Shows polls belonging to the authenticated user
 */
export default async function PollsPage() {
  // Fetch all polls belonging to the current authenticated user
  // This server action handles authentication and returns user-specific data
  const { polls, error } = await getUserPolls();

  return (
    <div className="space-y-6">
      {/* Dashboard header with title and primary action */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">My Polls</h1>
        {/* Primary call-to-action for poll creation */}
        <Button asChild>
          <Link href="/create">Create New Poll</Link>
        </Button>
      </div>
      {/* Responsive grid layout for poll cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {polls && polls.length > 0 ? (
          // Render poll cards with management actions for each poll
          polls.map((poll) => <PollActions key={poll.id} poll={poll} />)
        ) : (
          // Empty state: Encourage users to create their first poll
          <div className="flex flex-col items-center justify-center py-12 text-center col-span-full">
            <h2 className="text-xl font-semibold mb-2">No polls yet</h2>
            <p className="text-slate-500 mb-6">
              Create your first poll to get started
            </p>
            {/* Secondary call-to-action in empty state */}
            <Button asChild>
              <Link href="/create">Create New Poll</Link>
            </Button>
          </div>
        )}
      </div>
      {/* Error message display for failed poll fetching */}
      {error && <div className="text-red-500">{error}</div>}
    </div>
  );
}
