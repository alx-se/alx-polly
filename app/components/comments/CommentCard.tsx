"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreVertical, Edit, Trash2 } from "lucide-react";
import { Comment } from "@/app/lib/types";
import { CommentForm } from "./CommentForm";

interface CommentCardProps {
  comment: Comment;
  currentUserId?: string | null;
  onEdit: (commentId: string, content: string) => Promise<void>;
  onDelete: (commentId: string) => Promise<void>;
  submitting: boolean;
}

export function CommentCard({ 
  comment, 
  currentUserId, 
  onEdit, 
  onDelete, 
  submitting 
}: CommentCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const isOwner = currentUserId === comment.user_id;
  
  // Check if comment is within 15-minute edit window
  const commentAge = Date.now() - new Date(comment.created_at).getTime();
  const canEdit = isOwner && commentAge < (15 * 60 * 1000);

  const handleEdit = async (content: string) => {
    await onEdit(comment.id, content);
    setIsEditing(false);
  };

  const handleDelete = async () => {
    if (confirm("Are you sure you want to delete this comment?")) {
      await onDelete(comment.id);
    }
  };

  const formatDate = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString();
  };

  const displayName = comment.user?.name || comment.user?.email || "Anonymous";

  return (
    <Card className="border-l-4 border-l-blue-100">
      <CardContent className="pt-4">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3 flex-1">
            <Avatar className="w-8 h-8 bg-blue-100 flex items-center justify-center">
              <span className="text-xs font-medium text-blue-600">
                {displayName.charAt(0).toUpperCase()}
              </span>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-medium text-sm text-slate-700">
                  {displayName}
                </span>
                <span className="text-xs text-slate-400">
                  {formatDate(comment.created_at)}
                </span>
                {comment.updated_at > comment.created_at && (
                  <span className="text-xs text-slate-400">(edited)</span>
                )}
              </div>
              
              {isEditing ? (
                <CommentForm
                  initialValue={comment.content}
                  placeholder="Edit your comment..."
                  onSubmit={handleEdit}
                  onCancel={() => setIsEditing(false)}
                  submitting={submitting}
                  submitLabel="Save"
                />
              ) : (
                <p className="text-sm text-slate-600 whitespace-pre-wrap break-words">
                  {comment.content}
                </p>
              )}
            </div>
          </div>

          {canEdit && !isEditing && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 text-slate-400 hover:text-slate-600"
                >
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-32">
                <DropdownMenuItem 
                  onClick={() => setIsEditing(true)}
                  className="cursor-pointer"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={handleDelete}
                  className="cursor-pointer text-red-600 hover:text-red-700"
                  disabled={submitting}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
