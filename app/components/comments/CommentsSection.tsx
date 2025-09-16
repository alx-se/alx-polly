"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useComments } from "../../(dashboard)/polls/[id]/useComments";
import { CommentCard } from "./CommentCard";
import { CommentForm } from "./CommentForm";

interface CommentsSectionProps {
  pollId: string;
}

export function CommentsSection({ pollId }: CommentsSectionProps) {
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const {
    comments,
    loading,
    submitting,
    addComment,
    editComment,
    removeComment,
  } = useComments(pollId);

  // Get current user
  useEffect(() => {
    const getCurrentUser = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUserId(user?.id || null);
    };
    
    getCurrentUser();
  }, []);

  if (loading) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5" />
            Comments
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center p-8">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageCircle className="w-5 h-5" />
          Comments ({comments.length})
        </CardTitle>
        <CardDescription>
          Share your thoughts about this poll
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Comment Form */}
        {currentUserId ? (
          <div className="border-b pb-4">
            <CommentForm
              onSubmit={addComment}
              submitting={submitting}
              placeholder="What do you think about this poll?"
            />
          </div>
        ) : (
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-center">
            <p className="text-sm text-slate-600 mb-2">
              Please log in to join the discussion
            </p>
            <a 
              href="/login" 
              className="text-blue-600 hover:text-blue-700 text-sm font-medium"
            >
              Sign in to comment
            </a>
          </div>
        )}

        {/* Comments List */}
        <div className="space-y-3">
          {comments.length > 0 ? (
            comments.map((comment) => (
              <CommentCard
                key={comment.id}
                comment={comment}
                currentUserId={currentUserId}
                onEdit={editComment}
                onDelete={removeComment}
                submitting={submitting}
              />
            ))
          ) : (
            <div className="text-center py-8">
              <MessageCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="font-medium text-slate-600 mb-2">
                No comments yet
              </h3>
              <p className="text-sm text-slate-500">
                Be the first to share your thoughts!
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
