'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { toggleFollow } from '@/app/actions'

interface FollowButtonProps {
  userId: string
  isFollowing: boolean
}

export function FollowButton({ userId, isFollowing: initialIsFollowing }: FollowButtonProps) {
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing)
  const [isPending, startTransition] = useTransition()

  const handleToggle = () => {
    setIsFollowing(!isFollowing) // Optimistic update
    startTransition(async () => {
      const result = await toggleFollow(userId)
      if (result?.error) {
        setIsFollowing(isFollowing) // Revert on error
        console.error(result.error)
      }
    })
  }

  return (
    <Button
      variant={isFollowing ? 'outline' : 'default'}
      onClick={handleToggle}
      disabled={isPending}
    >
      {isFollowing ? 'Unfollow' : 'Follow'}
    </Button>
  )
}
