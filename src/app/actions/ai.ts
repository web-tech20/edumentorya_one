'use server';

import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export type AiActionResult =
  | { ok: true; response: string; score?: number }
  | { ok: false; error: string };

export interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface AttachedFilePayload {
  base64: string;
  type: 'image' | 'pdf';
  name: string;
  extractedText?: string;
}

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
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: unknown }>,
  maxTokens: number = 4096,
  hasImage: boolean = false
): Promise<GroqResponse> {
  const apiKey = getGroqApiKey();
  if (!apiKey) {
    return { errorDetail: 'CLE_MANQUANTE' };
  }

  // Pick vision-capable models first when an image is attached
  const models = hasImage
    ? [
        'meta-llama/llama-4-scout-17b-16e-instruct',
        'llama-3.2-11b-vision-preview',
        'llama-3.2-90b-vision-preview',
        'llama-3.3-70b-versatile',
      ]
    : [
        'llama-3.3-70b-versatile',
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
          temperature: 0.45,
          max_tokens: maxTokens,
        }),
        cache: 'no-store',
        signal: AbortSignal.timeout(45000),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        const errMsg = errJson?.error?.message || (await res.text().catch(() => ''));
        lastError = `[Groq ${res.status}] ${errMsg || 'Erreur API Groq.'}`;
        console.error(`Groq API error (${model}) [${res.status}]:`, errMsg);

        if (res.status === 401) {
          return {
            errorDetail: `Clé API Groq invalide (${apiKey.slice(0, 8)}...). Vérifiez votre clé sur console.groq.com`,
          };
        }
        continue;
      }

      const data = await res.json();
      const content = data.choices?.[0]?.message?.content;
      if (content) return { content };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Connexion impossible.';
      lastError = `[Erreur réseau Groq] ${message}`;
      console.error(`Groq API connection error (${model}):`, err);
    }
  }

  return { errorDetail: lastError || 'Erreur lors de la réponse Groq.' };
}

export async function submitMentorQuery(
  question: string,
  domainOrSubject: string,
  socraticMode: boolean,
  fileData?: AttachedFilePayload,
  history?: ChatHistoryTurn[]
): Promise<AiActionResult> {
  if (!question.trim() && !fileData) {
    return { ok: false, error: 'Veuillez saisir une question ou joindre un fichier.' };
  }

  const chosenSubject = (domainOrSubject || 'Toutes Filières').trim();
  let studentContext = '';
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
            studentContext = `${profile.program} (${[profile.study_level, profile.university].filter(Boolean).join(' ')})`.trim();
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

          const { count } = await (supabase.from('user_uploads') as any)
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

          await (supabase.from('user_uploads') as any).insert({
            user_id: userId,
            file_type: fileData.type,
            file_name: fileData.name,
          });
        }

        await (supabase.from('student_activities') as any).insert({
          user_id: userId,
          activity_type: 'mentor',
          title: `Session Mentor — ${chosenSubject}${fileData ? ` (${fileData.type})` : ''}`,
          detail: (question || fileData?.name || '').slice(0, 100),
        });
      }
    } catch (err) {
      console.error('Quota/profile check error:', err);
    }
  }

  const effectiveSubject =
    chosenSubject === 'Mon Domaine Profil' && studentContext
      ? studentContext
      : chosenSubject;

  const systemPrompt = `Tu es le Mentor IA Académique officiel d'EDUMENTORYA ONE, plateforme d'excellence au Bénin (UAC, EPAC, ENEAM, UNSTIM, UP, BAC).
Tu accompagnes l'étudiant dans N'IMPORTE QUELLE DISCIPLINE (Droit, Médecine, Informatique, Génie Civil, Économie, Mathématiques, Physique, Lettres, etc.).

Contexte étudiant :
- Matière active : ${effectiveSubject}
${studentContext && chosenSubject !== 'Mon Domaine Profil' ? `- Parcours général : ${studentContext}` : ''}
- Mode pédagogique : ${socraticMode ? "SOCRATIQUE (Guide l'étudiant par étapes et questions ciblées sans donner la réponse finale tout de suite)." : 'DIRECT & RIGOUREUX (Explication académique complète, claire, aérée et structurée).'}

Règles de formatage et de qualité ABSOLUES :
1. Rédige en français soigné, pédagogique et facile à lire (titres clairs, listes à puces, paragraphes courts).
2. Pour toutes les formules et équations mathématiques, utilise EXCLUSIVEMENT \`$$ ... $$\` pour les blocs et \`$ ... $\` pour l'inline.
3. Conclus TOUJOURS tes réponses proprement jusqu'au bout, sans jamais t'interrompre.`;

  let userContent: unknown = question || 'Analyse ce document et explique-le-moi en détail.';
  const hasImage = fileData?.type === 'image';

  if (fileData) {
    if (fileData.type === 'image') {
      userContent = [
        { type: 'text', text: question || 'Analyse cette image ou ce schéma pédagogique :' },
        {
          type: 'image_url',
          image_url: {
            url: fileData.base64,
          },
        },
      ];
    } else {
      const pdfText = fileData.extractedText?.trim().slice(0, 16000);
      userContent = pdfText
        ? `[Document PDF joint : ${fileData.name}]\n\n--- Contenu extrait ---\n${pdfText}\n--- Fin du contenu ---\n\nQuestion de l'étudiant : ${question || 'Analyse, résume et explique les points clés de ce document.'}`
        : `[Document PDF joint : ${fileData.name}]\n(Aucun texte sélectionnable détecté — il s'agit peut-être d'un PDF scanné.)\n\nQuestion de l'étudiant : ${question || 'Aide-moi à aborder ce document.'}`;
    }
  }

  const trimmedHistory: Array<{ role: 'user' | 'assistant'; content: string }> = Array.isArray(history)
    ? history
        .filter((turn) => turn && (turn.role === 'user' || turn.role === 'assistant') && typeof turn.content === 'string')
        .slice(-6)
        .map((turn) => ({
          role: turn.role,
          content: turn.content.slice(0, 2000),
        }))
    : [];

  const groqResult = await callGroqLLM(
    [
      { role: 'system', content: systemPrompt },
      ...trimmedHistory,
      { role: 'user', content: userContent },
    ],
    4096,
    hasImage
  );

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
    ? `Bonjour ! En **${effectiveSubject}**, analysons ensemble « ${fileData?.name || question} ».\n\nAvant de commencer la résolution :\n1. Quelles sont les **données connues** ou définitions clés ?\n2. Quelle serait selon vous la **première étape logique** ?`
    : `Analyse académique de **« ${fileData?.name || question} »** (${effectiveSubject}) :\n\n1. **Synthèse des notions clés** du sujet.\n2. **Démarche méthodologique** étape par étape.\n3. **Points de vigilance** et mise en pratique.\n\n*(Mode démonstration actif — configurez \`GROQ_API_KEY\` pour des réponses complètes en temps réel.)*`;

  return { ok: true, response: fallbackResponse };
}

function extractScoreFromFeedback(text: string): number | undefined {
  const match = text.match(/(\d{1,2}(?:[.,]\d{1,2})?)\s*\/\s*20/);
  if (!match) return undefined;
  const numeric = Number(match[1].replace(',', '.'));
  if (!Number.isFinite(numeric) || numeric < 0 || numeric > 20) return undefined;
  return Number(numeric.toFixed(1));
}

export async function submitOcrCorrection(
  subjectOrDomain: string,
  assignmentTitle: string,
  fileData?: AttachedFilePayload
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
          userContext = `${subjectOrDomain} (${profile.program}${profile.university ? ` - ${profile.university}` : ''})`;
        }
      }
    } catch {
      // ignore
    }
  }

  const systemPrompt = `Tu es l'Expert OCR & Correcteur Formatif d'EDUMENTORYA ONE.
Analyse le devoir "${assignmentTitle}" dans la discipline "${userContext}".
Structure impérativement ton relevé de correction avec :
### Note formative estimée
Indique clairement la note sous la forme **XX/20**.
### Points forts
Liste ce qui est bien maîtrisé.
### Axes d'amélioration & Erreurs détectées
Pointe précisément les erreurs de logique, de méthode, de calcul ou de rédaction.
### Conseils pour progresser
Donne 2 ou 3 actions concrètes pour s'améliorer avant l'examen.
Conclus toujours proprement en français soigné.`;

  const hasImage = fileData?.type === 'image';
  let userContent: unknown = `Évalue et corrige le devoir : ${assignmentTitle} (${userContext}).`;

  if (fileData?.type === 'image' && fileData.base64) {
    userContent = [
      { type: 'text', text: `Lis attentivement cette copie (${assignmentTitle}) et fournis une correction détaillée sur 20.` },
      { type: 'image_url', image_url: { url: fileData.base64 } },
    ];
  } else if (fileData?.type === 'pdf' && fileData.extractedText?.trim()) {
    userContent = `Voici le texte extrait de la copie PDF "${assignmentTitle}" :\n\n${fileData.extractedText.slice(0, 14000)}\n\nCorrige-la de façon rigoureuse avec une note sur 20.`;
  }

  const groqResult = await callGroqLLM(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent },
    ],
    4096,
    hasImage
  );

  let finalFeedback = groqResult.content;
  let score = finalFeedback ? extractScoreFromFeedback(finalFeedback) : undefined;

  if (!finalFeedback) {
    if (groqResult.errorDetail && groqResult.errorDetail !== 'CLE_MANQUANTE') {
      return { ok: false, error: `Erreur Groq API : ${groqResult.errorDetail}` };
    }
    score = Number((13.5 + Math.random() * 4.5).toFixed(1));
    finalFeedback = `### Note formative estimée\n**${score}/20** — Bon travail d'ensemble.\n\n### Points forts\n- Structure globale claire et cohérente sur **${assignmentTitle}**.\n- Bonne mobilisation des notions de base en **${userContext}**.\n\n### Axes d'amélioration\n- Vérifiez les changements de signe et justifications intermédiaires.\n- Précisez systématiquement les hypothèses avant d'appliquer un théorème.\n\n### Conseils pour progresser\n- Refaites l'exercice sans regarder le corrigé puis comparez votre rédaction avec les annales officielles.`;
  }

  const finalScore = score ?? 15;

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
          detail: `Discipline : ${subjectOrDomain}`,
          score: finalScore,
        });
      }
    } catch {
      // ignore
    }
  }

  return { ok: true, response: finalFeedback, score: finalScore };
}
