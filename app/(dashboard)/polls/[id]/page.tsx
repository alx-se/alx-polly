"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/**
 * Mock poll data structure for demonstration
 * In production, this would be fetched from the database based on the poll ID
 */
const mockPoll = {
  id: "1",
  title: "Favorite Programming Language",
  description: "What programming language do you prefer to use?",
  options: [
    { id: "1", text: "JavaScript", votes: 15 },
    { id: "2", text: "Python", votes: 12 },
    { id: "3", text: "Java", votes: 8 },
    { id: "4", text: "C#", votes: 5 },
    { id: "5", text: "Go", votes: 2 },
  ],
  totalVotes: 42,
  createdAt: "2023-10-15T00:00:00.000Z", // ISO string
  createdBy: "John Doe",
};

/**
 * Poll Detail Page Component
 *
 * This component handles the complete voting experience for a specific poll:
 * - Displays poll question and options before voting
 * - Manages voting state and user interactions
 * - Shows real-time results after voting
 * - Provides poll management actions for owners
 *
 * @param params - Route parameters containing the poll ID
 * @param params.id - Unique identifier for the poll to display
 *
 * @example
 * // Accessed via route: /polls/123
 * // Where 123 is the poll ID
 */
export default function PollDetailPage({ params }: { params: { id: string } }) {
  // Voting state management
  const [selectedOption, setSelectedOption] = useState<string | null>(null); // Currently selected option ID
  const [hasVoted, setHasVoted] = useState(false); // Whether user has submitted their vote
  const [isSubmitting, setIsSubmitting] = useState(false); // Loading state during vote submission

  // TODO: Replace with actual API call - getPollById(params.id)
  const poll = mockPoll;

  // Calculate total votes across all options for percentage calculations
  const totalVotes = poll.options.reduce(
    (sum, option) => sum + option.votes,
    0,
  );

  /**
   * Handles vote submission for the selected option
   *
   * This function:
   * - Validates that an option is selected
   * - Sets loading state during submission
   * - Calls the vote submission API
   * - Updates UI state to show results
   *
   * In production, this would call submitVote(pollId, optionIndex)
   */
  const handleVote = () => {
    // Prevent submission if no option is selected
    if (!selectedOption) return;

    // Set loading state to prevent double submissions
    setIsSubmitting(true);

    // TODO: Replace with actual API call
    // const result = await submitVote(poll.id, selectedOptionIndex);
    // Simulate API call delay
    setTimeout(() => {
      setHasVoted(true); // Switch to results view
      setIsSubmitting(false); // Clear loading state
    }, 1000);
  };

  /**
   * Calculates the percentage of votes for a specific option
   *
   * @param votes - Number of votes for this option
   * @returns Percentage as a rounded integer (0-100)
   */
  const getPercentage = (votes: number) => {
    // Prevent division by zero
    if (totalVotes === 0) return 0;
    // Return rounded percentage for clean display
    return Math.round((votes / totalVotes) * 100);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Navigation and poll management controls */}
      <div className="flex items-center justify-between">
        {/* Back navigation link */}
        <Link href="/polls" className="text-blue-600 hover:underline">
          &larr; Back to Polls
        </Link>
        {/* Poll management actions (edit/delete) */}
        <div className="flex space-x-2">
          <Button variant="outline" asChild>
            <Link href={`/polls/${params.id}/edit`}>Edit Poll</Link>
          </Button>
          <Button variant="outline" className="text-red-500 hover:text-red-700">
            Delete
          </Button>
        </div>
      </div>

      {/* Main poll card containing question, voting interface, or results */}
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{poll.title}</CardTitle>
          <CardDescription>{poll.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Conditional rendering: voting interface vs results */}
          {!hasVoted ? (
            // Pre-voting: Show selectable options and vote button
            <div className="space-y-3">
              {poll.options.map((option) => (
                <div
                  key={option.id}
                  className={`p-3 border rounded-md cursor-pointer transition-colors ${
                    selectedOption === option.id
                      ? "border-blue-500 bg-blue-50" // Highlight selected option
                      : "hover:bg-slate-50" // Hover effect for unselected options
                  }`}
                  onClick={() => setSelectedOption(option.id)} // Select option on click
                >
                  {option.text}
                </div>
              ))}
              {/* Vote submission button */}
              <Button
                onClick={handleVote}
                disabled={!selectedOption || isSubmitting} // Disabled if no selection or submitting
                className="mt-4"
              >
                {isSubmitting ? "Submitting..." : "Submit Vote"}
              </Button>
            </div>
          ) : (
            // Post-voting: Show results with vote counts and percentages
            <div className="space-y-4">
              <h3 className="font-medium">Results:</h3>
              {poll.options.map((option) => (
                <div key={option.id} className="space-y-1">
                  {/* Option name and vote statistics */}
                  <div className="flex justify-between text-sm">
                    <span>{option.text}</span>
                    <span>
                      {getPercentage(option.votes)}% ({option.votes} votes)
                    </span>
                  </div>
                  {/* Visual progress bar showing vote percentage */}
                  <div className="w-full bg-slate-100 rounded-full h-2.5">
                    <div
                      className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
                      style={{ width: `${getPercentage(option.votes)}%` }}
                    ></div>
                  </div>
                </div>
              ))}
              {/* Total vote count summary */}
              <div className="text-sm text-slate-500 pt-2">
                Total votes: {totalVotes}
              </div>
            </div>
          )}
        </CardContent>
        {/* Poll metadata footer */}
        <CardFooter className="text-sm text-slate-500 flex justify-between">
          <span>Created by {poll.createdBy}</span>
          <span>
            Created on {new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(poll.createdAt))}
          </span>
        </CardFooter>
      </Card>

      {/* Poll sharing section */}
      <div className="pt-4">
        <h2 className="text-xl font-semibold mb-4">Share this poll</h2>
        <div className="flex space-x-2">
          {/* Copy poll link to clipboard */}
          <Button variant="outline" className="flex-1">
            Copy Link
          </Button>
          {/* Share on social media */}
          <Button variant="outline" className="flex-1">
            Share on Twitter
          </Button>
        </div>
      </div>
    </div>
  );
}
