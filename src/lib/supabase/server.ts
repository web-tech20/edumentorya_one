import 'server-only';

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { getSupabasePublicConfig } from './config';
import type { Database } from './database.types';

export const REMEMBER_ME_COOKIE = 'edumentorya_remember_me';
export const PERSISTENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 1 year

export async function createClient(options?: { persist?: boolean }) {
  const { url, publishableKey } = getSupabasePublicConfig();
  const cookieStore = await cookies();

  // Default to persistent ("Rester connecté") unless user explicitly opted out
  const rememberCookie = cookieStore.get(REMEMBER_ME_COOKIE)?.value;
  const shouldPersist = options?.persist ?? rememberCookie !== '0';

  return createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options: cookieOptions }) => {
            const isClearing = cookieOptions?.maxAge === 0;
            const mergedOptions = isClearing
              ? cookieOptions
              : shouldPersist
                ? {
                    ...cookieOptions,
                    path: '/',
                    sameSite: cookieOptions?.sameSite ?? 'lax',
                    secure: process.env.NODE_ENV === 'production',
                    maxAge: Math.max(cookieOptions?.maxAge ?? 0, PERSISTENT_MAX_AGE_SECONDS),
                  }
                : {
                    ...cookieOptions,
                    path: '/',
                    sameSite: cookieOptions?.sameSite ?? 'lax',
                    secure: process.env.NODE_ENV === 'production',
                    // Session cookie when "Rester connecté" is unchecked
                    maxAge: undefined,
                    expires: undefined,
                  };
            cookieStore.set(name, value, mergedOptions);
          });
        } catch {
          // Server Components cannot write cookies; proxy.ts handles refreshes.
        }
      },
    },
  });
}
