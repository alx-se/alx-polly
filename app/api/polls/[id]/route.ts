
import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

// GET /api/polls/[id] - Retrieve a poll by ID
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = await createClient();
  const { id } = params;

  const { data, error } = await supabase
    .from("polls")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    return NextResponse.json({ poll: null, error: "Poll not found." }, { status: 404 });
  }

  return NextResponse.json({ poll: data }, { status: 200 });
}

// PUT /api/polls/[id] - Update a poll
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = await createClient();
  const { id } = params;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "You must be logged in to update a poll." }, { status: 401 });
  }

  const { question, options } = await request.json();

  if (!question || !Array.isArray(options) || options.length < 2) {
    return NextResponse.json({ error: "Please provide a question and at least two options." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("polls")
    .update({ question, options })
    .eq("id", id)
    .eq("user_id", user.id) // Ensure user owns the poll
    .select()
    .single();

  if (error) {
    // Could be a not found error or a legitimate server error
    return NextResponse.json({ error: "Failed to update poll. Ensure you are the owner." }, { status: 500 });
  }

  return NextResponse.json(data, { status: 200 });
}

// DELETE /api/polls/[id] - Delete a poll
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = await createClient();
  const { id } = params;

    const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "You must be logged in to delete a poll." }, { status: 401 });
  }


  // Optional: First, verify the user owns the poll before deleting.
  // The server action didn't do this, relying on UI-level authorization, but it's good practice for APIs.
  const { data: pollData, error: pollError } = await supabase.from("polls").select('user_id').eq('id', id).single();

  if (pollError || pollData.user_id !== user.id) {
      return NextResponse.json({ error: "Poll not found or you do not have permission to delete it." }, { status: 404 });
  }

  const { error } = await supabase.from("polls").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return new NextResponse(null, { status: 204 }); // No Content
}
