-- MÉNAGE AVANT LE LANCEMENT — ÉTAPE 2 : NETTOYAGE (21 déc. 2026)
-- ⚠️ IRRÉVERSIBLE (sauf restauration d'une sauvegarde Supabase). Lancer seulement après l'aperçu (étape 1).
--
-- GARDE : tous les comptes (PCI, leaders, admin, portiers, développeur), les types de reconnaissances,
--         les réglages, et les 3 événements du 12 janvier 2027 et du 6 février 2027 (avec leurs villes, prix et banquets).
-- SUPPRIME : tous les billets (donc toutes les factures), les achats de banquet, l'historique des reconnaissances,
--            les 6 autres événements (avec leurs villes, prix et banquets), les documents, le carrousel,
--            les audios et leurs catégories, l'historique des campagnes de courriel et des demandes de mot de passe.
--
-- Tout se fait en UN SEUL BLOC : si une seule commande échoue, RIEN n'est supprimé.

BEGIN;

-- Les événements à supprimer : tous sauf ceux du 12 janvier et du 6 février 2027
CREATE TEMP TABLE ev_a_supprimer ON COMMIT DROP AS
  SELECT id FROM public.evenements
  WHERE date_debut::date NOT IN (DATE '2027-01-12', DATE '2027-02-06');

CREATE TEMP TABLE villes_a_supprimer ON COMMIT DROP AS
  SELECT id FROM public.evenement_villes WHERE evenement_id IN (SELECT id FROM ev_a_supprimer);

-- Sécurité : il doit rester exactement 3 événements, sinon on arrête tout
DO $$
BEGIN
  IF (SELECT count(*) FROM public.evenements WHERE id NOT IN (SELECT id FROM ev_a_supprimer)) <> 3 THEN
    RAISE EXCEPTION 'ARRÊT : il ne resterait pas exactement 3 événements. Rien n''a été supprimé.';
  END IF;
END $$;

-- 1. Billets et achats de banquet (plus aucun billet ni facture sur aucun compte)
DELETE FROM public.billets_banquets;
DELETE FROM public.billets;

-- 2. Historique des reconnaissances (les TYPES de reconnaissances sont gardés)
DELETE FROM public.reconnaissances_sur_place;
DELETE FROM public.reconnaissances_virtuel;

-- 3. Historique des campagnes de courriel
DELETE FROM public.campagnes_email;

-- 4. Détacher les portiers (comptes gardés) des événements et villes supprimés
UPDATE public.portiers_comptes SET evenement_id = NULL
  WHERE evenement_id IN (SELECT id FROM ev_a_supprimer);
UPDATE public.portiers_comptes SET evenement_ville_id = NULL
  WHERE evenement_ville_id IN (SELECT id FROM villes_a_supprimer);
UPDATE public.portiers SET evenement_id = NULL
  WHERE evenement_id IN (SELECT id FROM ev_a_supprimer);
UPDATE public.portiers SET evenement_ville_id = NULL
  WHERE evenement_ville_id IN (SELECT id FROM villes_a_supprimer);

-- 5. Un événement gardé ne doit pas pointer vers un « événement parent » supprimé
UPDATE public.evenements SET evenement_parent_id = NULL
  WHERE evenement_parent_id IN (SELECT id FROM ev_a_supprimer);

-- 6. Les 6 événements supprimés, avec leurs banquets, prix (paliers) et villes
DELETE FROM public.banquets          WHERE evenement_id IN (SELECT id FROM ev_a_supprimer);
DELETE FROM public.evenement_paliers WHERE evenement_id IN (SELECT id FROM ev_a_supprimer);
DELETE FROM public.evenement_villes  WHERE evenement_id IN (SELECT id FROM ev_a_supprimer);
DELETE FROM public.evenements        WHERE id IN (SELECT id FROM ev_a_supprimer);

-- 7. Documents, carrousel, audios (les fichiers du Storage s'effacent à la main ensuite)
DELETE FROM public.documents;
DELETE FROM public.carrousel_images;
DELETE FROM public.audios;
DELETE FROM public.audio_categories;

-- 8. Historique des demandes « mot de passe oublié »
DELETE FROM public.demandes_mot_de_passe;

COMMIT;

-- Vérification : ce qui reste
SELECT 'Événements gardés' AS quoi, string_agg(to_char(date_debut, 'YYYY-MM-DD') || ' ' || nom, ' | ' ORDER BY date_debut) AS detail, count(*) AS nombre FROM public.evenements
UNION ALL SELECT 'Comptes', NULL, count(*) FROM public.comptes
UNION ALL SELECT 'Billets', NULL, count(*) FROM public.billets
UNION ALL SELECT 'Reconnaissances (sur place + virtuel)', NULL, (SELECT count(*) FROM public.reconnaissances_sur_place) + (SELECT count(*) FROM public.reconnaissances_virtuel)
UNION ALL SELECT 'Types de reconnaissances', NULL, count(*) FROM public.reconnaissance_types
UNION ALL SELECT 'Documents + carrousel + audios', NULL, (SELECT count(*) FROM public.documents) + (SELECT count(*) FROM public.carrousel_images) + (SELECT count(*) FROM public.audios);
