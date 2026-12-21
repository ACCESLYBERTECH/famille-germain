-- Interrupteur « Ouvrir la plateforme » (tableau de bord admin)
-- false = plateforme FERMÉE (mode « en construction ») :
--   message rouge sur la connexion, « Créer un compte » fermé,
--   « Mot de passe oublié » désactivé pour tout le monde (page + API).
-- true = plateforme OUVERTE pour tout le monde.
-- Utilise la table « reglages » créée par sql/co-pci-leaders.sql.

INSERT INTO public.reglages (cle, valeur)
VALUES ('plateforme_ouverte', false)
ON CONFLICT (cle) DO NOTHING;
