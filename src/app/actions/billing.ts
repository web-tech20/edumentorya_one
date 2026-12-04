'use server';

import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { revalidatePath } from 'next/cache';

export type BillingActionResult =
  | { ok: true }
  | { ok: false; error: string };

export async function upgradeToPremium(phone: string, operator: string): Promise<BillingActionResult> {
  const cleanedPhone = phone.replace(/\s+/g, '');
  if (!/^[0-9]{8,10}$/.test(cleanedPhone)) {
    return { ok: false, error: 'Numéro de téléphone invalide (8 à 10 chiffres).' };
  }

  if (!isSupabaseConfigured()) {
    return { ok: false, error: 'Supabase n’est pas configuré.' };
  }

  try {
    const supabase = await createClient();
    const { data: claims, error: claimsError } = await supabase.auth.getClaims();
    const userId = claims?.claims?.sub;

    if (claimsError || typeof userId !== 'string') {
      return { ok: false, error: 'Session expirée. Veuillez vous reconnecter.' };
    }

    // Update profile subscription tier to premium
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ subscription_tier: 'premium' })
      .eq('id', userId);

    if (updateError) {
      return { ok: false, error: 'Impossible de valider l’abonnement pour le moment.' };
    }

    // Log student activity
    await supabase.from('student_activities').insert({
      user_id: userId,
      activity_type: 'exam',
      title: 'Abonnement Premium Activé',
      detail: `Opérateur : ${operator} (${cleanedPhone})`,
    });

    revalidatePath('/dashboard');
    revalidatePath('/formules');
    revalidatePath('/profil');
    return { ok: true };
  } catch {
    return { ok: false, error: 'Erreur lors du traitement du paiement mobile.' };
  }
}
