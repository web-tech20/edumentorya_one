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

function getSasPayConfig() {
  const apiKey = (
    process.env.SASPAY_API_KEY ||
    process.env.SAS_PAY_API_KEY ||
    process.env.NEXT_PUBLIC_SASPAY_API_KEY ||
    ''
  ).trim().replace(/^["']|["']$/g, '');

  const isTest = apiKey.startsWith('sk_test_');
  const baseUrl = isTest
    ? 'https://sandbox-api.saspay.me/api/v1'
    : 'https://api.saspay.me/api/v1';

  return { apiKey, baseUrl };
}

export async function initiateTalyPayPayment(
  phone: string,
  operator: string,
  amount: number = 1000,
  description: string = 'Abonnement Premium EDUMENTORYA ONE'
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

  const { apiKey, baseUrl } = getSasPayConfig();
  const formattedTel = cleanedPhone.startsWith('+') ? cleanedPhone : `+229${cleanedPhone.replace(/^229/, '')}`;
  const idempotencyKey = 'idempotency-' + Date.now() + '-' + Math.random().toString(36).substring(2, 9);

  const networkMap: Record<string, string> = {
    'MTN MoMo': 'mtn_bj',
    'Moov Money': 'moov_bj',
    'Celtiis Cash': 'celtiis_bj',
  };

  if (!apiKey) {
    return {
      ok: false,
      error: 'Clé API SasPay (SASPAY_API_KEY) non détectée sur le serveur. Effectuez un Redeploy sur Vercel.',
    };
  }

  try {
    const payload = {
      amount: amount.toFixed(2),
      currency: 'XOF',
      country: 'BJ',
      network: networkMap[operator] || 'mtn_bj',
      description,
      customer: {
        email: userEmail,
        first_name: 'Étudiant',
        last_name: 'Edumentorya',
        phone: formattedTel,
      },
    };

    const res = await fetch(`${baseUrl}/payments/softpay/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(payload),
    });

    const json = await res.json();

    if (!res.ok || !json.success || !json.data?.id) {
      return { ok: false, error: json.message || json.data?.message || 'Échec de l’initiation du paiement SasPay.' };
    }

    return {
      ok: true,
      paymentRef: json.data.id,
      message: json.data.message || 'Demande de paiement envoyée sur votre téléphone.',
    };
  } catch (err: any) {
    console.error('SasPay init payment error:', err);
    return { ok: false, error: 'Erreur de connexion au serveur SasPay.' };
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

  // 1. Check if webhook already upgraded the user in Supabase
  const { data: profile } = await supabase
    .from('profiles')
    .select('subscription_tier')
    .eq('id', userId)
    .maybeSingle();

  if (profile?.subscription_tier === 'premium') {
    return { ok: true, status: 'successful' };
  }

  const { apiKey, baseUrl } = getSasPayConfig();

  if (!apiKey) {
    return { ok: false, status: 'error', error: 'Clé API SasPay non détectée sur le serveur. Effectuez un Redeploy sur Vercel.' };
  }

  try {
    const res = await fetch(`${baseUrl}/payments/${paymentRef}/verify/`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    });

    const json = await res.json();
    const status = String(json.data?.status || json.status || json.data?.state || json.state || '').toUpperCase();
    const isSuccess =
      status === 'SUCCESS' ||
      status === 'SUCCESSFUL' ||
      status === 'COMPLETED' ||
      status === 'PAID' ||
      json.success === true ||
      json.code === 200;

    if (isSuccess) {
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
        title: 'Abonnement Premium Activé (SasPay)',
        detail: `Opérateur : ${operator} (${phone}) · Réf: ${paymentRef}`,
      });

      revalidatePath('/dashboard');
      revalidatePath('/formules');
      revalidatePath('/profil');

      return { ok: true, status: 'successful' };
    }

    if (status === 'PENDING') {
      return { ok: true, status: 'pending' };
    }

    return {
      ok: false,
      status: 'failed',
      error: json.message || 'Paiement non confirmé ou rejeté sur votre téléphone.',
    };
  } catch (err: any) {
    console.error('SasPay verify error:', err);
    return { ok: false, status: 'error', error: 'Impossible de vérifier le statut SasPay.' };
  }
}
