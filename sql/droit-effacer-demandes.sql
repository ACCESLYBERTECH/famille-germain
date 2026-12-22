-- ============================================================
-- Droit d'effacer une demande refusée (bouton « Effacer la demande » de la gestion des PCI)
-- ============================================================
-- Le serveur du site (service_role) n'avait pas le droit DELETE sur la table comptes.
-- On le lui donne, à LUI SEULEMENT : les navigateurs (anon, authenticated) ne peuvent toujours rien effacer.
-- La protection « on n'efface jamais un PCI » reste dans le code : /api/admin/effacer-demande
-- refuse tout compte qui n'est pas au statut « refuse », et seuls l'admin et le développeur y ont accès.
GRANT DELETE ON public.comptes TO service_role;
