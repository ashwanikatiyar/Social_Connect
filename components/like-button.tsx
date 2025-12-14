'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Heart } from 'lucide-react'
import { toggleLike } from '@/app/actions'
import { cn } from '@/utils/cn'

interface LikeButtonProps {
  postId: string
  isLiked: boolean
  likeCount: number
}

export function LikeButton({ postId, isLiked: initialIsLiked, likeCount: initialLikeCount }: LikeButtonProps) {
  const [isLiked, setIsLiked] = useState(initialIsLiked)
  const [likeCount, setLikeCount] = useState(initialLikeCount)
  const [isPending, startTransition] = useTransition()

  const handleToggle = () => {
    // Optimistic update
    setIsLiked(!isLiked)
    setLikeCount(isLiked ? likeCount - 1 : likeCount + 1)

    startTransition(async () => {
      const result = await toggleLike(postId)
      if (result?.error) {
        // Revert on error
        setIsLiked(isLiked)
        setLikeCount(likeCount)
        console.error(result.error)
      }
    })
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      className={cn("gap-2 px-0 hover:text-pink-600", isLiked && "text-pink-600")}
      onClick={handleToggle}
      disabled={isPending}
    >
      <Heart className={cn("w-4 h-4", isLiked && "fill-current")} />
      <span>{likeCount}</span>
    </Button>
  )
}
