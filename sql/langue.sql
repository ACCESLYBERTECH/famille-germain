-- ============================================================
-- Plateforme bilingue FR / EN — étape 1
-- Langue de chaque personne (pour ses courriels et ses PDF) — français par défaut
-- À lancer UNE fois dans Supabase > SQL Editor (projet ACCESLYBERTECH / famille-germain)
-- ============================================================
ALTER TABLE comptes ADD COLUMN IF NOT EXISTS langue text NOT NULL DEFAULT 'fr';
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'comptes_langue_check') THEN
    ALTER TABLE comptes ADD CONSTRAINT comptes_langue_check CHECK (langue IN ('fr', 'en'));
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';

-- Vérification
SELECT langue, count(*) FROM comptes GROUP BY langue;
