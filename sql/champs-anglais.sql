-- =====================================================================
-- Bilingue FR/EN : champs anglais du contenu écrit par l'admin
-- Tous facultatifs : si un champ anglais est vide, le français est affiché.
-- Ne modifie aucune donnée existante. Peut être relancé sans danger.
-- =====================================================================

-- Événements et banquets
ALTER TABLE evenements ADD COLUMN IF NOT EXISTS nom_en text;
ALTER TABLE evenements ADD COLUMN IF NOT EXISTS description_en text;
ALTER TABLE banquets   ADD COLUMN IF NOT EXISTS nom_en text;

-- Documents : titre anglais + lien vers la version anglaise du document
-- (les deux versions sont offertes à tout le monde, peu importe la langue)
ALTER TABLE documents ADD COLUMN IF NOT EXISTS titre_en text;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS url_en text;

-- Audios et leurs catégories
ALTER TABLE audios           ADD COLUMN IF NOT EXISTS titre_en text;
ALTER TABLE audios           ADD COLUMN IF NOT EXISTS description_en text;
ALTER TABLE audio_categories ADD COLUMN IF NOT EXISTS nom_en text;

-- Carrousel de l'accueil : image anglaise + texte du bouton en anglais
ALTER TABLE carrousel_images ADD COLUMN IF NOT EXISTS url_en text;
ALTER TABLE carrousel_images ADD COLUMN IF NOT EXISTS texte_bouton_en text;

-- Marketing : historique des campagnes (sujet anglais)
ALTER TABLE campagnes_email ADD COLUMN IF NOT EXISTS sujet_en text;

NOTIFY pgrst, 'reload schema';

-- Vérification : doit afficher 11 lignes
SELECT table_name, column_name
FROM information_schema.columns
WHERE table_schema = 'public'
  AND column_name IN ('nom_en', 'description_en', 'titre_en', 'url_en', 'texte_bouton_en', 'sujet_en')
ORDER BY table_name, column_name;
