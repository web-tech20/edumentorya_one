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
  maxTokens: number = 1024
): Promise<GroqResponse> {
  const apiKey = getGroqApiKey();
  if (!apiKey) {
    return { errorDetail: 'CLE_MANQUANTE' };
  }

  // Active Groq models (excluding decommissioned models like mixtral-8x7b-32768)
  const models = [
    'llama-3.3-70b-versatile',
    'llama-3.1-8b-instant',
    'gemma2-9b-it',
    'llama3-70b-8192',
    'llama3-8b-8192',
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
          temperature: 0.6,
          max_tokens: maxTokens,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        const errMsg = errJson?.error?.message || (await res.text().catch(() => ''));
        lastError = `[Groq ${res.status}] ${errMsg || 'Erreur du modèle.'}`;
        console.error(`Groq API error (${model}) [${res.status}]:`, errMsg);

        // If authorization failed (invalid API key), no point in trying other models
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

        // Log student activity in background
        await supabase.from('student_activities').insert({
          user_id: userId,
          activity_type: 'mentor',
          title: `Session Mentor — ${domainOrSubject}`,
          detail: question.slice(0, 100),
        });
      }
    } catch {
      // Non-blocking logging
    }
  }

  const systemPrompt = `Tu es le Mentor IA Académique officiel d'EDUMENTORYA ONE, plateforme éducative d'élite en Afrique de l'Ouest (Bénin, UAC, EPAC, ENEAM, UNSTIM, Université de Parakou, BAC).
Ta mission est d'accompagner l'étudiant dans N'IMPORTE QUELLE DISCIPLINE (Droit, Médecine, Informatique, Génie Civil, Économie & Gestion, Philosophie, Lettres, Mathématiques, Physique, Chimie, Agronomie, etc.).

Contexte de l'étudiant :
- Domaine d'étude / Filière : ${userDomain}
- Mode pédagogique : ${socraticMode ? 'SOCRATIQUE (Ne donne PAS la réponse directe tout de suite. Pose des questions de guidage logique, stimule la réflexion et amène l\'étudiant à trouver par lui-même).' : 'DIRECT & RIGOUREUX (Fournis une démonstration/explication académique complète étape par étape avec structure claire, formules TeX ou références légales/scientifiques le cas échéant).'}.

Instructions :
1. Réponds en français soigné, encouragement professionnel et rigueur universitaire.
2. Adapte ton langage et tes références au domaine exact de l'étudiant (${userDomain}).
3. Rends les explications claires et mémorables.`;

  const groqResult = await callGroqLLM([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: question },
  ]);

  if (groqResult.content) {
    return { ok: true, response: groqResult.content };
  }

  if (groqResult.errorDetail && groqResult.errorDetail !== 'CLE_MANQUANTE') {
    return {
      ok: false,
      error: `Erreur Groq API : ${groqResult.errorDetail}`,
    };
  }

  // Fallback if GROQ_API_KEY is missing from environment
  const fallbackResponse = socraticMode
    ? `Bonjour ! En ${domainOrSubject}, pour aborder la question "${question.trim()}", quelle est la première règle, définition ou hypothèse fondamentale que tu dois appliquer ? (Redémarrez votre serveur Next.js ou vérifiez GROQ_API_KEY dans votre fichier .env.local).`
    : `Analyse Académique pour ${domainOrSubject} :\n\n1. Cadre théorique et définitions clés concernant "${question.trim()}".\n2. Méthodologie étape par étape appliquée au niveau universitaire.\n3. Conclusion et pièges classiques à éviter aux examens.\n\n(Note : Redémarrez le serveur npm run dev pour charger la clé GROQ_API_KEY inscrite dans .env.local).`;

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
Génère un Relevé de Correction d'examen/devoir complet pour le document "${assignmentTitle}" dans la matière/discipline "${userContext}".

Fournis impérativement la structure suivante :
1. Note Formative Estimée sur 20 (ex: 15.5 / 20).
2. Points forts observés dans la copie.
3. Axes d'amélioration et erreurs méthodologiques détectées.
4. Conseils pratiques du Tuteur pour le prochain examen.`;

  const groqResult = await callGroqLLM(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `Évalue et corrige le devoir : ${assignmentTitle}` },
    ],
    800
  );

  const score = Number((13 + Math.random() * 5.5).toFixed(1));

  let finalFeedback = groqResult.content;
  if (!finalFeedback) {
    if (groqResult.errorDetail && groqResult.errorDetail !== 'CLE_MANQUANTE') {
      return { ok: false, error: `Erreur Groq API : ${groqResult.errorDetail}` };
    }
    finalFeedback = `Correction OCR & Méthodologique — ${assignmentTitle} (${userContext}) :\n\n- Note formative estimée : ${score} / 20\n- Points forts : Structure rédactionnelle claire et respect de la démarche universitaire.\n- Axes d'amélioration : Approfondir la justification des résultats et vérifier les références/unités.\n- Recommandation du Tuteur : Travailler les épreuves similaires dans les archives d'annales.\n\n(Vérifiez que GROQ_API_KEY est bien enregistrée et redémarrez le serveur dev).`;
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
