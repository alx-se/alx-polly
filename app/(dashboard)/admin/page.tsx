"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { deletePoll } from "@/app/lib/actions/poll-actions";
import { createClient } from "@/lib/supabase/client";

/**
 * Poll data structure for admin dashboard
 */
interface Poll {
  /** Unique identifier for the poll */
  id: string;
  /** The poll question/title */
  question: string;
  /** ID of the user who created the poll */
  user_id: string;
  /** ISO timestamp when the poll was created */
  created_at: string;
  /** Array of poll option strings */
  options: string[];
}

/**
 * Admin Dashboard Page Component
 *
 * This component provides administrative functionality for managing all polls in the system:
 * - Displays all polls from all users in the system
 * - Shows poll metadata including ID, creator, and creation date
 * - Provides bulk management actions (delete polls)
 * - Real-time loading states for better user experience
 * - Responsive card-based layout for poll information
 *
 * This page should only be accessible to users with admin privileges.
 *
 * @example
 * // Accessed via route: /admin
 * // Shows system-wide poll management interface
 */
export default function AdminPage() {
  // State management for polls and UI feedback
  const [polls, setPolls] = useState<Poll[]>([]); // All polls in the system
  const [loading, setLoading] = useState(true); // Initial data loading state
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null); // Track which poll is being deleted

  // Fetch all polls on component mount
  useEffect(() => {
    fetchAllPolls();
  }, []);

  /**
   * Fetches all polls from the database for admin overview
   *
   * This function retrieves all polls system-wide (not just user-owned polls)
   * and orders them by creation date for better management visibility.
   */
  const fetchAllPolls = async () => {
    const supabase = createClient();

    // Fetch all polls from database, ordered by newest first
    const { data, error } = await supabase
      .from("polls")
      .select("*")
      .order("created_at", { ascending: false });

    // Update state with fetched data
    if (!error && data) {
      setPolls(data);
    }
    setLoading(false); // Always clear loading state
  };

  /**
   * Handles administrative poll deletion
   *
   * This function:
   * - Sets loading state for the specific poll being deleted
   * - Calls the delete poll server action
   * - Updates local state to reflect the deletion
   * - Clears loading state when complete
   *
   * @param pollId - Unique identifier of the poll to delete
   */
  const handleDelete = async (pollId: string) => {
    // Set loading state for this specific poll
    setDeleteLoading(pollId);

    // Call server action to delete poll
    const result = await deletePoll(pollId);

    if (!result.error) {
      // Remove deleted poll from local state for immediate UI update
      setPolls(polls.filter((poll) => poll.id !== pollId));
    }

    // Clear loading state
    setDeleteLoading(null);
  };

  // Show loading state while fetching polls
  if (loading) {
    return <div className="p-6">Loading all polls...</div>;
  }

  return (
    <div className="p-6">
      {/* Admin dashboard header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <p className="text-gray-600 mt-2">
          View and manage all polls in the system.
        </p>
      </div>

      {/* Polls grid layout */}
      <div className="grid gap-4">
        {polls.map((poll) => (
          // Individual poll card with admin information
          <Card key={poll.id} className="border-l-4 border-l-blue-500">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  {/* Poll question as card title */}
                  <CardTitle className="text-lg">{poll.question}</CardTitle>
                  <CardDescription>
                    {/* Administrative metadata display */}
                    <div className="space-y-1 mt-2">
                      <div>
                        Poll ID:{" "}
                        <code className="bg-gray-100 px-2 py-1 rounded text-sm font-mono">
                          {poll.id}
                        </code>
                      </div>
                      <div>
                        Creator ID:{" "}
                        <code className="bg-gray-100 px-2 py-1 rounded text-sm font-mono">
                          {poll.user_id}
                        </code>
                      </div>
                      <div>
                        Created:{" "}
                        {new Date(poll.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </CardDescription>
                </div>
                {/* Administrative delete action */}
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDelete(poll.id)}
                  disabled={deleteLoading === poll.id}
                >
                  {deleteLoading === poll.id ? "Deleting..." : "Delete"}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {/* Poll options display for admin review */}
              <div className="mt-4">
                <h4 className="font-medium mb-2">Poll Options:</h4>
                <ul className="list-disc list-inside space-y-1">
                  {poll.options.map((option, index) => (
                    <li key={index} className="text-gray-700">
                      {option}
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        ))}

        {/* Empty state when no polls exist */}
        {polls.length === 0 && (
          <Card>
            <CardContent className="text-center py-8">
              <p className="text-gray-500">No polls found in the system.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
