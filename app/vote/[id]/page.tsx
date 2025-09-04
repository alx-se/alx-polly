import { getPollById } from '@/app/lib/actions/poll-actions';
import { notFound } from 'next/navigation';
import VotePoll from './VotePoll';

export const dynamic = 'force-dynamic';

export default async function VotePage({ params }: { params: { id: string } }) {
  // Get the poll data without checking ownership
  const { poll, error } = await getPollById(params.id, false);

  if (error || !poll) {
    notFound();
  }

  return (
    <div className="max-w-2xl mx-auto py-8 px-4">
      <h1 className="text-2xl font-bold mb-6">{poll.question}</h1>
      <VotePoll poll={poll} />
    </div>
  );
}