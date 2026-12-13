import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    console.log('SasPay Webhook received:', JSON.stringify(body, null, 2));

    const eventData = body?.data || body;
    const status = String(eventData?.status || eventData?.state || body?.status || '').toUpperCase();
    const paymentId = eventData?.id || eventData?.payment_ref || body?.id;
    const customerEmail = eventData?.customer?.email || eventData?.email || body?.customer?.email;

    const isSuccess =
      status === 'SUCCESS' ||
      status === 'SUCCESSFUL' ||
      status === 'COMPLETED' ||
      status === 'PAID' ||
      body?.success === true;

    if (isSuccess && (paymentId || customerEmail)) {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

      if (supabaseUrl && serviceRoleKey) {
        const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
          auth: { persistSession: false },
        });

        let userId: string | null = null;

        if (customerEmail) {
          const { data: usersData, error: listError } = await supabaseAdmin.auth.admin.listUsers();
          if (!listError && usersData?.users) {
            const found = usersData.users.find((u) => u.email?.toLowerCase() === customerEmail.toLowerCase());
            if (found) userId = found.id;
          }
        }

        if (userId) {
          await supabaseAdmin
            .from('profiles')
            .update({ subscription_tier: 'premium' })
            .eq('id', userId);

          await supabaseAdmin.from('student_activities').insert({
            user_id: userId,
            activity_type: 'exam',
            title: 'Abonnement Premium Activé (Webhook SasPay)',
            detail: `Paiement ID: ${paymentId}`,
          });
          console.log(`Webhook successfully upgraded user ${userId} to premium.`);
        } else {
          console.warn(`Webhook received success for ${customerEmail}, but user not found in Supabase.`);
        }
      }
    }

    return NextResponse.json({ success: true, received: true }, { status: 200 });
  } catch (err) {
    console.error('SasPay webhook error:', err);
    return NextResponse.json({ success: false, error: 'Webhook processing failed' }, { status: 500 });
  }
}
