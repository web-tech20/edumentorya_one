import { NextResponse, type NextRequest } from 'next/server';
import { createClient, PERSISTENT_MAX_AGE_SECONDS, REMEMBER_ME_COOKIE } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(new URL('/auth/login?error=configuration', request.url));
  }

  const code = request.nextUrl.searchParams.get('code');

  if (!code) {
    return NextResponse.redirect(new URL('/auth/login?error=oauth', request.url));
  }

  const rememberParam = request.nextUrl.searchParams.get('remember');
  const shouldPersist = rememberParam !== '0';

  try {
    const supabase = await createClient({ persist: shouldPersist });
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      return NextResponse.redirect(new URL('/auth/login?error=oauth', request.url));
    }
  } catch {
    return NextResponse.redirect(new URL('/auth/login?error=oauth', request.url));
  }

  const response = NextResponse.redirect(new URL('/dashboard', request.url));
  response.cookies.set(REMEMBER_ME_COOKIE, shouldPersist ? '1' : '0', {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    ...(shouldPersist ? { maxAge: PERSISTENT_MAX_AGE_SECONDS } : {}),
  });

  return response;
}
