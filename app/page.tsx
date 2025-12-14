import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { CreatePost } from '@/components/create-post'
import { PostCard } from '@/components/post-card'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Sidebar } from '@/components/sidebar'

export default async function Home() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background text-foreground p-4">
        <h1 className="text-4xl font-bold mb-4">Welcome to SocialConnect</h1>
        <p className="text-xl mb-8 text-center max-w-md text-muted-foreground">
          Connect with friends, share your moments, and discover new content.
        </p>
        <div className="flex gap-4">
          <Button asChild size="lg">
            <Link href="/login">Log In</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/register">Sign Up</Link>
          </Button>
        </div>
      </div>
    )
  }

  // Fetch current user profile for CreatePost
  const { data: currentUserProfile } = await supabase
    .from('profiles')
    .select('username, full_name, avatar_url')
    .eq('id', user.id)
    .single()

  // Fetch feed
  const { data: posts } = await supabase
    .from('posts')
    .select(`
      *,
      author:profiles!posts_author_id_fkey(username, full_name, avatar_url)
    `)
    .order('created_at', { ascending: false })

  // Fetch user likes to determine isLiked status
  const { data: userLikes, error: likesError } = await supabase
    .from('likes')
    .select('post_id')
    .eq('user_id', user.id)

  if (likesError) {
    console.error('Error fetching likes:', likesError)
  }

  const likedPostIds = new Set(userLikes?.map((like) => like.post_id))

 
  return (
    <div className="container mx-auto min-h-screen p-4">
      <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-8 max-w-6xl mx-auto">
        <Sidebar username={currentUserProfile?.username} />
        
        <main className="flex flex-col gap-6">
          {/* Mobile Header */}
          <header className="md:hidden sticky top-0 z-10 glass-card rounded-xl p-4 flex justify-between items-center mb-4">
            <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">SocialConnect</h1>
            <Link href={`/profile/${currentUserProfile?.username}`}>
              <Button variant="ghost" size="sm">
                My Profile
              </Button>
            </Link>
          </header>

          <div className="animate-fade-in-up">
            <div className="mb-6">
              <h2 className="text-2xl font-bold mb-1">Home</h2>
              <p className="text-muted-foreground">Welcome back, {currentUserProfile?.full_name || currentUserProfile?.username}</p>
            </div>

            <CreatePost user={currentUserProfile!} />

            <div className="flex flex-col gap-6">
              {posts?.map((post) => (
                <PostCard 
                  key={post.id} 
                  post={post} 
                  isLiked={likedPostIds.has(post.id)} 
                  currentUserId={user.id}
                />
              ))}
              {posts?.length === 0 && (
                <div className="p-12 text-center glass-card rounded-xl text-muted-foreground">
                  No posts yet. Be the first to post!
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
