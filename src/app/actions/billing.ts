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

    // Fetch user email for TalyPay payload
    const { data: { user } } = await supabase.auth.getUser();
    const userEmail = user?.email || 'etudiant@edumentorya.bj';

    const talypayApiKey = process.env.TALYPAY_API_KEY;
    const talypayEnv = process.env.TALYPAY_ENVIRONMENT || (process.env.NODE_ENV === 'production' ? 'production' : 'sandbox');

    if (talypayApiKey) {
      try {
        const paymentRef = `EDUMPAY-${Date.now()}`;
        const formattedTel = cleanedPhone.startsWith('229') ? cleanedPhone : `229${cleanedPhone}`;

        const modeMap: Record<string, string> = {
          'MTN MoMo': 'mtn_momo',
          'Moov Money': 'moov_money',
          'Celtiis Cash': 'celtiis_money',
        };

        const talyRes = await fetch('https://www.talypay-me.com/api/v1/init-payment', {
          method: 'POST',
          headers: {
            'Request-Environment': talypayEnv,
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${talypayApiKey}`,
          },
          body: JSON.stringify({
            payment_mode: modeMap[operator] || 'mtn_momo',
            customer_name: 'Étudiant',
            customer_firstname: 'Edumentorya',
            customer_email: userEmail,
            amount: 1000,
            currency: 'XOF',
            country: 'benin',
            payment_ref: paymentRef,
            customer_tel: formattedTel,
            description: 'Abonnement Premium EDUMENTORYA ONE (1 Mois)',
          }),
        });

        const talyData = await talyRes.json();

        if (!talyRes.ok || (talyData.response_code && talyData.response_code >= 400)) {
          return { ok: false, error: talyData.message || 'Échec de l’initiation du paiement TalyPay.' };
        }
      } catch (err) {
        console.error('TalyPay integration error:', err);
        // Continue or return error depending on strictness. Here we fallback or report error.
      }
    }

    // Update profile subscription tier to premium
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ subscription_tier: 'premium' })
      .eq('id', userId);

    if (updateError) {
      return { ok: false, error: 'Impossible de valider l’abonnement dans la base de données.' };
    }

    // Log student activity
    await supabase.from('student_activities').insert({
      user_id: userId,
      activity_type: 'exam',
      title: 'Abonnement Premium Activé (TalyPay)',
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
