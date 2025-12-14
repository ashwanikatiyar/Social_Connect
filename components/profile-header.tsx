import Link from 'next/link'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { MapPin, Link as LinkIcon, Calendar } from 'lucide-react'
import { FollowButton } from '@/components/follow-button'

interface ProfileHeaderProps {
  profile: {
    id: string
    username: string
    full_name: string
    bio?: string | null
    location?: string | null
    website?: string | null
    avatar_url?: string | null
    created_at?: string
  }
  isOwnProfile: boolean
  isFollowing?: boolean
  stats: {
    followers: number
    following: number
    posts: number
  }
}

export function ProfileHeader({ profile, isOwnProfile, isFollowing = false, stats }: ProfileHeaderProps) {
  return (
    <div className="rounded-xl glass-card p-6 mb-6">
      <div className="flex justify-between items-start">
        <Avatar className="w-24 h-24 sm:w-32 sm:h-32 border-4 border-background">
          <AvatarImage src={profile.avatar_url || ''} alt={profile.username} />
          <AvatarFallback className="text-4xl">{profile.username[0].toUpperCase()}</AvatarFallback>
        </Avatar>
        {isOwnProfile ? (
          <Button variant="outline" asChild>
            <Link href="/profile/edit">Edit Profile</Link>
          </Button>
        ) : (
          <FollowButton userId={profile.id} isFollowing={isFollowing} />
        )}
      </div>

      <div className="mt-4 space-y-1">
        <h1 className="text-xl font-bold">{profile.full_name}</h1>
        <p className="text-muted-foreground">@{profile.username}</p>
      </div>

      {profile.bio && <p className="mt-3 whitespace-pre-wrap">{profile.bio}</p>}

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-muted-foreground text-sm">
        {profile.location && (
          <div className="flex items-center gap-1">
            <MapPin className="w-4 h-4" />
            <span>{profile.location}</span>
          </div>
        )}
        {profile.website && (
          <div className="flex items-center gap-1">
            <LinkIcon className="w-4 h-4" />
            <a href={profile.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
              {profile.website.replace(/^https?:\/\//, '')}
            </a>
          </div>
        )}
      </div>

      <div className="mt-4 flex gap-4 text-sm">
        <div className="flex gap-1">
          <span className="font-bold text-foreground">{stats.following}</span>
          <span className="text-muted-foreground">Following</span>
        </div>
        <div className="flex gap-1">
          <span className="font-bold text-foreground">{stats.followers}</span>
          <span className="text-muted-foreground">Followers</span>
        </div>
        <div className="flex gap-1">
          <span className="font-bold text-foreground">{stats.posts}</span>
          <span className="text-muted-foreground">Posts</span>
        </div>
      </div>
    </div>
  )
}
