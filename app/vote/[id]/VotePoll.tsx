"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { submitVote } from "@/app/lib/actions/poll-actions";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface Option {
  id: string;
  text: string;
  votes: number;
}

interface Poll {
  id: string;
  question: string;
  options: Option[];
  user_id: string;
  created_at: string;
}

interface VotePollProps {
  poll: Poll;
}

export default function VotePoll({ poll }: VotePollProps) {
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasVoted, setHasVoted] = useState(false);
  const [results, setResults] = useState<Option[]>([]);
  const router = useRouter();

  const handleSubmit = async () => {
    if (selectedOption === null) {
      toast.error("Please select an option");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await submitVote(poll.id, selectedOption);

      if (result.error) {
        if (result.error === "Authentication required") {
          // Redirect to login with return URL
          const returnUrl = encodeURIComponent(`/vote/${poll.id}`);
          router.push(`/login?redirect=${returnUrl}`);
          return;
        }
        toast.error(result.error);
      } else {
        setHasVoted(true);
        setResults(result.options);
        toast.success("Vote submitted successfully!");
      }
    } catch (error) {
      toast.error("An error occurred while submitting your vote");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPercentage = (votes: number) => {
    const totalVotes = results.reduce((sum, option) => sum + option.votes, 0);
    if (totalVotes === 0) return 0;
    return Math.round((votes / totalVotes) * 100);
  };

  return (
    <Card>
      <CardContent className="pt-6">
        {!hasVoted ? (
          <RadioGroup
            value={selectedOption?.toString()}
            onValueChange={(value) => setSelectedOption(parseInt(value))}
            className="space-y-3"
          >
            {poll.options.map((option, index) => (
              <div
                key={option.id}
                className="flex items-center space-x-2 border p-3 rounded-md hover:bg-slate-50"
              >
                <RadioGroupItem value={index.toString()} id={option.id} />
                <Label htmlFor={option.id} className="flex-grow cursor-pointer">
                  {option.text}
                </Label>
              </div>
            ))}
          </RadioGroup>
        ) : (
          <div className="space-y-4">
            <h3 className="font-medium">Results:</h3>
            {results.map((option) => (
              <div key={option.id} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span>{option.text}</span>
                  <span>
                    {getPercentage(option.votes)}% ({option.votes} votes)
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5">
                  <div
                    className="bg-blue-600 h-2.5 rounded-full"
                    style={{ width: `${getPercentage(option.votes)}%` }}
                  ></div>
                </div>
              </div>
            ))}
            <div className="text-sm text-slate-500 pt-2">
              Total votes: {results.reduce((sum, option) => sum + option.votes, 0)}
            </div>
          </div>
        )}
      </CardContent>
      {!hasVoted && (
        <CardFooter>
          <Button
            onClick={handleSubmit}
            disabled={selectedOption === null || isSubmitting}
            className="w-full"
          >
            {isSubmitting ? "Submitting..." : "Submit Vote"}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}