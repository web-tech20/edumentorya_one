import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SUCCESS_STATUSES = new Set(['SUCCESS', 'SUCCESSFUL', 'COMPLETED', 'PAID']);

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

function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  timestampHeader: string | null,
  secret: string
): boolean {
  if (!signatureHeader || !timestampHeader) return false;

  const ts = Number(timestampHeader);
  if (!Number.isFinite(ts)) return false;

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSeconds - ts) > 300) {
    console.warn('SasPay webhook rejected: timestamp drift exceeds 300s.');
    return false;
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${timestampHeader}.${rawBody}`)
    .digest('hex');

  const sigBuf = Buffer.from(signatureHeader.trim().toLowerCase(), 'utf8');
  const expBuf = Buffer.from(expected.toLowerCase(), 'utf8');
  if (sigBuf.length !== expBuf.length) return false;

  return crypto.timingSafeEqual(sigBuf, expBuf);
}

async function confirmTransactionWithSasPay(paymentId: string): Promise<boolean> {
  const { apiKey, baseUrl } = getSasPayConfig();
  if (!apiKey) return true; // Rely on signature/payload if API key missing

  try {
    const res = await fetch(`${baseUrl}/payments/${encodeURIComponent(paymentId)}/verify/`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return false;
    const json = await res.json();
    const verifiedStatus = String(json?.data?.status || json?.data?.state || '')
      .trim()
      .toUpperCase();
    return SUCCESS_STATUSES.has(verifiedStatus);
  } catch (err) {
    console.error('SasPay webhook server re-verification error:', err);
    return false;
  }
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signatureHeader = request.headers.get('x-webhook-signature');
    const timestampHeader = request.headers.get('x-webhook-timestamp');
    const eventHeader = request.headers.get('x-webhook-event');
    const webhookSecret = (process.env.SASPAY_WEBHOOK_SECRET || '').trim();

    if (webhookSecret) {
      const valid = verifyWebhookSignature(rawBody, signatureHeader, timestampHeader, webhookSecret);
      if (!valid) {
        return NextResponse.json({ success: false, error: 'Invalid webhook signature' }, { status: 401 });
      }
    }

    let body: any;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid JSON payload' }, { status: 400 });
    }

    const eventName = String(eventHeader || body?.event || '').trim().toLowerCase();

    if (eventName === 'webhook.test') {
      return NextResponse.json({ success: true, test: true }, { status: 200 });
    }

    const eventData = body?.data || body;
    const status = String(eventData?.status || eventData?.state || '').trim().toUpperCase();
    const paymentId = String(eventData?.id || eventData?.payment_ref || '').trim();
    const customerEmail = String(eventData?.customer?.email || eventData?.email || '').trim();

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      console.error('SasPay webhook: missing Supabase service role configuration.');
      return NextResponse.json({ success: false, error: 'Server misconfigured' }, { status: 500 });
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    // Handle failed / cancelled notifications cleanly
    if (
      eventName === 'transaction.failed' ||
      eventName === 'transaction.cancelled' ||
      status === 'FAILED' ||
      status === 'CANCELLED'
    ) {
      if (paymentId) {
        try {
          await supabaseAdmin
            .from('payment_transactions')
            .update({
              status: status === 'CANCELLED' || eventName === 'transaction.cancelled' ? 'CANCELLED' : 'FAILED',
              updated_at: new Date().toISOString(),
            })
            .eq('payment_ref', paymentId);
        } catch {
          // Optional table
        }
      }
      return NextResponse.json({ success: true, received: true }, { status: 200 });
    }

    // CRITICAL FIX: Never check `body?.success === true` (SasPay envelope is always success: true)!
    const isSuccessEvent =
      eventName === 'transaction.success' || SUCCESS_STATUSES.has(status);

    if (!isSuccessEvent || !paymentId) {
      return NextResponse.json({ success: true, ignored: true }, { status: 200 });
    }

    // Defense in depth: re-verify real gateway status with SasPay API
    const confirmedByGateway = await confirmTransactionWithSasPay(paymentId);
    if (!confirmedByGateway) {
      console.warn(`SasPay webhook ignored: gateway did not confirm SUCCESS for ${paymentId}.`);
      return NextResponse.json({ success: true, pending: true }, { status: 200 });
    }

    // Resolve userId reliably (SasPay transaction.success payloads omit customer.email!)
    let userId: string | null = null;

    // 1. Lookup in payment_transactions table
    try {
      const { data: tx } = await supabaseAdmin
        .from('payment_transactions')
        .select('user_id')
        .eq('payment_ref', paymentId)
        .maybeSingle();
      if (tx?.user_id) userId = tx.user_id;
    } catch {
      // Optional table may not exist yet
    }

    // 2. Fallback lookup in student_activities (created by initiateTalyPayPayment)
    if (!userId) {
      const { data: pendingActivity } = await supabaseAdmin
        .from('student_activities')
        .select('user_id')
        .ilike('detail', `%${paymentId}%`)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (pendingActivity?.user_id) userId = pendingActivity.user_id;
    }

    // 3. Final fallback by customerEmail (if provided) with safe pagination
    if (!userId && customerEmail) {
      let page = 1;
      while (!userId && page <= 10) {
        const { data: usersData, error: listError } = await supabaseAdmin.auth.admin.listUsers({
          page,
          perPage: 100,
        });
        if (listError || !usersData?.users?.length) break;
        const found = usersData.users.find(
          (u) => u.email?.toLowerCase() === customerEmail.toLowerCase()
        );
        if (found) {
          userId = found.id;
          break;
        }
        if (usersData.users.length < 100) break;
        page += 1;
      }
    }

    if (!userId) {
      console.warn(`SasPay webhook: user not found for payment ${paymentId}.`);
      return NextResponse.json({ success: true, unmatched: true }, { status: 200 });
    }

    // Idempotency guard: avoid duplicate activation records
    const { data: alreadyLogged } = await supabaseAdmin
      .from('student_activities')
      .select('id')
      .eq('user_id', userId)
      .ilike('title', '%Premium Activé%')
      .ilike('detail', `%${paymentId}%`)
      .maybeSingle();

    await supabaseAdmin
      .from('profiles')
      .update({ subscription_tier: 'premium' })
      .eq('id', userId);

    try {
      await supabaseAdmin
        .from('payment_transactions')
        .update({ status: 'SUCCESS', updated_at: new Date().toISOString() })
        .eq('payment_ref', paymentId);
    } catch {
      // Optional table
    }

    if (!alreadyLogged) {
      await supabaseAdmin.from('student_activities').insert({
        user_id: userId,
        activity_type: 'exam',
        title: 'Abonnement Premium Activé (Webhook SasPay)',
        detail: `Paiement ID: ${paymentId}`,
      });
    }

    return NextResponse.json({ success: true, received: true, upgraded: true }, { status: 200 });
  } catch (err) {
    console.error('SasPay webhook error:', err);
    return NextResponse.json({ success: false, error: 'Webhook processing failed' }, { status: 500 });
  }
}
