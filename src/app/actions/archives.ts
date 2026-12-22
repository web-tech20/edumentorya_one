'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export async function verifyAdminUser(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) return false;

    const { data: profile } = await (supabase.from('profiles') as any)
      .select('is_admin')
      .eq('id', user.id)
      .maybeSingle();

    const adminEmails = (process.env.ADMIN_EMAILS || 'admin@edumentorya.bj')
      .split(',')
      .map((e) => e.trim());
    return profile?.is_admin === true || adminEmails.includes(user.email ?? '');
  } catch {
    return false;
  }
}

export async function addArchive(formData: FormData) {
  if (!(await verifyAdminUser())) {
    throw new Error('Accès non autorisé. Réservé aux administrateurs.');
  }

  const title = String(formData.get('title') ?? '').trim();
  const university = String(formData.get('university') ?? '').trim();
  const year = String(formData.get('year') ?? '').trim();
  const exam_type = String(formData.get('exam_type') ?? '').trim();
  const code = String(formData.get('code') ?? '').trim();
  const price = String(formData.get('price') ?? '').trim();
  const duration = String(formData.get('duration') ?? '').trim();
  const summary = String(formData.get('summary') ?? '').trim();
  const sample_question = String(formData.get('sample_question') ?? '').trim();

  if (!title || !code) return;

  const supabase = await createClient();
  await (supabase.from('archives') as any).insert({
    title,
    university,
    year,
    exam_type,
    code,
    price: price || 'Gratuit',
    duration: duration || '2h00',
    summary,
    sample_question,
  });

  revalidatePath('/admin/archives');
  revalidatePath('/archives');
}

export async function deleteArchive(formData: FormData) {
  if (!(await verifyAdminUser())) {
    throw new Error('Accès non autorisé. Réservé aux administrateurs.');
  }

  const id = String(formData.get('id') ?? '').trim();
  if (!id) return;

  const supabase = await createClient();
  await (supabase.from('archives') as any).delete().eq('id', id);

  revalidatePath('/admin/archives');
  revalidatePath('/archives');
}
