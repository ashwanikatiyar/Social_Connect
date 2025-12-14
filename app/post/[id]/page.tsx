import { createClient } from '@/utils/supabase/server'
import { notFound } from 'next/navigation'
import { PostCard } from '@/components/post-card'
import { CommentSection } from '@/components/comment-section'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: post } = await supabase
    .from('posts')
    .select(`
      *,
      author:profiles!posts_author_id_fkey(username, full_name, avatar_url)
    `)
    .eq('id', id)
    .single()

  if (!post) {
    notFound()
  }

  // Fetch comments
  const { data: comments } = await supabase
    .from('comments')
    .select(`
      *,
      user:profiles(username, full_name, avatar_url)
    `)
    .eq('post_id', id)
    .order('created_at', { ascending: true })

  // Check if current user liked the post
  let isLiked = false
  if (user) {
    const { data: like } = await supabase
      .from('likes')
      .select('post_id')
      .eq('post_id', id)
      .eq('user_id', user.id)
      .single()
    
    if (like) isLiked = true
  }

  return (
    <div className="max-w-2xl mx-auto min-h-screen bg-background border-x border-border">
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b border-border p-4 flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/">
            <ArrowLeft className="w-5 h-5" />
          </Link>
        </Button>
        <h1 className="text-xl font-bold">Post</h1>
      </div>

      <PostCard post={post} isLiked={isLiked} currentUserId={user?.id} />

      <div className="p-4 border-t border-border">
        <CommentSection 
          postId={post.id} 
          comments={comments || []} 
          currentUserId={user?.id} 
        />
      </div>
    </div>
  )
}
