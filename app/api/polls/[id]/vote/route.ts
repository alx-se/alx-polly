
import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

// POST /api/polls/[id]/vote - Submit a vote
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = await createClient();
  const pollId = params.id;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Note: Anonymous voting is allowed as per the original server action.
  // To require authentication, uncomment the following lines:
  // if (!user) {
  //   return NextResponse.json({ error: "You must be logged in to vote." }, { status: 401 });
  // }

  const { option_index } = await request.json();

  if (typeof option_index !== 'number') {
      return NextResponse.json({ error: "An 'option_index' (number) is required." }, { status: 400 });
  }

  const { error } = await supabase.from("votes").insert([
    {
      poll_id: pollId,
      user_id: user?.id ?? null,
      option_index: option_index,
    },
  ]);

  if (error) {
    // Could be a foreign key constraint violation if pollId is invalid
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ message: "Vote recorded successfully" }, { status: 201 });
}
