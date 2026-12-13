import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    console.log('SasPay Webhook received:', JSON.stringify(body, null, 2));

    const eventData = body?.data || body;
    const status = String(eventData?.status || eventData?.state || '').toUpperCase();
    const paymentId = eventData?.id || eventData?.payment_ref;
    const customerEmail = eventData?.customer?.email || eventData?.email;

    if ((status === 'SUCCESS' || status === 'SUCCESSFUL') && (paymentId || customerEmail)) {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

      if (supabaseUrl && serviceRoleKey) {
        const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
          auth: { persistSession: false },
        });

        let userId: string | null = null;

        // Find user by email if available
        if (customerEmail) {
          const { data: profile } = await supabaseAdmin
            .from('profiles')
            .select('id')
            .eq('id', customerEmail) // or check auth.users via admin
            .maybeSingle();

          if (profile) userId = profile.id;
        }

        if (!userId && customerEmail) {
          const { data: usersData } = await supabaseAdmin.auth.admin.listUsers();
          const found = usersData?.users?.find((u) => u.email === customerEmail);
          if (found) userId = found.id;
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
        }
      }
    }

    return NextResponse.json({ success: true, received: true }, { status: 200 });
  } catch (err) {
    console.error('SasPay webhook error:', err);
    return NextResponse.json({ success: false, error: 'Webhook processing failed' }, { status: 500 });
  }
}
