'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export type ProfileActionResult =
  | { ok: true }
  | { ok: false; error: string };

const profileSchema = z.object({
  display_name: z.string().min(2, 'Votre nom doit contenir au moins 2 caractères.').max(80),
  university: z.string().max(80).nullable().transform(v => v || null),
  program: z.string().max(80).nullable().transform(v => v || null),
  study_level: z.string().max(40).nullable().transform(v => v || null),
});

export interface AcademicProfileData {
  display_name: string;
  university: string | null;
  program: string | null;
  study_level: string | null;
  subscription_tier: 'free' | 'premium';
  email?: string;
  provider?: string;
}

export interface AccountProfileData extends AcademicProfileData {
  id: string;
  email: string;
  provider: string;
  emailConfirmed: boolean;
  createdAt: string | null;
}

export async function getAcademicProfile(): Promise<AcademicProfileData | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) return null;

    const { data } = await supabase
      .from('profiles')
      .select('display_name, university, program, study_level, subscription_tier')
      .eq('id', user.id)
      .maybeSingle();

    if (!data) return null;

    return {
      ...data,
      email: user.email ?? undefined,
      provider: typeof user.app_metadata?.provider === 'string' ? user.app_metadata.provider : 'email',
    };
  } catch {
    return null;
  }
}

export async function getAccountProfile(): Promise<AccountProfileData | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) return null;

    const { data: profile } = await supabase
      .from('profiles')
      .select('display_name, university, program, study_level, subscription_tier')
      .eq('id', user.id)
      .maybeSingle();

    const rawProvider =
      typeof user.app_metadata?.provider === 'string' ? user.app_metadata.provider : 'email';

    const fallbackName =
      typeof user.user_metadata?.display_name === 'string' && user.user_metadata.display_name.trim()
        ? user.user_metadata.display_name.trim()
        : (user.email?.split('@')[0] ?? 'Étudiant');

    return {
      id: user.id,
      email: user.email ?? '',
      provider: rawProvider,
      emailConfirmed: Boolean(user.email_confirmed_at),
      createdAt: user.created_at ?? null,
      display_name: profile?.display_name?.trim() || fallbackName,
      university: profile?.university ?? null,
      program: profile?.program ?? null,
      study_level: profile?.study_level ?? null,
      subscription_tier: profile?.subscription_tier ?? 'free',
    };
  } catch {
    return null;
  }
}

export async function updateAcademicProfile(formData: FormData): Promise<ProfileActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: 'Supabase n’est pas configuré.' };
  }

  const rawData = {
    display_name: formData.get('display_name'),
    university: formData.get('university'),
    program: formData.get('program'),
    study_level: formData.get('study_level'),
  };

  const result = profileSchema.safeParse(rawData);

  if (!result.success) {
    return { ok: false, error: result.error.issues[0].message };
  }

  const { display_name, university, program, study_level } = result.data;

  try {
    const supabase = await createClient();
    const { data: claims, error: claimsError } = await supabase.auth.getClaims();
    const userId = claims?.claims?.sub;

    if (claimsError || typeof userId !== 'string') {
      return { ok: false, error: 'Session expirée. Veuillez vous reconnecter.' };
    }

    const { error } = await supabase
      .from('profiles')
      .update({
        display_name,
        university,
        program,
        study_level,
      })
      .eq('id', userId);

    if (error) {
      return { ok: false, error: 'Impossible de mettre à jour votre profil pour le moment.' };
    }

    try {
      await supabase.auth.updateUser({ data: { display_name } });
    } catch {
      // Non-blocking sync of auth metadata
    }

    revalidatePath('/dashboard');
    revalidatePath('/profil');
    return { ok: true };
  } catch {
    return { ok: false, error: 'Erreur réseau lors de l’enregistrement du profil.' };
  }
}
