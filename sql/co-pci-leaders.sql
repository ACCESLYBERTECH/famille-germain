-- =====================================================================
-- Les leaders peuvent ajouter ou modifier le co-PCI (fonction temporaire)
-- À lancer UNE fois dans Supabase > SQL Editor (projet famille-germain)
-- Peut être relancé sans danger. Ne modifie aucune donnée existante.
-- =====================================================================

-- 1) Réglages du site (interrupteurs que l'admin ouvre ou ferme)
CREATE TABLE IF NOT EXISTS reglages (
  cle         text PRIMARY KEY,
  valeur      boolean NOT NULL DEFAULT false,
  modifie_le  timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE reglages ENABLE ROW LEVEL SECURITY;
-- Lecture par les comptes connectés ; écriture seulement par le serveur (route admin)
DROP POLICY IF EXISTS reglages_lecture ON reglages;
CREATE POLICY reglages_lecture ON reglages FOR SELECT TO authenticated USING (true);
GRANT SELECT ON reglages TO authenticated;
GRANT ALL ON reglages TO service_role;

-- Interrupteur fermé au départ
INSERT INTO reglages (cle, valeur) VALUES ('leaders_modifient_co_pci', false)
ON CONFLICT (cle) DO NOTHING;

-- 2) Trace : qui a modifié le co-PCI en dernier, et quand
ALTER TABLE comptes ADD COLUMN IF NOT EXISTS co_pci_modifie_par uuid REFERENCES comptes(id) ON DELETE SET NULL;
ALTER TABLE comptes ADD COLUMN IF NOT EXISTS co_pci_modifie_le timestamptz;

NOTIFY pgrst, 'reload schema';

-- Vérification : doit afficher leaders_modifient_co_pci | false
SELECT cle, valeur FROM reglages;
