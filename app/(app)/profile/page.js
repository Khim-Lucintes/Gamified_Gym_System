import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

/**
 * /profile — redirects the logged-in user to their own profile page.
 */
export default async function MyProfilePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('username')
    .eq('id', user.id)
    .single()

  if (!profile?.username) redirect('/onboarding')

  redirect(`/profile/${profile.username}`)
}
