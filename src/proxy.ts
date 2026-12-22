import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getSupabasePublicConfig, isSupabaseConfigured } from '@/lib/supabase/config';
import type { Database } from '@/lib/supabase/database.types';

const protectedRoutes = ['/dashboard', '/mentor', '/corrections', '/archives', '/formules', '/profil'];
const authRoutes = ['/auth/login', '/auth/signup'];
const REMEMBER_ME_COOKIE = 'edumentorya_remember_me';
const PERSISTENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 1 year

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isProtectedRoute = protectedRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
  const isAuthRoute = authRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  if (!isProtectedRoute && !isAuthRoute) {
    return NextResponse.next({ request });
  }

  if (!isSupabaseConfigured()) {
    if (isProtectedRoute) {
      return NextResponse.redirect(new URL('/auth/login?error=configuration', request.url));
    }
    return NextResponse.next({ request });
  }

  const rememberCookie = request.cookies.get(REMEMBER_ME_COOKIE)?.value;
  const shouldPersist = rememberCookie !== '0';

  const { url, publishableKey } = getSupabasePublicConfig();
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, cacheHeaders) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          const isClearing = options?.maxAge === 0;
          const mergedOptions = isClearing
            ? options
            : shouldPersist
              ? {
                  ...options,
                  path: '/',
                  sameSite: options?.sameSite ?? 'lax',
                  secure: process.env.NODE_ENV === 'production',
                  maxAge: Math.max(options?.maxAge ?? 0, PERSISTENT_MAX_AGE_SECONDS),
                }
              : {
                  ...options,
                  path: '/',
                  sameSite: options?.sameSite ?? 'lax',
                  secure: process.env.NODE_ENV === 'production',
                  maxAge: undefined,
                  expires: undefined,
                };
          response.cookies.set(name, value, mergedOptions);
        });
        Object.entries(cacheHeaders).forEach(([name, value]) => {
          response.headers.set(name, value);
        });
      },
    },
  });

  const { data, error } = await supabase.auth.getClaims();
  const isAuthenticated = !error && Boolean(data?.claims?.sub);

  // Already logged in? Skip login/signup screens automatically!
  if (isAuthRoute && isAuthenticated) {
    const dashboardUrl = new URL('/dashboard', request.url);
    const redirectResponse = NextResponse.redirect(dashboardUrl);
    response.cookies.getAll().forEach(({ name, value, ...options }) => {
      redirectResponse.cookies.set(name, value, options);
    });
    return redirectResponse;
  }

  if (isProtectedRoute && !isAuthenticated) {
    const loginUrl = new URL('/auth/login', request.url);
    const redirectResponse = NextResponse.redirect(loginUrl);
    response.cookies.getAll().forEach(({ name, value, ...options }) => {
      redirectResponse.cookies.set(name, value, options);
    });
    for (const header of ['cache-control', 'expires', 'pragma']) {
      const value = response.headers.get(header);
      if (value) {
        redirectResponse.headers.set(header, value);
      }
    }
    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/mentor/:path*',
    '/corrections/:path*',
    '/archives/:path*',
    '/formules/:path*',
    '/profil/:path*',
    '/auth/login',
    '/auth/signup',
  ],
};
