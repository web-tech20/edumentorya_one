'use server';

import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export type AiActionResult =
  | { ok: true; response: string; score?: number }
  | { ok: false; error: string };

export async function submitMentorQuery(question: string, subject: string, socraticMode: boolean): Promise<AiActionResult> {
  if (!question.trim()) {
    return { ok: false, error: 'La question ne peut pas être vide.' };
  }

  // Simulate or call AI mentor reasoning with academic precision for West African curriculum
  const academicResponses: Record<string, string> = {
    Algèbre: socraticMode
      ? `Bonjour ! Pour diagonaliser cette matrice $A$, commence par calculer son polynôme caractéristique $P(\\lambda) = \\det(A - \\lambda I)$. Quelles sont les valeurs propres que tu trouves ?`
      : `Voici la résolution détaillée :\n1. Calcul du polynôme caractéristique : $\\det(A - \\lambda I) = 0$.\n2. Recherche des sous-espaces propres associés à chaque valeur propre.\n3. Conclusion sur la diagonalisabilité.`,
    Algorithmique: socraticMode
      ? `Analysons le graphe. Si tu appliques l'algorithme de Dijkstra, quel sommet traites-tu en premier après le sommet source $S_0$ ?`
      : `Résolution algorithmique :\n1. Initialisation des distances à $\\infty$.\n2. Utilisation d'une file de priorité.\n3. Complexité en $O((V + E) \\log V)$.`,
    Physique: socraticMode
      ? `Pour l'équation de d'Alembert sur la corde, applique la relation fondamentale de la dynamique (RFD) sur un petit élément de corde de longueur $dx$. Qu'obtiens-tu ?`
      : `Démonstration physique :\n1. Bilan des forces de tension.\n2. Projection suivant l'axe transversal.\n3. Obtention de l'équation des cordes vibrantes.`,
    Analyse: socraticMode
      ? `Pour étudier cette série de fonctions, as-tu pensé à appliquer le critère spécial des séries alternées (CSA) ?`
      : `Étude de convergence :\n1. Vérification des hypothèses du CSA (décroissance et limite nulle).\n2. Conclusion sur la convergence simple et uniforme.`,
  };

  const responseText = academicResponses[subject] || `Analyse académique pour "${subject}" : Pour résoudre ce problème rigoureusement, décomposons chaque hypothèse et appliquons les théorèmes fondamentaux.`;

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data: claims } = await supabase.auth.getClaims();
      const userId = claims?.claims?.sub;

      if (typeof userId === 'string') {
        await supabase.from('student_activities').insert({
          user_id: userId,
          activity_type: 'mentor',
          title: `Session Tuteur — ${subject}`,
          detail: question.slice(0, 100),
        });
      }
    } catch {
      // Non-blocking logging
    }
  }

  return { ok: true, response: responseText };
}

export async function submitOcrCorrection(subject: string, assignmentTitle: string): Promise<AiActionResult> {
  const score = Number((12 + Math.random() * 6).toFixed(1)); // Score format /20
  const feedback = `Correction OCR & Méthodologique — ${assignmentTitle} (${subject}) :\n\n- Note formative estimée : ${score} / 20\n- Points forts : Rigueur dans la pose des équations et clarté de la rédaction.\n- Axe d'amélioration : Attention aux conditions aux limites et aux unités dans l'application numérique finale.\n- Recommandation du Tuteur : Revoir les exercices types sur ce chapitre dans la bibliothèque d'annales.`;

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
          detail: `Matière : ${subject}`,
          score,
        });
      }
    } catch {
      // Non-blocking logging
    }
  }

  return { ok: true, response: feedback, score };
}
