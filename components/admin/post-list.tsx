'use client'

import { Button } from '@/components/ui/button'
import { adminDeletePost } from '@/app/actions'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import Link from 'next/link'
import { useTransition } from 'react'
import { Trash2, ExternalLink } from 'lucide-react'

interface PostListProps {
  posts: any[]
}

export function PostList({ posts }: PostListProps) {
  const [isPending, startTransition] = useTransition()

  const handleDelete = (postId: string) => {
    if (confirm('Are you sure you want to delete this post?')) {
      startTransition(async () => {
        await adminDeletePost(postId)
      })
    }
  }

  return (
    <div className="bg-card border border-border rounded-lg overflow-hidden">
      <table className="w-full text-left text-sm">
        <thead className="bg-muted/50 text-muted-foreground">
          <tr>
            <th className="p-4 font-medium">Author</th>
            <th className="p-4 font-medium">Content</th>
            <th className="p-4 font-medium">Date</th>
            <th className="p-4 font-medium text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {posts.map((post) => (
            <tr key={post.id} className="hover:bg-muted/50">
              <td className="p-4">
                <div className="flex items-center gap-2">
                  <Avatar className="w-6 h-6">
                    <AvatarImage src={post.author?.avatar_url || ''} />
                    <AvatarFallback>{post.author?.username?.[0]?.toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <span className="font-medium">{post.author?.username}</span>
                </div>
              </td>
              <td className="p-4 max-w-md truncate">
                {post.content}
              </td>
              <td className="p-4 text-muted-foreground">
                {new Date(post.created_at).toLocaleDateString()}
              </td>
              <td className="p-4 text-right">
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" size="sm" asChild>
                    <Link href={`/post/${post.id}`} target="_blank">
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                  </Button>
                  <Button 
                    variant="destructive" 
                    size="sm"
                    onClick={() => handleDelete(post.id)}
                    disabled={isPending}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
