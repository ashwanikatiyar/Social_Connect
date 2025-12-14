'use client'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import Link from 'next/link'
import { Heart, MessageCircle, UserPlus } from 'lucide-react'

interface Notification {
  id: string
  type: 'follow' | 'like' | 'comment'
  created_at: string
  actor: {
    username: string
    full_name: string
    avatar_url?: string | null
  }
  resource_id?: string
}

export function NotificationList({ notifications }: { notifications: Notification[] }) {
  if (notifications.length === 0) {
    return (
      <div className="p-8 text-center text-muted-foreground glass-card rounded-xl">
        No notifications yet.
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {notifications.map((notification) => (
        <div key={notification.id} className="flex items-center gap-4 p-4 glass-card rounded-xl hover:bg-accent/5 transition-colors">
          <div className="flex-shrink-0">
            {notification.type === 'like' && <Heart className="w-6 h-6 text-pink-500 fill-pink-500" />}
            {notification.type === 'comment' && <MessageCircle className="w-6 h-6 text-blue-500 fill-blue-500" />}
            {notification.type === 'follow' && <UserPlus className="w-6 h-6 text-green-500 fill-green-500" />}
          </div>
          
          <Link href={`/profile/${notification.actor.username}`}>
            <Avatar>
              <AvatarImage src={notification.actor.avatar_url || ''} />
              <AvatarFallback>{notification.actor.username[0].toUpperCase()}</AvatarFallback>
            </Avatar>
          </Link>

          <div className="flex-1">
            <p className="text-sm">
              <Link href={`/profile/${notification.actor.username}`} className="font-semibold hover:underline">
                {notification.actor.full_name}
              </Link>
              {' '}
              {notification.type === 'like' && 'liked your post'}
              {notification.type === 'comment' && 'commented on your post'}
              {notification.type === 'follow' && 'started following you'}
            </p>
            <p className="text-xs text-muted-foreground">
              {new Date(notification.created_at).toLocaleDateString()}
            </p>
          </div>

          {notification.resource_id && notification.type !== 'follow' && (
            <Link href={`/post/${notification.resource_id}`}>
              <div className="w-12 h-12 bg-muted rounded-md flex items-center justify-center text-xs text-muted-foreground overflow-hidden">
                Post
              </div>
            </Link>
          )}
        </div>
      ))}
    </div>
  )
}
