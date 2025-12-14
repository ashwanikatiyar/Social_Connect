'use client'

import { useState, useEffect } from 'react'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/utils/cn'
import { Home, User, LogOut, Settings, Bell } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'

interface SidebarProps {
  username?: string
}

export function Sidebar({ username }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    const fetchUnreadCount = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { count } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('is_read', false)
      
      setUnreadCount(count || 0)

      // Subscribe to real-time changes
      const channel = supabase
        .channel('realtime-notifications')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${user.id}`,
          },
          (payload) => {
            setUnreadCount((prev) => prev + 1)
          }
        )
        .subscribe()

      return () => {
        supabase.removeChannel(channel)
      }
    }

    fetchUnreadCount()
  }, [supabase])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const navigation = [
    { name: 'Home', href: '/', icon: Home },
    { name: 'Notifications', href: '/notifications', icon: Bell, count: unreadCount },
    { name: 'Profile', href: `/profile/${username}`, icon: User },
  ]

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden md:flex flex-col w-64 sticky top-4 h-[calc(100vh-2rem)] glass-card rounded-xl p-4">
        <div className="mb-8 px-4 py-2">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">SocialConnect</h1>
        </div>
        <nav className="flex-1 space-y-2">
          {navigation.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group relative",
                  isActive 
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/25" 
                    : "hover:bg-accent hover:text-accent-foreground"
                )}
              >
                <item.icon className={cn("w-6 h-6", isActive ? "text-white" : "text-muted-foreground group-hover:text-primary")} />
                <span className="font-medium text-lg">{item.name}</span>
                {item.count !== undefined && item.count > 0 && (
                  <span className="absolute right-4 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                    {item.count}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        <div className="pt-4 border-t border-border">
          <Button 
            variant="ghost" 
            className="w-full justify-start gap-3 px-4 py-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            onClick={handleLogout}
          >
            <LogOut className="w-6 h-6" />
            <span className="font-medium text-lg">Logout</span>
          </Button>
        </div>
      </div>

      {/* Mobile Bottom Nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border p-2 z-50 flex justify-around items-center">
        {navigation.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-1 p-2 rounded-md transition-colors relative",
                isActive 
                  ? "text-primary" 
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <div className="relative">
                <item.icon className="w-6 h-6" />
                {item.count !== undefined && item.count > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[16px] text-center">
                    {item.count}
                  </span>
                )}
              </div>
              <span className="text-xs">{item.name}</span>
            </Link>
          )
        })}
        <Button 
          variant="ghost" 
          className={cn(
            "flex flex-col items-center gap-1 p-2 rounded-md transition-colors relative",
            "text-muted-foreground hover:text-destructive hover:bg-destructive/10"
          )}
          onClick={handleLogout}
        >
          <LogOut className="w-6 h-6" />
          <span className="text-xs">Logout</span>
        </Button>
      </div>
    </>
  )
}
