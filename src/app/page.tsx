import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export default async function RootPage() {
  let isAuthenticated = false;

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase.auth.getClaims();
      isAuthenticated = !error && Boolean(data?.claims?.sub);
    } catch {
      isAuthenticated = false;
    }
  }

  redirect(isAuthenticated ? '/dashboard' : '/landing');
}
