import React from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { PageTransition } from '@/components/ui/PageTransition';
import { DoubleBezelContainer } from '@/components/ui/DoubleBezelContainer';
import { IslandButton } from '@/components/ui/IslandButton';
import { ShieldCheck, Plus, FileText, Trash2, GraduationCap, Calendar, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { revalidatePath } from 'next/cache';

async function verifyAdminUser() {
  if (!isSupabaseConfigured()) return false;
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return false;

    const { data: profile } = await (supabase.from('profiles') as any)
      .select('is_admin')
      .eq('id', user.id)
      .maybeSingle();

    const adminEmails = (process.env.ADMIN_EMAILS || 'admin@edumentorya.bj').split(',').map(e => e.trim());
    return profile?.is_admin === true || adminEmails.includes(user.email ?? '');
  } catch {
    return false;
  }
}

export async function addArchive(formData: FormData) {
  'use server';
  if (!await verifyAdminUser()) {
    throw new Error('Accès non autorisé. Réservé aux administrateurs.');
  }

  const title = formData.get('title') as string;
  const university = formData.get('university') as string;
  const year = formData.get('year') as string;
  const exam_type = formData.get('exam_type') as string;
  const code = formData.get('code') as string;
  const price = formData.get('price') as string;
  const duration = formData.get('duration') as string;
  const summary = formData.get('summary') as string;
  const sample_question = formData.get('sample_question') as string;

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
  'use server';
  if (!await verifyAdminUser()) {
    throw new Error('Accès non autorisé. Réservé aux administrateurs.');
  }

  const id = formData.get('id') as string;
  if (!id) return;

  const supabase = await createClient();
  await (supabase.from('archives') as any).delete().eq('id', id);

  revalidatePath('/admin/archives');
  revalidatePath('/archives');
}

export default async function AdminArchivesPage() {
  await cookies();

  if (!isSupabaseConfigured()) {
    redirect('/auth/login?error=configuration');
  }

  const isAdmin = await verifyAdminUser();
  if (!isAdmin) {
    redirect('/dashboard?error=unauthorized');
  }

  const supabase = await createClient();
  const { data: archives, error } = await (supabase.from('archives') as any)
    .select('*')
    .order('created_at', { ascending: false });

  return (
    <PageTransition>
      <div className="mx-auto max-w-7xl space-y-8 pb-20">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
                <ShieldCheck className="h-3 w-3" /> Espace Administrateur Sécurisé
              </span>
              <Link
                href="/archives"
                className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-petrol/60 hover:text-primary"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Retour au catalogue
              </Link>
            </div>
            <h1 className="mt-2.5 font-poppins text-3xl font-bold tracking-tight text-petrol">
              Gestion des Annales & Épreuves
            </h1>
            <p className="mt-1 text-sm text-petrol/65">
              Accès strictement restreint aux administrateurs authentifiés.
            </p>
          </div>
        </header>

        {error && (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700">
            Erreur lors du chargement des annales : {error.message}
          </div>
        )}

        {/* Add Archive Form */}
        <DoubleBezelContainer className="p-6 md:p-8">
          <h2 className="font-poppins text-lg font-bold text-petrol mb-4 flex items-center gap-2">
            <Plus className="h-5 w-5 text-primary" /> Ajouter une nouvelle épreuve
          </h2>
          <form action={addArchive} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-petrol mb-1">Titre de l’épreuve</label>
              <input
                name="title"
                required
                placeholder="Ex: Analyse Avancée S4"
                className="h-11 w-full rounded-xl border border-border-subtle bg-surface-canvas/40 px-3 text-sm font-medium text-petrol outline-none focus:border-primary focus:bg-surface-base"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-petrol mb-1">Code Matière</label>
              <input
                name="code"
                required
                placeholder="Ex: MAT202"
                className="h-11 w-full rounded-xl border border-border-subtle bg-surface-canvas/40 px-3 text-sm font-medium text-petrol outline-none focus:border-primary focus:bg-surface-base"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-petrol mb-1">Université / Établissement</label>
              <input
                name="university"
                required
                defaultValue="UAC / FAST"
                placeholder="Ex: UAC / FAST, EPAC..."
                className="h-11 w-full rounded-xl border border-border-subtle bg-surface-canvas/40 px-3 text-sm font-medium text-petrol outline-none focus:border-primary focus:bg-surface-base"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-petrol mb-1">Année</label>
              <input
                name="year"
                required
                defaultValue="2024"
                className="h-11 w-full rounded-xl border border-border-subtle bg-surface-canvas/40 px-3 text-sm font-medium text-petrol outline-none focus:border-primary focus:bg-surface-base"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-petrol mb-1">Type d’épreuve</label>
              <input
                name="exam_type"
                required
                defaultValue="Examen"
                placeholder="Ex: Examen, Partiel, Concours"
                className="h-11 w-full rounded-xl border border-border-subtle bg-surface-canvas/40 px-3 text-sm font-medium text-petrol outline-none focus:border-primary focus:bg-surface-base"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-petrol mb-1">Tarif / Accès</label>
              <select
                name="price"
                defaultValue="Gratuit"
                className="h-11 w-full rounded-xl border border-border-subtle bg-surface-canvas/40 px-3 text-sm font-medium text-petrol outline-none focus:border-primary focus:bg-surface-base"
              >
                <option value="Gratuit">Gratuit</option>
                <option value="500 FCFA">500 FCFA (Unité)</option>
                <option value="Premium">Premium</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-petrol mb-1">Durée</label>
              <input
                name="duration"
                defaultValue="2h00"
                className="h-11 w-full rounded-xl border border-border-subtle bg-surface-canvas/40 px-3 text-sm font-medium text-petrol outline-none focus:border-primary focus:bg-surface-base"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-petrol mb-1">Résumé / Notions couvertes</label>
              <input
                name="summary"
                placeholder="Résumé des chapitres abordés..."
                className="h-11 w-full rounded-xl border border-border-subtle bg-surface-canvas/40 px-3 text-sm font-medium text-petrol outline-none focus:border-primary focus:bg-surface-base"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-petrol mb-1">Extrait / Question type</label>
              <textarea
                name="sample_question"
                rows={2}
                placeholder="Énoncé d'un exercice clé..."
                className="w-full rounded-xl border border-border-subtle bg-surface-canvas/40 p-3 text-sm font-medium text-petrol outline-none focus:border-primary focus:bg-surface-base"
              />
            </div>
            <div className="sm:col-span-3 flex justify-end">
              <IslandButton type="submit" variant="primary" icon={Plus}>
                Publier l’épreuve dans Supabase
              </IslandButton>
            </div>
          </form>
        </DoubleBezelContainer>

        {/* Existing Archives List */}
        <div className="space-y-4">
          <h2 className="font-poppins text-xl font-bold text-petrol">
            Épreuves enregistrées ({archives?.length ?? 0})
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {archives?.map((item: any) => (
              <DoubleBezelContainer key={item.id} className="flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-secondary">
                      {item.code} · {item.exam_type}
                    </span>
                    <span className="rounded-full border border-border-subtle bg-surface-canvas px-2.5 py-0.5 text-[10px] font-bold text-petrol">
                      {item.price}
                    </span>
                  </div>
                  <h3 className="font-poppins text-base font-bold text-petrol leading-snug">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs text-petrol/60 flex items-center gap-1.5">
                    <GraduationCap className="h-3.5 w-3.5 text-primary" /> {item.university} ({item.year})
                  </p>
                  <p className="mt-2 text-xs text-petrol/75 line-clamp-2">
                    {item.summary}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-border-subtle flex items-center justify-between">
                  <span className="text-[11px] font-mono text-petrol/45">Durée : {item.duration}</span>
                  <form action={deleteArchive}>
                    <input type="hidden" name="id" value={item.id} />
                    <button
                      type="submit"
                      title="Supprimer cette épreuve"
                      className="inline-flex items-center gap-1 rounded-xl bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-500 hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Supprimer
                    </button>
                  </form>
                </div>
              </DoubleBezelContainer>
            ))}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
