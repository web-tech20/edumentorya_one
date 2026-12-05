'use server';

import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { revalidatePath } from 'next/cache';

export type InitiatePaymentResult =
  | { ok: true; paymentRef: string; message?: string }
  | { ok: false; error: string };

export type CheckStatusResult =
  | { ok: true; status: 'successful' | 'pending' }
  | { ok: false; status?: 'failed' | 'error'; error: string };

function getTalyPayConfig() {
  const apiKey = (
    process.env.TALYPAY_API_KEY ||
    process.env.TALY_PAY_API_KEY ||
    process.env.TALYPAY_SECRET_KEY ||
    process.env.NEXT_PUBLIC_TALYPAY_API_KEY ||
    ''
  ).trim();

  const isLive = apiKey.startsWith('tk_live_');
  const envHeader = isLive
    ? 'production'
    : (process.env.TALYPAY_ENVIRONMENT || 'sandbox').trim();

  return { apiKey, envHeader };
}

export async function initiateTalyPayPayment(
  phone: string,
  operator: string
): Promise<InitiatePaymentResult> {
  const cleanedPhone = phone.replace(/\s+/g, '');
  if (!/^[0-9]{8,10}$/.test(cleanedPhone)) {
    return { ok: false, error: 'Numéro de téléphone invalide (8 à 10 chiffres).' };
  }

  if (!isSupabaseConfigured()) {
    return { ok: false, error: 'Supabase n’est pas configuré.' };
  }

  const supabase = await createClient();
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;

  if (claimsError || typeof userId !== 'string') {
    return { ok: false, error: 'Session expirée. Veuillez vous reconnecter.' };
  }

  const { data: { user } } = await supabase.auth.getUser();
  const userEmail = user?.email || 'etudiant@edumentorya.bj';

  const { apiKey, envHeader } = getTalyPayConfig();
  const paymentRef = `EDUMPAY-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const formattedTel = cleanedPhone.startsWith('229') ? cleanedPhone : `229${cleanedPhone}`;

  const modeMap: Record<string, string> = {
    'MTN MoMo': 'mtn_momo',
    'Moov Money': 'moov_money',
    'Celtiis Cash': 'celtiis_money',
  };

  if (!apiKey) {
    // Sandbox fallback if API key is not yet set in environment
    return {
      ok: true,
      paymentRef,
      message: 'Initialisation en mode test (Renseignez TALYPAY_API_KEY dans .env pour la production)',
    };
  }

  try {
    const payload = {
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
    };

    const res = await fetch('https://www.talypay-me.com/api/v1/init-payment', {
      method: 'POST',
      headers: {
        'Request-Environment': envHeader,
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok || (data.response_code && data.response_code >= 400)) {
      return { ok: false, error: data.message || 'Impossible d’initier la demande USSD Mobile Money.' };
    }

    return {
      ok: true,
      paymentRef: data.payment_ref || paymentRef,
      message: data.message || 'Demande USSD envoyée sur votre téléphone.',
    };
  } catch (err: any) {
    console.error('TalyPay init payment error:', err);
    return { ok: false, error: 'Erreur de connexion au serveur TalyPay Mobile Money.' };
  }
}

export async function checkTalyPayStatus(
  paymentRef: string,
  operator: string,
  phone: string
): Promise<CheckStatusResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, status: 'error', error: 'Supabase n’est pas configuré.' };
  }

  const supabase = await createClient();
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;

  if (claimsError || typeof userId !== 'string') {
    return { ok: false, status: 'error', error: 'Session expirée. Veuillez vous reconnecter.' };
  }

  const { apiKey, envHeader } = getTalyPayConfig();

  const modeMap: Record<string, string> = {
    'MTN MoMo': 'mtn_momo',
    'Moov Money': 'moov_money',
    'Celtiis Cash': 'celtiis_money',
  };

  // If no API key is set, simulate test success after verification call
  if (!apiKey) {
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ subscription_tier: 'premium' })
      .eq('id', userId);

    if (!updateError) {
      await supabase.from('student_activities').insert({
        user_id: userId,
        activity_type: 'exam',
        title: 'Abonnement Premium Activé',
        detail: `Opérateur : ${operator} (${phone})`,
      });
      revalidatePath('/dashboard');
      revalidatePath('/formules');
      revalidatePath('/profil');
    }

    return { ok: true, status: 'successful' };
  }

  try {
    const res = await fetch('https://www.talypay-me.com/api/v1/check-payment-status', {
      method: 'POST',
      headers: {
        'Request-Environment': envHeader,
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        payment_mode: modeMap[operator] || 'mtn_momo',
        country: 'benin',
        payment_ref: paymentRef,
      }),
    });

    const data = await res.json();
    const currentStatus = String(data.status || data.transaction_state || '').toLowerCase();

    if (currentStatus === 'successful' || data.response_code === 200) {
      // Payment IS COMPLETED AND CONFIRMED by user on phone! Upgrade profile now.
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ subscription_tier: 'premium' })
        .eq('id', userId);

      if (updateError) {
        return { ok: false, status: 'error', error: 'Erreur lors de la mise à jour de votre compte.' };
      }

      await supabase.from('student_activities').insert({
        user_id: userId,
        activity_type: 'exam',
        title: 'Abonnement Premium Activé (TalyPay)',
        detail: `Opérateur : ${operator} (${phone}) · Réf: ${paymentRef}`,
      });

      revalidatePath('/dashboard');
      revalidatePath('/formules');
      revalidatePath('/profil');

      return { ok: true, status: 'successful' };
    }

    if (currentStatus === 'pending' || currentStatus === 'created') {
      return { ok: true, status: 'pending' };
    }

    return {
      ok: false,
      status: 'failed',
      error: data.message || 'Paiement non confirmé ou annulé sur votre téléphone.',
    };
  } catch (err: any) {
    console.error('TalyPay check status error:', err);
    return { ok: false, status: 'error', error: 'Impossible de vérifier le statut TalyPay.' };
  }
}
