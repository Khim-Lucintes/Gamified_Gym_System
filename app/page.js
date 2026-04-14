import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function RootPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles').select('onboarding_done').eq('id', user.id).maybeSingle()

  if (!profile?.onboarding_done) redirect('/onboarding')

  redirect('/dashboard')
}