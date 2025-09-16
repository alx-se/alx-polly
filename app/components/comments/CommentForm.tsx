"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Send, X } from "lucide-react";

interface CommentFormProps {
  onSubmit: (content: string) => Promise<void>;
  onCancel?: () => void;
  placeholder?: string;
  submitLabel?: string;
  initialValue?: string;
  submitting?: boolean;
}

export function CommentForm({
  onSubmit,
  onCancel,
  placeholder = "Add a comment...",
  submitLabel = "Post",
  initialValue = "",
  submitting = false,
}: CommentFormProps) {
  const [content, setContent] = useState(initialValue);
  const [isFocused, setIsFocused] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || submitting) return;
    
    await onSubmit(content.trim());
    setContent("");
    setIsFocused(false);
  };

  const handleCancel = () => {
    setContent(initialValue);
    setIsFocused(false);
    onCancel?.();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="comment" className="sr-only">
          Comment
        </Label>
        <div className="relative">
          <Input
            id="comment"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onFocus={() => setIsFocused(true)}
            placeholder={placeholder}
            className="pr-12 resize-none"
            maxLength={500}
            disabled={submitting}
            aria-describedby="comment-limit"
          />
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-xs text-slate-400">
            {content.length}/500
          </div>
        </div>
        <div id="comment-limit" className="sr-only">
          Character limit: 500
        </div>
      </div>

      {(isFocused || initialValue) && (
        <div className="flex items-center gap-2">
          <Button
            type="submit"
            size="sm"
            disabled={!content.trim() || submitting}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {submitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Posting...
              </>
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                {submitLabel}
              </>
            )}
          </Button>
          
          {onCancel && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCancel}
              disabled={submitting}
            >
              <X className="w-4 h-4 mr-2" />
              Cancel
            </Button>
          )}
        </div>
      )}
    </form>
  );
}
