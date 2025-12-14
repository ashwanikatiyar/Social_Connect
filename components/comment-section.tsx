'use client'

import { useState, useTransition } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { addComment, deleteComment } from '@/app/actions'
import { Trash2 } from 'lucide-react'
import Link from 'next/link'

interface Comment {
  id: string
  content: string
  created_at: string
  user_id: string
  user: {
    username: string
    full_name: string
    avatar_url?: string | null
  }
}

interface CommentSectionProps {
  postId: string
  comments: Comment[]
  currentUserId?: string
}

export function CommentSection({ postId, comments, currentUserId }: CommentSectionProps) {
  const [content, setContent] = useState('')
  const [isPending, startTransition] = useTransition()

  const handleSubmit = (formData: FormData) => {
    startTransition(async () => {
      await addComment(formData)
      setContent('')
    })
  }

  const handleDelete = (commentId: string) => {
    if (confirm('Are you sure you want to delete this comment?')) {
      startTransition(async () => {
        await deleteComment(commentId, postId)
      })
    }
  }

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold">Comments</h3>
      
      {currentUserId && (
        <form action={handleSubmit} className="flex gap-3">
          <div className="flex-1">
            <input
              type="hidden"
              name="postId"
              value={postId}
            />
            <input
              type="text"
              name="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write a comment..."
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              required
            />
          </div>
          <Button type="submit" disabled={!content || isPending}>
            Post
          </Button>
        </form>
      )}

      <div className="space-y-4">
        {comments.map((comment) => (
          <div key={comment.id} className="flex gap-3">
            <Link href={`/profile/${comment.user.username}`}>
              <Avatar className="w-8 h-8">
                <AvatarImage src={comment.user.avatar_url || ''} />
                <AvatarFallback>{comment.user.username[0].toUpperCase()}</AvatarFallback>
              </Avatar>
            </Link>
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Link href={`/profile/${comment.user.username}`} className="font-semibold text-sm hover:underline">
                    {comment.user.full_name}
                  </Link>
                  <span className="text-muted-foreground text-xs">
                    {new Date(comment.created_at).toLocaleDateString()}
                  </span>
                </div>
                {currentUserId === comment.user_id && (
                  <button
                    onClick={() => handleDelete(comment.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <p className="text-sm text-foreground">{comment.content}</p>
            </div>
          </div>
        ))}
        {comments.length === 0 && (
          <p className="text-muted-foreground text-sm">No comments yet.</p>
        )}
      </div>
    </div>
  )
}
