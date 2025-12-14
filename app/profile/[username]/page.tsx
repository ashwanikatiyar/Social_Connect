import { createClient } from '@/utils/supabase/server'
import { notFound, redirect } from 'next/navigation'
import { ProfileHeader } from '@/components/profile-header'
import { PostCard } from '@/components/post-card'

import { Sidebar } from '@/components/sidebar'

export default async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params
  const decodedUsername = decodeURIComponent(username)
  const supabase = await createClient()

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('username', decodedUsername)
    .single()

  if (!profile) {
    notFound()
  }

  const { data: { user } } = await supabase.auth.getUser()
  const isOwnProfile = user?.id === profile.id

  // Fetch current user profile for Sidebar
  let currentUserProfile = null
  if (user) {
    const { data } = await supabase
      .from('profiles')
      .select('username')
      .eq('id', user.id)
      .single()
    currentUserProfile = data
  }

  // Fetch posts
  const { data: posts } = await supabase
    .from('posts')
    .select(`
      *,
      author:profiles!posts_author_id_fkey(username, full_name, avatar_url)
    `)
    .eq('author_id', profile.id)
    .order('created_at', { ascending: false })

  // Fetch stats
  const { count: followersCount } = await supabase
    .from('follows')
    .select('*', { count: 'exact', head: true })
    .eq('following_id', profile.id)

  const { count: followingCount } = await supabase
    .from('follows')
    .select('*', { count: 'exact', head: true })
    .eq('follower_id', profile.id)

  const stats = {
    followers: followersCount || 0,
    following: followingCount || 0,
    posts: posts?.length || 0,
  }

  // Check if following
  let isFollowing = false
  if (user && !isOwnProfile) {
    const { data: follow } = await supabase
      .from('follows')
      .select('*')
      .eq('follower_id', user.id)
      .eq('following_id', profile.id)
      .single()
    
    if (follow) isFollowing = true
  }

  // Fetch user likes
  let likedPostIds = new Set()
  if (user) {
    const { data: userLikes } = await supabase
      .from('likes')
      .select('post_id')
      .eq('user_id', user.id)
    
    likedPostIds = new Set(userLikes?.map((like) => like.post_id))
  }

  return (
    <div className="container mx-auto min-h-screen p-4">
      <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-8 max-w-6xl mx-auto">
        <Sidebar username={currentUserProfile?.username} />
        
        <main className="flex flex-col gap-6">
          <ProfileHeader
            profile={profile}
            isOwnProfile={isOwnProfile}
            isFollowing={isFollowing}
            stats={stats}
          />
          <div className="flex flex-col gap-6">
            {posts?.map((post) => (
              <PostCard 
                key={post.id} 
                post={post} 
                isLiked={likedPostIds.has(post.id)}
                currentUserId={user?.id}
              />
            ))}
            {posts?.length === 0 && (
              <div className="p-12 text-center glass-card rounded-xl text-muted-foreground">
                No posts yet.
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
