# Comments Feature - Database Setup

## Database Schema

### Comments Table

Create the `comments` table in your Supabase project:

```sql
-- Create comments table
CREATE TABLE IF NOT EXISTS comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (length(content) > 0 AND length(content) <= 500),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_comments_poll_id ON comments(poll_id);
CREATE INDEX IF NOT EXISTS idx_comments_user_id ON comments(user_id);
CREATE INDEX IF NOT EXISTS idx_comments_created_at ON comments(created_at DESC);

-- Create unique constraint to prevent duplicate comments (optional)
-- Uncomment if you want to prevent users from posting identical content
-- CREATE UNIQUE INDEX IF NOT EXISTS idx_comments_unique_content 
-- ON comments(poll_id, user_id, content);
```

### Row Level Security (RLS) Policies

Apply these RLS policies for secure comment access:

```sql
-- Enable RLS on comments table
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can read comments
CREATE POLICY "comments_select_policy" ON comments
  FOR SELECT USING (true);

-- Policy: Authenticated users can insert comments
CREATE POLICY "comments_insert_policy" ON comments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Policy: Users can update their own comments within 15 minutes
CREATE POLICY "comments_update_policy" ON comments
  FOR UPDATE USING (
    auth.uid() = user_id 
    AND created_at > NOW() - INTERVAL '15 minutes'
  );

-- Policy: Users can delete their own comments within 15 minutes
CREATE POLICY "comments_delete_policy" ON comments
  FOR DELETE USING (
    auth.uid() = user_id 
    AND created_at > NOW() - INTERVAL '15 minutes'
  );
```

### Optional Enhancements

#### 1. Rate Limiting Table (Advanced)

For more sophisticated rate limiting:

```sql
-- Create rate limiting table
CREATE TABLE IF NOT EXISTS user_activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_activity_log_user_time 
ON user_activity_log(user_id, created_at DESC);
```

#### 2. Comment Reactions (Future Enhancement)

```sql
-- Create comment reactions table
CREATE TABLE IF NOT EXISTS comment_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id UUID NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reaction_type TEXT NOT NULL CHECK (reaction_type IN ('like', 'dislike')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(comment_id, user_id)
);
```

## Setup Instructions

1. **Access your Supabase project**:
   - Go to https://app.supabase.com
   - Select your ALX Polly project
   - Navigate to "SQL Editor"

2. **Create the comments table**:
   - Copy and paste the comments table SQL above
   - Click "Run" to execute

3. **Set up RLS policies**:
   - Copy and paste the RLS policies SQL above
   - Click "Run" to execute

4. **Verify the setup**:
   - Go to "Database" → "Tables"
   - Confirm the `comments` table exists with proper columns
   - Check "Authentication" → "Policies" to verify RLS policies are active

## Testing the Feature

After setting up the database:

1. **Start the development server**:
   ```bash
   npm run dev
   ```

2. **Test comment functionality**:
   - Navigate to any poll detail page
   - Log in if not already authenticated
   - Try adding a comment
   - Test editing/deleting within 15 minutes
   - Verify rate limiting (try posting more than 5 comments rapidly)

## Security Features Implemented

- ✅ **Authentication required** for all comment operations
- ✅ **Input validation** with 500 character limit
- ✅ **Rate limiting** (5 comments per minute)
- ✅ **Ownership verification** for edit/delete operations
- ✅ **Time-based edit window** (15 minutes)
- ✅ **SQL injection protection** via parameterized queries
- ✅ **XSS prevention** through proper React escaping
- ✅ **Database constraints** for data integrity

## Files Modified/Created

### New Files:
- `app/lib/actions/comment-actions.ts` - Server actions for comments
- `app/lib/types/index.ts` - Added Comment interface
- `app/components/comments/CommentsSection.tsx` - Main comments component
- `app/components/comments/CommentCard.tsx` - Individual comment display
- `app/components/comments/CommentForm.tsx` - Comment input form
- `app/(dashboard)/polls/[id]/useComments.ts` - Custom hook for state management

### Modified Files:
- `app/(dashboard)/polls/[id]/page.tsx` - Added comments section integration

This implementation follows all the security patterns established in ALX Polly and provides a robust commenting system for enhanced user engagement.
