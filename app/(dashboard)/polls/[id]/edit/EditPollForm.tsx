"use client";

import { useState } from "react";
import { updatePoll } from "@/app/lib/actions/poll-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * Poll data structure for editing
 */
interface Poll {
  /** Unique identifier for the poll */
  id: string;
  /** The poll question/title */
  question: string;
  /** Array of poll option strings */
  options: string[];
  /** ID of the user who created the poll */
  user_id: string;
}

/**
 * Props for the EditPollForm component
 */
interface EditPollFormProps {
  /** Poll object to edit */
  poll: Poll;
}

/**
 * Edit Poll Form Component
 *
 * This component provides a form interface for editing existing polls with:
 * - Pre-populated form fields with current poll data
 * - Dynamic poll options management (add/remove/modify)
 * - Form validation and error handling
 * - Success feedback and automatic redirection
 * - Minimum requirement enforcement (question + 2 options)
 * - Controlled form inputs with real-time state updates
 *
 * The form maintains the existing poll structure while allowing modifications
 * and uses server actions for data persistence.
 *
 * @param poll - Poll object containing current data to edit
 *
 * @example
 * ```tsx
 * <EditPollForm poll={existingPollData} />
 * ```
 */
export default function EditPollForm({ poll }: EditPollFormProps) {
  // Form state management - initialize with existing poll data
  const [question, setQuestion] = useState(poll.question); // Poll question/title
  const [options, setOptions] = useState<string[]>(poll.options || []); // Array of poll options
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
   * Appends an empty string to the options array, allowing users to add
   * more options beyond the minimum two required.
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

        // Manually set form data since we're using controlled inputs
        formData.set("question", question);
        formData.delete("options"); // Clear any existing options
        options.forEach((opt) => formData.append("options", opt)); // Add current options

        // Submit poll update request to server action
        const res = await updatePoll(poll.id, formData);

        if (res?.error) {
          // Display server-side validation or update errors
          setError(res.error);
        } else {
          // Show success message and redirect to polls list
          setSuccess(true);
          setTimeout(() => {
            // Use window.location for full page reload to pick up updated data
            window.location.href = "/polls";
          }, 1200);
        }
      }}
      className="space-y-6"
    >
      {/* Poll question input section */}
      <div>
        <Label htmlFor="question">Poll Question</Label>
        <Input
          name="question"
          id="question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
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
              onChange={(e) => handleOptionChange(idx, e.target.value)}
              placeholder={`Option ${idx + 1}`}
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
          Poll updated! Redirecting...
        </div>
      )}

      {/* Form submission button */}
      <Button type="submit" className="w-full">
        Update Poll
      </Button>
    </form>
  );
}
