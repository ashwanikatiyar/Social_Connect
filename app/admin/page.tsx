import { createClient } from '@/utils/supabase/server'
import { Users, FileText, Activity } from 'lucide-react'

export default async function AdminDashboard() {
  const supabase = await createClient()

  // Fetch stats
  const { count: userCount } = await supabase
    .from('profiles')
    .select('*', { count: 'exact', head: true })

  const { count: postCount } = await supabase
    .from('posts')
    .select('*', { count: 'exact', head: true })

  // Get active users today (based on updated_at or similar - for now just total)
  // We don't have a 'last_login' field easily accessible without custom auth hooks or tracking.
  // We'll just show total users for now.

  const stats = [
    { name: 'Total Users', value: userCount || 0, icon: Users, color: 'text-blue-600' },
    { name: 'Total Posts', value: postCount || 0, icon: FileText, color: 'text-green-600' },
    { name: 'System Status', value: 'Active', icon: Activity, color: 'text-purple-600' },
  ]

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">Dashboard</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat) => (
          <div key={stat.name} className="bg-card border border-border rounded-lg p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">{stat.name}</p>
                <p className="text-3xl font-bold mt-2">{stat.value}</p>
              </div>
              <stat.icon className={`w-8 h-8 ${stat.color}`} />
            </div>
          </div>
        ))}
      </div>

      <div className="bg-card border border-border rounded-lg p-6">
        <h2 className="text-xl font-semibold mb-4">Welcome, Admin</h2>
        <p className="text-muted-foreground ">
          Use the sidebar to manage users and content. You have full access to delete posts and manage user accounts.
        </p>
      </div>
    </div>
  )
}
