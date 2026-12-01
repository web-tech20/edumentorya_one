'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export type ProfileActionResult =
  | { ok: true }
  | { ok: false; error: string };

export interface AcademicProfileData {
  display_name: string;
  university: string | null;
  program: string | null;
  study_level: string | null;
  subscription_tier: 'free' | 'premium';
}

export async function getAcademicProfile(): Promise<AcademicProfileData | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = await createClient();
    const { data: claims, error: claimsError } = await supabase.auth.getClaims();
    const userId = claims?.claims?.sub;
    if (claimsError || typeof userId !== 'string') return null;

    const { data } = await supabase
      .from('profiles')
      .select('display_name, university, program, study_level, subscription_tier')
      .eq('id', userId)
      .maybeSingle();

    return data ?? null;
  } catch {
    return null;
  }
}

export async function updateAcademicProfile(formData: FormData): Promise<ProfileActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: 'Supabase n’est pas configuré.' };
  }

  const displayName = String(formData.get('display_name') ?? '').trim();
  const university = String(formData.get('university') ?? '').trim();
  const program = String(formData.get('program') ?? '').trim();
  const studyLevel = String(formData.get('study_level') ?? '').trim();

  if (displayName.length < 2) {
    return { ok: false, error: 'Votre nom d’affichage doit contenir au moins 2 caractères.' };
  }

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
        display_name: displayName.slice(0, 80),
        university: university ? university.slice(0, 80) : null,
        program: program ? program.slice(0, 80) : null,
        study_level: studyLevel ? studyLevel.slice(0, 40) : null,
      })
      .eq('id', userId);

    if (error) {
      return { ok: false, error: 'Impossible de mettre à jour votre profil pour le moment.' };
    }

    revalidatePath('/dashboard');
    return { ok: true };
  } catch {
    return { ok: false, error: 'Erreur réseau lors de l’enregistrement du profil.' };
  }
}
