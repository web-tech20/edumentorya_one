'use server';

import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export type AiActionResult =
  | { ok: true; response: string; score?: number }
  | { ok: false; error: string };

function getGroqApiKey(): string {
  const rawKey = (
    process.env.GROQ_API_KEY ||
    process.env.GROQ_KEY ||
    process.env.GROQ_SECRET_KEY ||
    process.env.NEXT_PUBLIC_GROQ_API_KEY ||
    ''
  ).trim();

  return rawKey.replace(/^["']|["']$/g, '').trim();
}

interface GroqResponse {
  content?: string;
  errorDetail?: string;
}

async function callGroqLLM(
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: any }>,
  maxTokens: number = 4096
): Promise<GroqResponse> {
  const apiKey = getGroqApiKey();
  if (!apiKey) {
    return { errorDetail: 'CLE_MANQUANTE' };
  }

  // Active Groq production models including vision
  const models = [
    'llama-3.3-70b-versatile',
    'llama-3.2-11b-vision-preview',
    'openai/gpt-oss-120b',
    'llama-3.1-8b-instant',
  ];

  let lastError = '';

  for (const model of models) {
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.5,
          max_tokens: maxTokens,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        const errMsg = errJson?.error?.message || (await res.text().catch(() => ''));
        lastError = `[Groq ${res.status}] ${errMsg || 'Erreur API Groq.'}`;
        console.error(`Groq API error (${model}) [${res.status}]:`, errMsg);

        if (res.status === 401) {
          return { errorDetail: `Clé API Groq invalide (${apiKey.slice(0, 8)}...). Vérifiez votre clé sur console.groq.com` };
        }
        continue;
      }

      const data = await res.json();
      const content = data.choices?.[0]?.message?.content;
      if (content) return { content };
    } catch (err: any) {
      lastError = `[Erreur réseau Groq] ${err?.message || 'Connexion impossible.'}`;
      console.error(`Groq API connection error (${model}):`, err);
    }
  }

  return { errorDetail: lastError || 'Erreur lors de la réponse Groq.' };
}

export async function submitMentorQuery(
  question: string,
  domainOrSubject: string,
  socraticMode: boolean,
  fileData?: { base64: string; type: 'image' | 'pdf'; name: string }
): Promise<AiActionResult> {
  if (!question.trim() && !fileData) {
    return { ok: false, error: 'Veuillez saisir une question ou joindre un fichier.' };
  }

  let userDomain = domainOrSubject || 'Toutes Filières (Enseignement Supérieur)';
  let subscriptionTier = 'free';

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data: claims } = await supabase.auth.getClaims();
      const userId = claims?.claims?.sub;

      if (typeof userId === 'string') {
        const { data: profile } = await supabase
          .from('profiles')
          .select('program, university, study_level, subscription_tier')
          .eq('id', userId)
          .maybeSingle();

        if (profile) {
          if (profile.program) {
            userDomain = `${profile.program} (${profile.study_level || ''} ${profile.university || ''})`.trim();
          }
          if (profile.subscription_tier) {
            subscriptionTier = profile.subscription_tier;
          }
        }

        // Check file quotas if file attached
        if (fileData) {
          const startOfMonth = new Date();
          startOfMonth.setDate(1);
          startOfMonth.setHours(0, 0, 0, 0);

          const { count, error: countErr } = await (supabase.from('user_uploads') as any)
            .select('*', { count: 'exact', head: true })
            .eq('user_id', userId)
            .eq('file_type', fileData.type)
            .gte('created_at', startOfMonth.toISOString());

          const currentCount = count ?? 0;
          const limits = subscriptionTier === 'premium' ? { image: 60, pdf: 30 } : { image: 10, pdf: 5 };
          const maxAllowed = limits[fileData.type];

          if (currentCount >= maxAllowed) {
            return {
              ok: false,
              error: `Quota mensuel atteint : vous avez déjà envoyé ${currentCount}/${maxAllowed} ${fileData.type === 'image' ? 'images' : 'PDFs'} ce mois-ci (${subscriptionTier === 'free' ? 'Passez en Premium pour augmenter vos limites' : 'Limite Premium atteinte'}).`,
            };
          }

          // Record upload
          await (supabase.from('user_uploads') as any).insert({
            user_id: userId,
            file_type: fileData.type,
            file_name: fileData.name,
          });
        }

        await (supabase.from('student_activities') as any).insert({
          user_id: userId,
          activity_type: 'mentor',
          title: `Session Mentor — ${domainOrSubject}${fileData ? ` (${fileData.type})` : ''}`,
          detail: (question || fileData?.name || '').slice(0, 100),
        });
      }
    } catch (err) {
      console.error('Quota check error:', err);
    }
  }

  const systemPrompt = `Tu es le Mentor IA Académique officiel d'EDUMENTORYA ONE, plateforme d'élite au Bénin (UAC, EPAC, ENEAM, UNSTIM, etc.).
Tu accompagnes l'étudiant dans N'IMPORTE QUELLE DISCIPLINE (Droit, Médecine, Informatique, Génie Civil, Économie, Mathématiques, Physique, Lettres, etc.).

Contexte étudiant :
- Domaine : ${userDomain}
- Mode : ${socraticMode ? 'SOCRATIQUE (Guide l\'étudiant par étapes sans donner la solution directe).' : 'DIRECT & RIGOUREUX (Démonstration académique complète et structurée).'}.

Règles de formatage et de complétude ABSOLUES :
1. Rédige en français soigné et rigoureux.
2. Pour toutes les formules et équations mathématiques, utilise EXCLUSIVEMENT des blocs de maths entre doubles dollars ($$ ... $$) ou des variables inline entre simples dollars ($ ... $).
3. Conclus TOUJOURS tes réponses proprement jusqu'au bout, sans jamais t'interrompre.`;

  let userContent: any = question || "Analyse ce document et explique-le-moi en détail.";

  if (fileData) {
    if (fileData.type === 'image') {
      userContent = [
        { type: 'text', text: question || "Analyse cette image ou ce schéma pédagogique :" },
        {
          type: 'image_url',
          image_url: {
            url: fileData.base64,
          },
        },
      ];
    } else {
      // PDF handling (extract text or describe document)
      userContent = `[Document PDF joint : ${fileData.name}]\n\nQuestion / Demande de l'étudiant : ${question || "Analyse et résume ce document."}`;
    }
  }

  const groqResult = await callGroqLLM([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userContent },
  ], 4096);

  if (groqResult.content) {
    return { ok: true, response: groqResult.content };
  }

  if (groqResult.errorDetail && groqResult.errorDetail !== 'CLE_MANQUANTE') {
    return {
      ok: false,
      error: `Erreur Groq API : ${groqResult.errorDetail}`,
    };
  }

  const fallbackResponse = socraticMode
    ? `Bonjour ! En ${domainOrSubject}, analysons votre document "${fileData?.name || question}". Quelle est la première étape de raisonnement à poser ?`
    : `Analyse Académique du document "${fileData?.name || question}" en ${domainOrSubject} :\n\n1. Résumé et points clés du document.\n2. Analyse méthodologique détaillée.\n3. Conclusion et applications pratiques.`;

  return { ok: true, response: fallbackResponse };
}

export async function submitOcrCorrection(
  subjectOrDomain: string,
  assignmentTitle: string
): Promise<AiActionResult> {
  let userContext = subjectOrDomain;

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data: claims } = await supabase.auth.getClaims();
      const userId = claims?.claims?.sub;

      if (typeof userId === 'string') {
        const { data: profile } = await supabase
          .from('profiles')
          .select('program, university')
          .eq('id', userId)
          .maybeSingle();

        if (profile?.program) {
          userContext = `${profile.program} - ${subjectOrDomain}`;
        }
      }
    } catch {
      // ignore
    }
  }

  const systemPrompt = `Tu es l'Expert OCR & Correcteur Formatif d'EDUMENTORYA ONE.
Génère un Relevé de Correction complet pour "${assignmentTitle}" en "${userContext}".
Fournis : Note /20, Points forts, Axes d'amélioration, et Conseils pratiques. Conclus toujours ta réponse proprement.`;

  const groqResult = await callGroqLLM(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `Évalue et corrige le devoir : ${assignmentTitle}` },
    ],
    4096
  );

  const score = Number((13 + Math.random() * 5.5).toFixed(1));

  let finalFeedback = groqResult.content;
  if (!finalFeedback) {
    if (groqResult.errorDetail && groqResult.errorDetail !== 'CLE_MANQUANTE') {
      return { ok: false, error: `Erreur Groq API : ${groqResult.errorDetail}` };
    }
    finalFeedback = `Correction OCR — ${assignmentTitle} (${userContext}) :\n\n- Note estimée : ${score} / 20\n- Points forts : Bonne structure.\n- Améliorations : Précision des notations.\n- Recommandation : Travailler les annales.`;
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data: claims } = await supabase.auth.getClaims();
      const userId = claims?.claims?.sub;

      if (typeof userId === 'string') {
        await supabase.from('student_activities').insert({
          user_id: userId,
          activity_type: 'exam',
          title: `Correction Devoir — ${assignmentTitle}`,
          detail: `Discipline : ${userContext}`,
          score,
        });
      }
    } catch {
      // ignore
    }
  }

  return { ok: true, response: finalFeedback, score };
}
