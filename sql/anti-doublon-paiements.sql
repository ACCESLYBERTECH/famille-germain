-- ============================================================
-- Anti-doublon des paiements Stripe (webhook + page de confirmation)
-- ============================================================
-- Après un paiement, les billets sont créés par le PREMIER qui arrive :
-- la page de confirmation ou le webhook Stripe. Ces index garantissent qu'il
-- n'y aura jamais deux fois le même billet, même s'ils arrivent en même temps.
-- Les billets sans frais et offerts (sans paiement Stripe) ne sont pas touchés.

-- 1. Vérification (doit donner 0 ligne avant de créer les index)
SELECT 'billets' AS table_, stripe_payment_intent_id, nom_pci, count(*)
FROM public.billets WHERE stripe_payment_intent_id IS NOT NULL
GROUP BY stripe_payment_intent_id, nom_pci HAVING count(*) > 1
UNION ALL
SELECT 'billets_banquets', stripe_payment_intent_id, NULL, count(*)
FROM public.billets_banquets WHERE stripe_payment_intent_id IS NOT NULL
GROUP BY stripe_payment_intent_id HAVING count(*) > 1;

-- 2. Les index
CREATE UNIQUE INDEX IF NOT EXISTS billets_paiement_nom_unique
  ON public.billets (stripe_payment_intent_id, nom_pci)
  WHERE stripe_payment_intent_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS billets_banquets_paiement_unique
  ON public.billets_banquets (stripe_payment_intent_id)
  WHERE stripe_payment_intent_id IS NOT NULL;
