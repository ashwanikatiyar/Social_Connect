import { createClient } from '@/utils/supabase/server'
import { PostList } from '@/components/admin/post-list'

export default async function AdminPostsPage() {
  const supabase = await createClient()

  const { data: posts } = await supabase
    .from('posts')
    .select(`
      *,
      author:profiles!posts_author_id_fkey(username, full_name, avatar_url)
    `)
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Content Management</h1>
      <PostList posts={posts || []} />
    </div>
  )
}
