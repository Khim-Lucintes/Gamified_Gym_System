import { updateSession } from '@/lib/supabase/middleware'
import { NextResponse } from 'next/server'

export async function middleware(request) {
  // Update the supabase session and get the current user
  const { supabaseResponse, user, supabase } = await updateSession(request)
  const url = request.nextUrl.clone()

  // Define public routes that don't require authentication
  const isPublicRoute = url.pathname === '/login' || url.pathname === '/signup' || url.pathname === '/'

  if (!user && !isPublicRoute) {
    // If not authenticated and trying to access a protected route, bounce to login
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  if (user) {
    // Fetch user profile to check role and onboarding status
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, onboarding_done')
      .eq('id', user.id)
      .single()

    if (profile) {
      // 1. Role-based routing: Protect admin routes
      if (url.pathname.startsWith('/admin') && !['admin', 'superadmin'].includes(profile.role)) {
        url.pathname = '/'
        return NextResponse.redirect(url)
      }

      // 2. Role-based routing: Protect superadmin routes
      if (url.pathname.startsWith('/superadmin') && profile.role !== 'superadmin') {
        url.pathname = '/'
        return NextResponse.redirect(url)
      }

      // 3. Onboarding flow
      if (!profile.onboarding_done && url.pathname !== '/onboarding' && url.pathname !== '/login' && url.pathname !== '/signup') {
        url.pathname = '/onboarding'
        return NextResponse.redirect(url)
      }
      
      // 4. Prevent accessing onboarding if already done
      if (profile.onboarding_done && url.pathname === '/onboarding') {
        url.pathname = '/dashboard'
        return NextResponse.redirect(url)
      }

      // 5. If logged in and trying to access login/signup, bounce to dashboard
      if (url.pathname === '/login' || url.pathname === '/signup') {
        url.pathname = '/dashboard'
        return NextResponse.redirect(url)
      }
      
      // 6. Root path redirects to dashboard if logged in
      if (url.pathname === '/') {
        url.pathname = '/dashboard'
        return NextResponse.redirect(url)
      }
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * Feel free to modify this pattern to include more paths.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
