"use client";

import { useState } from "react";
import { createPoll } from "@/app/lib/actions/poll-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * Poll Creation Form Component
 *
 * This component provides a dynamic form interface for creating new polls with:
 * - Poll question input field
 * - Dynamic poll options management (add/remove)
 * - Form validation and error handling
 * - Success feedback and automatic redirection
 * - Minimum requirement enforcement (question + 2 options)
 *
 * The form uses server actions for submission and provides real-time feedback
 * to users during the creation process.
 *
 * @example
 * ```tsx
 * <PollCreateForm />
 * ```
 */
export default function PollCreateForm() {
  // Poll options state - starts with two empty options (minimum required)
  const [options, setOptions] = useState(["", ""]);

  // Form state management
  const [error, setError] = useState<string | null>(null); // Server-side error messages
  const [success, setSuccess] = useState(false); // Success state for user feedback

  /**
   * Updates a specific poll option at the given index
   *
   * This function immutably updates the options array, replacing the value
   * at the specified index while preserving all other options.
   *
   * @param idx - Zero-based index of the option to update
   * @param value - New value for the option
   */
  const handleOptionChange = (idx: number, value: string) => {
    setOptions((opts) => opts.map((opt, i) => (i === idx ? value : opt)));
  };

  /**
   * Adds a new empty option to the poll
   *
   * Appends an empty string to the options array, allowing users to create
   * polls with more than the minimum two options.
   */
  const addOption = () => setOptions((opts) => [...opts, ""]);

  /**
   * Removes a poll option at the specified index
   *
   * Only allows removal if there are more than 2 options (maintains minimum requirement).
   * Uses filter to create a new array without the specified index.
   *
   * @param idx - Zero-based index of the option to remove
   */
  const removeOption = (idx: number) => {
    // Prevent removal if only minimum options remain
    if (options.length > 2) {
      setOptions((opts) => opts.filter((_, i) => i !== idx));
    }
  };

  return (
    <form
      action={async (formData) => {
        // Reset form state before submission
        setError(null);
        setSuccess(false);

        // Submit poll creation request to server action
        const res = await createPoll(formData);

        if (res?.error) {
          // Display server-side validation or creation errors
          setError(res.error);
        } else {
          // Show success message and redirect to polls list
          setSuccess(true);
          setTimeout(() => {
            // Use window.location for full page reload to pick up new session state
            window.location.href = "/polls";
          }, 1200);
        }
      }}
      className="space-y-6 max-w-md mx-auto"
    >
      {/* Poll question input section */}
      <div>
        <Label htmlFor="question">Poll Question</Label>
        <Input
          name="question"
          id="question"
          placeholder="Enter your poll question..."
          required
        />
      </div>

      {/* Dynamic poll options section */}
      <div>
        <Label>Options</Label>
        {options.map((opt, idx) => (
          <div key={idx} className="flex items-center gap-2 mb-2">
            {/* Individual option input */}
            <Input
              name="options" // Multiple inputs with same name create an array in FormData
              value={opt}
              placeholder={`Option ${idx + 1}`}
              onChange={(e) => handleOptionChange(idx, e.target.value)}
              required
            />
            {/* Remove button - only shown when more than minimum options exist */}
            {options.length > 2 && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => removeOption(idx)}
                title="Remove this option"
              >
                Remove
              </Button>
            )}
          </div>
        ))}
        {/* Add new option button */}
        <Button
          type="button"
          onClick={addOption}
          variant="secondary"
          className="mt-2"
        >
          Add Option
        </Button>
      </div>

      {/* Error message display */}
      {error && (
        <div className="text-red-500 text-sm bg-red-50 p-3 rounded-md border border-red-200">
          {error}
        </div>
      )}

      {/* Success message display */}
      {success && (
        <div className="text-green-600 text-sm bg-green-50 p-3 rounded-md border border-green-200">
          Poll created! Redirecting...
        </div>
      )}

      {/* Form submission button */}
      <Button type="submit" className="w-full">
        Create Poll
      </Button>
    </form>
  );
}
