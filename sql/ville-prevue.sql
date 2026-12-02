-- Ville prévue SUR PLACE (événements à plusieurs villes)
-- Prévision seulement : le billet reste valide dans toutes les villes.
-- Le décompte réel de chaque salle reste celui du scan (scanne_ville_id).

ALTER TABLE public.billets ADD COLUMN IF NOT EXISTS ville_prevue_id uuid;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'billets_ville_prevue_id_fkey') THEN
    ALTER TABLE public.billets
      ADD CONSTRAINT billets_ville_prevue_id_fkey
      FOREIGN KEY (ville_prevue_id) REFERENCES public.evenement_villes(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS billets_ville_prevue_id_idx ON public.billets (ville_prevue_id);

NOTIFY pgrst, 'reload schema';
