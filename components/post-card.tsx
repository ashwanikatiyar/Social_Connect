import Link from 'next/link'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { MessageCircle, Share2 } from 'lucide-react'
import { LikeButton } from '@/components/like-button'

interface PostProps {
  post: {
    id: string
    content: string
    image_url?: string | null
    created_at: string
    author: {
      username: string
      full_name: string
      avatar_url?: string | null
    }
    like_count: number
    comment_count: number
    category?: string
    // We need to know if the current user liked the post.
    // For now, we might need to fetch this or pass it down.
    // In a real app, we'd join with a 'likes' table or check existence.
    // For simplicity in this step, we'll assume false or need to fetch it.
    // A better approach is to fetch 'is_liked' from the query.
  }
  currentUserId?: string
  isLiked?: boolean // Passed from parent
}

export function PostCard({ post, isLiked = false }: PostProps) {
  return (
    <div className="rounded-xl glass-card p-5 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1">
      <div className="flex gap-3">
        <Link href={`/profile/${post.author.username}`}>
          <Avatar>
            <AvatarImage src={post.author.avatar_url || ''} alt={post.author.username} />
            <AvatarFallback>{post.author.username[0].toUpperCase()}</AvatarFallback>
          </Avatar>
        </Link>
        <div className="flex-1 space-y-1">
          <div className="flex items-center gap-2">
            <Link href={`/profile/${post.author.username}`} className="font-semibold hover:underline">
              {post.author.full_name}
            </Link>
            <span className="text-muted-foreground text-sm">@{post.author.username}</span>
            <span className="text-muted-foreground text-sm">·</span>
            <span className="text-muted-foreground text-sm">
              {new Date(post.created_at).toLocaleDateString()}
            </span>
            {post.category && post.category !== 'general' && (
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary capitalize">
                {post.category}
              </span>
            )}
          </div>
          <Link href={`/post/${post.id}`} className="block group">
            <p className="text-foreground whitespace-pre-wrap break-words group-hover:text-foreground/90">{post.content}</p>
            {post.image_url && (
              <div className="mt-3 rounded-lg overflow-hidden border border-border/50 bg-black/5">
                <img 
                  src={post.image_url} 
                  alt="Post content" 
                  className="w-full h-auto object-cover max-h-[500px]" 
                  loading="lazy"
                />
              </div>
            )}
          </Link>
          <div className="flex items-center gap-6 mt-3 text-muted-foreground">
            <LikeButton 
              postId={post.id} 
              isLiked={isLiked} 
              likeCount={post.like_count} 
            />
            <Button variant="ghost" size="sm" className="gap-2 px-0 hover:text-blue-500" asChild>
              <Link href={`/post/${post.id}`}>
                <MessageCircle className="w-4 h-4" />
                <span>{post.comment_count}</span>
              </Link>
            </Button>
            <Button variant="ghost" size="sm" className="px-0 hover:text-green-500">
              <Share2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
