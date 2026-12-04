create table if not exists public.archives (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  university text not null,
  year text not null,
  exam_type text not null,
  code text not null,
  price text not null default 'Gratuit',
  duration text not null default '2h00',
  summary text not null default '',
  sample_question text not null default '',
  created_at timestamptz not null default now()
);

alter table public.archives enable row level security;

create policy "Anyone can read exam archives"
  on public.archives for select
  to anon, authenticated
  using (true);

grant select on public.archives to anon, authenticated;

-- Seed exam archives
insert into public.archives (id, title, university, year, exam_type, code, price, duration, summary, sample_question)
values
  ('11111111-1111-1111-1111-111111111111', 'Algèbre Linéaire — Partiel S3', 'UAC / FAST', '2024', 'Examen', 'MAT101', 'Premium', '2h00', 'Espaces vectoriels euclidiens, procédé de Gram-Schmidt, diagonalisation et endomorphismes symétriques.', 'Soit f l''endomorphisme de R^3 associé à la matrice A dans la base canonique. Déterminer les valeurs propres de A.'),
  ('22222222-2222-2222-2222-222222222222', 'Algorithmique & Graphes', 'EPAC', '2023', 'Concours', 'INFO202', '500 FCFA', '3h00', 'Parcours en largeur/profondeur, algorithme de Dijkstra, arbres couvrants minimaux et complexité asymptotique.', 'Construire la table de routage par Dijkstra depuis le sommet S0 et prouver l''invariant de boucle.'),
  ('33333333-3333-3333-3333-333333333333', 'Physique Ondulatoire', 'UAC / FAST', '2024', 'TD Corrigé', 'PHY201', 'Gratuit', '1h30', 'Propagation des ondes mécaniques, équation de d''Alembert, ondes stationnaires et interférences.', 'Établir l''équation de propagation sur une corde tendue soumise à une tension T0 et masse linéique μ.'),
  ('44444444-4444-4444-4444-444444444444', 'Analyse Mathématique & Séries', 'UAC / FAST', '2023', 'Examen', 'MAT201', '500 FCFA', '2h30', 'Intégrales généralisées, séries numériques, séries entières et développements asymptotiques.', 'Étudier la convergence absolue et simple de la série de terme général (-1)^n / (n + √n).'),
  ('55555555-5555-5555-5555-555555555555', 'Statistique Descriptive & Gestion', 'ENEAM', '2024', 'Partiel', 'STAT104', 'Premium', '2h00', 'Indicateurs de dispersion, régression linéaire par moindres carrés, indices synthétiques.', 'Déterminer la droite d''ajustement de Y en X et interpréter le coefficient de corrélation r.'),
  ('66666666-6666-6666-6666-666666666666', 'Probabilités & Variables Aléatoires', 'UAC / FAST', '2024', 'TD Corrigé', 'MAT205', 'Gratuit', '2h00', 'Lois usuelles discrètes et continues, théorème central limite, inégalité de Bienaymé-Tchebychev.', 'Une variable X suit une loi binomiale B(n, p). Calculer l''espérance et la variance de 2X - 3.'),
  ('77777777-7777-7777-7777-777777777777', 'Mathématiques — Série D (Session Normale)', 'BAC', '2024', 'Examen National', 'BAC-D', 'Gratuit', '4h00', 'Nombres complexes, géométrie dans l''espace, étude complète de fonction exponentielle et probabilités.', 'Résoudre dans C l''équation z^2 - (4 + 2i)z + 3 + 4i = 0 et interpréter géométriquement les affixes.')
on conflict (id) do nothing;
