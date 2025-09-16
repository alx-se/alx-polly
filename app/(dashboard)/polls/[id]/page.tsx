import { getPollById } from "@/app/lib/actions/poll-actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { notFound } from "next/navigation";
import { VoteSection } from "./VoteSection";
import { CommentsSection } from "@/app/components/comments/CommentsSection";

export default async function PollDetailPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const pollId = Array.isArray(params.id) ? params.id[0] : params.id;

  if (!pollId) {
    notFound();
  }
  const { poll, error } = await getPollById(pollId);

  if (error || !poll) {
    notFound();
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Link href="/polls" className="text-blue-600 hover:underline">
          &larr; Back to Polls
        </Link>
        <div className="flex space-x-2">
          <Button variant="outline" asChild>
            <Link href={`/polls/${poll.id}/edit`}>Edit Poll</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href={`/polls/${poll.id}/results`}>View Results</Link>
          </Button>
          <Button variant="outline" className="text-red-500 hover:text-red-700">
            Delete
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{poll.question}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <VoteSection poll={poll} />
        </CardContent>
        <CardFooter className="text-sm text-slate-500 flex justify-between">
          <span>Created at {new Date(poll.created_at).toLocaleDateString()}</span>
        </CardFooter>
      </Card>

      {/* Comments Section */}
      <CommentsSection pollId={poll.id} />

      <div className="pt-4">
        <h2 className="text-xl font-semibold mb-4">Share this poll</h2>
        <div className="flex space-x-2">
          <Button variant="outline" className="flex-1">
            Copy Link
          </Button>
          <Button variant="outline" className="flex-1">
            Share on Twitter
          </Button>
        </div>
      </div>
    </div>
  );
}
