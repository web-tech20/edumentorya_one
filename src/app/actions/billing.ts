'use server';

import { createClient } from '@/lib/supabase/server';
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { revalidatePath } from 'next/cache';

export type InitiatePaymentResult =
  | {
      ok: true;
      paymentRef: string;
      message?: string;
      checkoutUrl?: string;
      instructions?: string;
    }
  | { ok: false; error: string };

export type CheckStatusResult =
  | { ok: true; status: 'successful' | 'pending'; message?: string }
  | { ok: false; status: 'failed' | 'error'; error: string };

const SUCCESS_STATUSES = new Set(['SUCCESS', 'SUCCESSFUL', 'COMPLETED', 'PAID']);
const PENDING_STATUSES = new Set([
  'PENDING',
  'PROCESSING',
  'INITIATED',
  'IN_PROGRESS',
  'WAITING',
  'SUBMITTED',
  'CREATED',
]);
const FAILED_STATUSES = new Set([
  'FAILED',
  'CANCELLED',
  'CANCELED',
  'REJECTED',
  'EXPIRED',
  'DECLINED',
  'REVERSED',
]);

function getSasPayConfig() {
  const apiKey = (
    process.env.SASPAY_API_KEY ||
    process.env.SAS_PAY_API_KEY ||
    process.env.NEXT_PUBLIC_SASPAY_API_KEY ||
    ''
  )
    .trim()
    .replace(/^["']|["']$/g, '');

  const isTest = apiKey.startsWith('sk_test_');
  const baseUrl = isTest
    ? 'https://sandbox-api.saspay.me/api/v1'
    : 'https://api.saspay.me/api/v1';

  return { apiKey, baseUrl };
}

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createSupabaseAdmin(url, serviceKey, { auth: { persistSession: false } });
}

function parseSasPayError(json: any, fallback: string): string {
  if (!json) return fallback;
  if (typeof json.error === 'string' && json.error.trim()) return json.error;
  if (typeof json.error?.message === 'string' && json.error.message.trim()) {
    return json.error.message;
  }
  if (json.error && typeof json.error === 'object') {
    const messages = Object.entries(json.error)
      .flatMap(([field, val]) => {
        if (Array.isArray(val)) return val.map((v) => `${field}: ${String(v)}`);
        if (typeof val === 'string') return [`${field}: ${val}`];
        return [];
      });
    if (messages.length > 0) return messages.join(' · ');
  }
  if (typeof json.message === 'string' && json.message.trim()) return json.message;
  if (typeof json.data?.message === 'string' && json.data.message.trim()) return json.data.message;
  return fallback;
}

function normalizeInstructions(raw: unknown): string | undefined {
  if (typeof raw === 'string' && raw.trim()) return raw.trim();
  if (Array.isArray(raw) && raw.length > 0) {
    return raw.map((item) => String(item)).filter(Boolean).join('\n');
  }
  return undefined;
}

async function safeReadJson(res: Response): Promise<any> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

export async function initiateTalyPayPayment(
  phone: string,
  operator: string,
  amount: number = 1000,
  description: string = 'Abonnement Premium EDUMENTORYA ONE',
  planId: string = 'premium'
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

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const userEmail = user?.email || 'etudiant@edumentorya.bj';

  const { apiKey, baseUrl } = getSasPayConfig();
  const formattedTel = cleanedPhone.startsWith('+')
    ? cleanedPhone
    : `+229${cleanedPhone.replace(/^229/, '')}`;
  const idempotencyKey = `edumentorya-${userId.slice(0, 8)}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 9)}`;

  const networkMap: Record<string, string> = {
    'MTN MoMo': 'mtn_bj',
    'Moov Money': 'moov_bj',
    'Celtiis Cash': 'celtiis_bj',
  };

  if (!apiKey) {
    return {
      ok: false,
      error:
        'Clé API SasPay (SASPAY_API_KEY) non détectée sur le serveur. Vérifiez les variables d’environnement.',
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
        first_name: (user?.user_metadata?.display_name || 'Étudiant').toString().split(' ')[0],
        last_name: 'Edumentorya',
        phone: formattedTel,
      },
    };

    const res = await fetch(`${baseUrl}/payments/softpay/`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(payload),
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
    });

    const json = await safeReadJson(res);
    const paymentRef: string | undefined = json?.data?.id;

    if (!res.ok || !json?.success || !paymentRef) {
      return {
        ok: false,
        error: parseSasPayError(json, 'Échec de l’initiation du paiement SasPay.'),
      };
    }

    // Store payment reference so the SasPay webhook can reliably resolve user_id
    // even though SasPay webhooks do not include customer.email.
    try {
      await (supabase.from('payment_transactions') as any).insert({
        user_id: userId,
        payment_ref: paymentRef,
        plan_id: planId,
        operator,
        phone: formattedTel,
        amount,
        currency: 'XOF',
        status: 'PENDING',
      });
    } catch {
      // Table may not be migrated yet — fallback recorded below in student_activities
    }

    try {
      await supabase.from('student_activities').insert({
        user_id: userId,
        activity_type: 'exam',
        title: 'Paiement en attente (SasPay)',
        detail: `Plan: ${planId} · Opérateur: ${operator} · Réf: ${paymentRef}`,
      });
    } catch {
      // Non-blocking audit log
    }

    const checkoutUrl =
      typeof json?.data?.checkout_url === 'string' && json.data.checkout_url.trim()
        ? json.data.checkout_url.trim()
        : undefined;
    const instructions = normalizeInstructions(json?.data?.instructions);

    return {
      ok: true,
      paymentRef,
      message: json?.data?.message || 'Demande de paiement envoyée sur votre téléphone.',
      checkoutUrl,
      instructions,
    };
  } catch (err: unknown) {
    console.error('SasPay init payment error:', err);
    return {
      ok: false,
      error: 'Délai dépassé ou erreur de connexion au serveur SasPay. Réessayez.',
    };
  }
}

export async function checkTalyPayStatus(
  paymentRef: string,
  operator: string,
  phone: string
): Promise<CheckStatusResult> {
  if (!paymentRef?.trim()) {
    return { ok: false, status: 'error', error: 'Référence de paiement manquante.' };
  }

  if (!isSupabaseConfigured()) {
    return { ok: false, status: 'error', error: 'Supabase n’est pas configuré.' };
  }

  const supabase = await createClient();
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;

  if (claimsError || typeof userId !== 'string') {
    return { ok: false, status: 'error', error: 'Session expirée. Veuillez vous reconnecter.' };
  }

  // 1. Check if webhook already marked this specific payment as SUCCESS
  const { data: existingActivation } = await supabase
    .from('student_activities')
    .select('id')
    .eq('user_id', userId)
    .ilike('title', '%Premium Activé%')
    .ilike('detail', `%${paymentRef}%`)
    .maybeSingle();

  if (existingActivation) {
    return { ok: true, status: 'successful' };
  }

  const { apiKey, baseUrl } = getSasPayConfig();

  if (!apiKey) {
    return {
      ok: false,
      status: 'error',
      error: 'Clé API SasPay non détectée sur le serveur.',
    };
  }

  try {
    const res = await fetch(`${baseUrl}/payments/${encodeURIComponent(paymentRef)}/verify/`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });

    const json = await safeReadJson(res);

    if (!res.ok) {
      // Transient rate limit / gateway issues shouldn't prematurely fail the user's USSD wait
      if (res.status === 429 || res.status >= 500) {
        return {
          ok: true,
          status: 'pending',
          message: 'Vérification temporairement ralentie, nouvelle tentative…',
        };
      }
      return {
        ok: false,
        status: 'error',
        error: parseSasPayError(json, 'Impossible de vérifier le statut SasPay.'),
      };
    }

    // CRITICAL FIX: Never treat `json.success === true` or `json.code === 200` as PAID!
    // SasPay wraps EVERY response (including PENDING and FAILED) in { success: true, code: 200, data: { status: "..." } }.
    const status = String(
      json?.data?.status || json?.data?.state || ''
    )
      .trim()
      .toUpperCase();

    if (SUCCESS_STATUSES.has(status)) {
      const dbWriter = getSupabaseAdmin() ?? supabase;

      const { error: updateError } = await dbWriter
        .from('profiles')
        .update({ subscription_tier: 'premium' })
        .eq('id', userId);

      if (updateError) {
        return {
          ok: false,
          status: 'error',
          error: 'Paiement confirmé, mais erreur lors de la mise à jour du compte. Contactez le support.',
        };
      }

      try {
        await (dbWriter.from('payment_transactions') as any)
          .update({ status: 'SUCCESS', updated_at: new Date().toISOString() })
          .eq('payment_ref', paymentRef);
      } catch {
        // Optional table
      }

      const cleanPhone = phone.replace(/\s+/g, '');
      await dbWriter.from('student_activities').insert({
        user_id: userId,
        activity_type: 'exam',
        title: 'Abonnement Premium Activé (SasPay)',
        detail: `Opérateur : ${operator} (${cleanPhone}) · Réf: ${paymentRef}`,
      });

      revalidatePath('/dashboard');
      revalidatePath('/formules');
      revalidatePath('/profil');

      return { ok: true, status: 'successful' };
    }

    if (FAILED_STATUSES.has(status)) {
      try {
        const dbWriter = getSupabaseAdmin() ?? supabase;
        await (dbWriter.from('payment_transactions') as any)
          .update({ status: status === 'FAILED' ? 'FAILED' : 'CANCELLED', updated_at: new Date().toISOString() })
          .eq('payment_ref', paymentRef);
      } catch {
        // Optional table
      }

      return {
        ok: false,
        status: 'failed',
        error: parseSasPayError(
          json,
          'Paiement refusé, annulé ou expiré sur votre téléphone.'
        ),
      };
    }

    if (PENDING_STATUSES.has(status) || !status) {
      return {
        ok: true,
        status: 'pending',
        message: 'En attente de validation du code PIN sur votre téléphone…',
      };
    }

    // Any unknown non-terminal status: keep polling safely instead of falsely failing
    return {
      ok: true,
      status: 'pending',
      message: `Statut en cours (${status})…`,
    };
  } catch (err: unknown) {
    console.error('SasPay verify error:', err);
    return {
      ok: false,
      status: 'error',
      error: 'Impossible de joindre SasPay pour le moment. Nouvelle tentative…',
    };
  }
}
