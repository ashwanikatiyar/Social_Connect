import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { Sidebar } from '@/components/sidebar'
import { NotificationList } from '@/components/notification-list'

export default async function NotificationsPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Fetch current user profile for Sidebar
  const { data: currentUserProfile } = await supabase
    .from('profiles')
    .select('username')
    .eq('id', user.id)
    .single()

  // Fetch notifications
  const { data: notifications } = await supabase
    .from('notifications')
    .select(`
      *,
      actor:profiles!notifications_actor_id_fkey(username, full_name, avatar_url)
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  return (
    <div className="container mx-auto min-h-screen p-4">
      <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-8 max-w-6xl mx-auto">
        <Sidebar username={currentUserProfile?.username} />
        
        <main className="flex flex-col gap-6">
          <div className="glass-card rounded-xl p-6 mb-4">
            <h1 className="text-2xl font-bold">Notifications</h1>
          </div>

          <NotificationList notifications={notifications || []} />
        </main>
      </div>
    </div>
  )
}
