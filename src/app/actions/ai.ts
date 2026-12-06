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
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  maxTokens: number = 8192
): Promise<GroqResponse> {
  const apiKey = getGroqApiKey();
  if (!apiKey) {
    return { errorDetail: 'CLE_MANQUANTE' };
  }

  // Active Groq production & migration models
  const models = [
    'openai/gpt-oss-120b',
    'openai/gpt-oss-20b',
    'qwen/qwen3.8-27b',
    'llama-3.3-70b-versatile',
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
  socraticMode: boolean
): Promise<AiActionResult> {
  if (!question.trim()) {
    return { ok: false, error: 'La question ne peut pas être vide.' };
  }

  let userDomain = domainOrSubject || 'Toutes Filières (Enseignement Supérieur)';

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data: claims } = await supabase.auth.getClaims();
      const userId = claims?.claims?.sub;

      if (typeof userId === 'string') {
        const { data: profile } = await supabase
          .from('profiles')
          .select('program, university, study_level')
          .eq('id', userId)
          .maybeSingle();

        if (profile?.program) {
          userDomain = `${profile.program} (${profile.study_level || ''} ${profile.university || ''})`.trim();
        }

        await supabase.from('student_activities').insert({
          user_id: userId,
          activity_type: 'mentor',
          title: `Session Mentor — ${domainOrSubject}`,
          detail: question.slice(0, 100),
        });
      }
    } catch {
      // Non-blocking
    }
  }

  const systemPrompt = `Tu es le Mentor IA Académique officiel d'EDUMENTORYA ONE, plateforme d'élite au Bénin (UAC, EPAC, ENEAM, UNSTIM, etc.).
Tu accompagnes l'étudiant dans N'IMPORTE QUELLE DISCIPLINE (Droit, Médecine, Informatique, Génie Civil, Économie, Mathématiques, Physique, Lettres, etc.).

Contexte étudiant :
- Domaine : ${userDomain}
- Mode : ${socraticMode ? 'SOCRATIQUE (Guide l\'étudiant par étapes sans donner la solution directe).' : 'DIRECT & RIGOUREUX (Démonstration académique complète et structurée).'}.

Règles de formatage et de complétude ABSOLUES :
1. Rédige en français soigné et rigoureux.
2. Pour toutes les formules et équations mathématiques, utilise EXCLUSIVEMENT des blocs de maths entre doubles dollars ($$ ... $$) ou des variables inline entre simples dollars ($ ... $). N'utilise JAMAIS de parenthèses ou crochets LaTeX bruts (\(...\) ou \[...\]) qui s'affichent mal.
3. Conclus TOUJOURS tes réponses proprement jusqu'au bout, avec une conclusion complète, sans jamais t'interrompre en cours de route.`;

  const groqResult = await callGroqLLM([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: question },
  ], 8192);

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
    ? `Bonjour ! En ${domainOrSubject}, pour aborder "${question.trim()}", quelle est la première définition ou hypothèse fondamentale à poser ? (Vérifiez votre clé GROQ_API_KEY dans .env.local).`
    : `Analyse Académique pour ${domainOrSubject} :\n\n1. Définitions et cadre théorique de "${question.trim()}".\n2. Méthodologie et démonstration étape par étape.\n3. Conclusion et synthèse.\n\n(Vérifiez votre clé GROQ_API_KEY dans .env.local).`;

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
          activity_type: 'correction',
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
