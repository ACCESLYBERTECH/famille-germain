-- MÉNAGE AVANT LE LANCEMENT — ÉTAPE 1 : APERÇU (LECTURE SEULEMENT, NE SUPPRIME RIEN)
-- Affiche en un seul tableau :
--   A) chaque événement : GARDER (12 janvier 2027 et 6 février 2027) ou SUPPRIMER
--   B) le nombre de lignes de chaque table qui sera vidée
--   C) les liens (clés étrangères) vers les tables touchées, pour ne rien oublier
--   D) le nombre de fichiers dans chaque dossier de stockage (Storage)

WITH ev AS (
  SELECT e.id, e.nom, e.date_debut,
         CASE WHEN e.date_debut::date IN (DATE '2027-01-12', DATE '2027-02-06') THEN 'GARDER' ELSE 'SUPPRIMER' END AS decision
  FROM public.evenements e
)
SELECT 'A) Événement' AS section,
       decision || ' — ' || to_char(date_debut, 'YYYY-MM-DD') || ' — ' || nom AS detail,
       (SELECT count(*) FROM public.billets b WHERE b.evenement_id = ev.id) AS nombre
FROM ev

UNION ALL SELECT 'B) Table à vider', 'billets (et factures)', count(*) FROM public.billets
UNION ALL SELECT 'B) Table à vider', 'billets_banquets', count(*) FROM public.billets_banquets
UNION ALL SELECT 'B) Table à vider', 'reconnaissances_sur_place', count(*) FROM public.reconnaissances_sur_place
UNION ALL SELECT 'B) Table à vider', 'reconnaissances_virtuel', count(*) FROM public.reconnaissances_virtuel
UNION ALL SELECT 'B) Table à vider', 'documents', count(*) FROM public.documents
UNION ALL SELECT 'B) Table à vider', 'carrousel_images', count(*) FROM public.carrousel_images
UNION ALL SELECT 'B) Table à vider', 'audios', count(*) FROM public.audios
UNION ALL SELECT 'B) Table à vider', 'audio_categories', count(*) FROM public.audio_categories
UNION ALL SELECT 'B) Table à vider', 'campagnes_email', count(*) FROM public.campagnes_email
UNION ALL SELECT 'B) Table à vider', 'demandes_mot_de_passe', count(*) FROM public.demandes_mot_de_passe
UNION ALL SELECT 'B) À garder', 'comptes (PCI, leaders, admin, portiers)', count(*) FROM public.comptes
UNION ALL SELECT 'B) À garder', 'portiers_comptes', count(*) FROM public.portiers_comptes
UNION ALL SELECT 'B) À garder', 'reconnaissance_types', count(*) FROM public.reconnaissance_types

UNION ALL
SELECT 'C) Lien', tc.table_name || '.' || kcu.column_name || ' → ' || ccu.table_name, NULL
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage ccu ON tc.constraint_name = ccu.constraint_name AND tc.table_schema = ccu.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = 'public'
  AND ccu.table_name IN ('evenements', 'evenement_villes', 'evenement_paliers', 'banquets', 'billets', 'documents', 'audios', 'audio_categories', 'carrousel_images', 'campagnes_email')

UNION ALL
SELECT 'D) Fichiers Storage', bucket_id, count(*) FROM storage.objects GROUP BY bucket_id

ORDER BY 1, 2;
