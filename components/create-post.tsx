'use client'

import { useState, useRef } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Image as ImageIcon, X } from 'lucide-react'
import { createPost } from '@/app/actions'

interface CreatePostProps {
  user: {
    username: string
    avatar_url?: string | null
  }
}

export function CreatePost({ user }: CreatePostProps) {
  const [content, setContent] = useState('')
  const [image, setImage] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setImage(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setPreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const removeImage = () => {
    setImage(null)
    setPreview(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async (formData: FormData) => {
    setIsSubmitting(true)
    try {
      await createPost(formData)
      setContent('')
      removeImage()
    } catch (error) {
      console.error('Error creating post:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="rounded-xl glass-card p-4 mb-6">
      <div className="flex gap-3">
        <Avatar>
          <AvatarImage src={user.avatar_url || ''} />
          <AvatarFallback>{user.username[0].toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="flex-1 space-y-3">
          <form action={handleSubmit}>
            <textarea
              name="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What's happening?"
              className="w-full bg-transparent border-none focus:ring-0 resize-none text-lg placeholder:text-muted-foreground min-h-[100px]"
              maxLength={280}
            />
            {preview && (
              <div className="relative mt-2 rounded-md overflow-hidden border border-border inline-block">
                <img src={preview} alt="Preview" className="max-h-[300px] w-auto object-cover" />
                <button
                  type="button"
                  onClick={removeImage}
                  className="absolute top-2 right-2 bg-black/50 rounded-full p-1 text-white hover:bg-black/70"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
            <div className="flex items-center justify-between pt-2 border-t border-border">
              <div className="flex gap-2 items-center">
                <input
                  type="file"
                  name="image"
                  ref={fileInputRef}
                  onChange={handleImageSelect}
                  accept="image/jpeg,image/png"
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-primary"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImageIcon className="w-5 h-5" />
                </Button>
                
                <select 
                  name="category" 
                  className="bg-transparent text-sm border border-border rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="general">General</option>
                  <option value="announcement">Announcement</option>
                  <option value="question">Question</option>
                </select>
              </div>
              <Button type="submit" disabled={(!content && !image) || isSubmitting}>
                {isSubmitting ? 'Posting...' : 'Post'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
