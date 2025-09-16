"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Comment } from "@/app/lib/types";
import { 
  createComment, 
  getCommentsByPoll, 
  updateComment, 
  deleteComment 
} from "@/app/lib/actions/comment-actions";
import { toast } from "sonner";

interface UseCommentsReturn {
  comments: Comment[];
  loading: boolean;
  submitting: boolean;
  error: string | null;
  addComment: (content: string) => Promise<void>;
  editComment: (commentId: string, content: string) => Promise<void>;
  removeComment: (commentId: string) => Promise<void>;
  refreshComments: () => Promise<void>;
}

/**
 * Custom hook for managing comment state and operations.
 * Handles loading, error states, and optimistic updates.
 * Why: Separates business logic from UI components following ALX Polly patterns.
 */
export function useComments(pollId: string): UseCommentsReturn {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load comments on mount and when pollId changes
  const refreshComments = useCallback(async () => {
    if (!pollId) return;
    
    setLoading(true);
    setError(null);
    try {
      const result = await getCommentsByPoll(pollId);
      if (result.error) {
        setError(result.error);
        toast.error(result.error);
      } else {
        setComments(result.comments);
        setError(null);
      }
    } catch (error) {
      const errorMessage = "Failed to load comments";
      setError(errorMessage);
      toast.error(errorMessage);
      console.error("Error loading comments:", error);
    } finally {
      setLoading(false);
    }
  }, [pollId]);

  useEffect(() => {
    refreshComments();
  }, [refreshComments]);

  // Add new comment
  const addComment = useCallback(async (content: string) => {
    if (!content.trim()) {
      toast.error("Comment cannot be empty");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("content", content);
      
      const result = await createComment(pollId, formData);
      
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Comment added successfully!");
        // Refresh comments to get the new comment with user data
        await refreshComments();
      }
    } catch (error) {
      toast.error("Failed to add comment");
      console.error("Error adding comment:", error);
    } finally {
      setSubmitting(false);
    }
  }, [pollId, refreshComments]);

  // Edit existing comment
  const editComment = useCallback(async (commentId: string, content: string) => {
    if (!content.trim()) {
      toast.error("Comment cannot be empty");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("content", content);
      
      const result = await updateComment(commentId, formData);
      
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Comment updated successfully!");
        // Optimistically update the comment in state
        setComments(prev => prev.map(comment => 
          comment.id === commentId 
            ? { ...comment, content, updated_at: new Date() }
            : comment
        ));
      }
    } catch (error) {
      toast.error("Failed to update comment");
      console.error("Error updating comment:", error);
    } finally {
      setSubmitting(false);
    }
  }, []);

  // Delete comment
  const removeComment = useCallback(async (commentId: string) => {
    setSubmitting(true);
    try {
      const result = await deleteComment(commentId);
      
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Comment deleted successfully!");
        // Optimistically remove the comment from state
        setComments(prev => prev.filter(comment => comment.id !== commentId));
      }
    } catch (error) {
      toast.error("Failed to delete comment");
      console.error("Error deleting comment:", error);
    } finally {
      setSubmitting(false);
    }
  }, []);

  return {
    comments,
    loading,
    submitting,
    addComment,
    editComment,
    removeComment,
    refreshComments
  };
}
