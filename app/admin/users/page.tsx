import { createClient } from '@/utils/supabase/server'
import { UserList } from '@/components/admin/user-list'

export default async function AdminUsersPage() {
  const supabase = await createClient()

  const { data: users } = await supabase
    .from('profiles')
    .select('*')
    .order('username', { ascending: true })

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">User Management</h1>
      <UserList users={users || []} />
    </div>
  )
}
