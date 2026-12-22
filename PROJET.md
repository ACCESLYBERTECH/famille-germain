# PROJET ACCESLYBERTECH — Famille Germain Yager Group

## Vue d'ensemble
Plateforme web privée full-stack pour la gestion des événements, billets, membres et communications du réseau PCI Famille Germain – Yager Group (Amway).

## Informations générales
- **Client :** Famille Germain – Yager Group
- **Développeur :** Mario
- **GitHub :** Org `ACCESLYBERTECH`, repo `famille-germain` (public)
- **Production :** **https://www.acceslybertech.com** (en ligne depuis le 23 nov. 2026 ; `acceslybertech.com` redirige vers le www)
- **Adresse Vercel (toujours active, pour tests) :** https://famille-germain.vercel.app
- **Domaine :** acceslybertech.com — zone DNS chez WHC (cPanel → Zone Editor)

---

## Stack technique
- **Frontend/Backend :** Next.js 16.2.7 (TypeScript, App Router, Tailwind CSS, src/)
- **Base de données :** Supabase (Auth + PostgreSQL + Storage)
- **Paiements :** Stripe (deux comptes séparés : billets + banquets)
- **Emails :** Resend (domaine acceslybertech.com vérifié dans WHC DNS)
- **Déploiement :** Vercel **Pro**
- **Abonnements (depuis le 23 nov. 2026) :** Vercel Pro (20 $ US/mois), Supabase Pro (25 $ US/mois), Resend Pro Transactional (20 $ US/mois, pas de limite de 100/jour) — GitHub reste gratuit
- **IDE :** VS Code avec terminal intégré, Windows

---

## Couleurs de marque
```
Navy  : #1A2535
Gold  : #C9A84C
Cream : #F5F3EE
Green : #4CAF7D
Blue  : #2E86C1
Red   : #E57373
```

---

## Terminologie imposée
- **"PCI"** — jamais "membre"
- **"sans frais"** — jamais "gratuit"
- **"Billet offert"** — billet gratuit donné par l'admin
- **"HE"** — Heure de l'Est
- **"Yager Group"** — jamais traduit
- **En anglais** : PCI → **IBO** · Platines et plus → **Platinum and up** · sans frais → **No charge** · Billet offert → **Complimentary ticket** · Sur place → **On site** · La Famille Germain → **Germain Family** (les logos ne changent pas) · HE → **ET**

---

## Rôles utilisateurs
- `pci` — membre standard
- `leader` — leader avec accès Platines et plus
- `portier` — compte indépendant pour scanner les billets
- `admin` — accès complet à tout
- `developpeur` — compte séparé du développeur (Mario). Voir section « Rôle développeur »

## Statuts de compte (`comptes.statut`)
- `en_attente` — inscription pas encore traitée
- `actif` — compte normal
- `inactif` — retiré des listes actives ; **billets, banquets et historique conservés**. Peut se connecter et voir « Mes billets », ne peut plus acheter. Leader inactif = plus d'accès à Platines et plus
- `refuse` — inscription refusée (bouton Refuser, avec confirmation). Invisible dans les onglets ; la personne ne peut ni se connecter ni se réinscrire tant que la demande existe → section **« PCI refusés »** au bas de Gestion PCI : Approuver ou **Effacer la demande** (compte + accès de connexion, `/api/admin/effacer-demande`, seulement si statut `refuse`)
- Contrainte SQL `comptes_statut_check`
- **Ne jamais effacer un PCI** : on le rend Inactif (historique des ventes avec les noms). Seule exception : une demande refusée (ou un compte de test passé en `refuse`), effacée avec le bouton — jamais par un DELETE SQL (l'accès de connexion resterait orphelin)

---

## Variables d'environnement (.env.local)
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Stripe — Billets (compte principal)
STRIPE_SECRET_KEY=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=

# Stripe — Banquet (compte séparé)
STRIPE_BANQUET_SECRET_KEY=
NEXT_PUBLIC_STRIPE_BANQUET_PUBLISHABLE_KEY=
STRIPE_BANQUET_PUBLISHABLE_KEY=
STRIPE_BANQUET_WEBHOOK_SECRET=

RESEND_API_KEY=
NEXT_PUBLIC_APP_URL=https://famille-germain.vercel.app
```

---

## Base de données Supabase — Tables principales

### comptes
```sql
id UUID, courriel, role ('pci'|'leader'|'portier'|'admin'|'developpeur'), prenom_1, nom_1, prenom_2, nom_2,
numero_amway, date_inscription_amway, adresse, ville, province,
pays, code_postal, telephone, leader_id, statut,
periode_sf_debut, periode_sf_fin, consentement_communications,
groupe, photo_url, visible_inscription BOOLEAN DEFAULT true,
acces_leadership BOOLEAN NOT NULL DEFAULT false,  -- PCI autorisé aux conférences Leadership
langue text NOT NULL DEFAULT 'fr',  -- 'fr'|'en' : langue de ses courriels et PDF (sql/langue.sql)
created_at
-- statut : 'en_attente'|'actif'|'inactif'|'refuse'
```

### evenements
```sql
id UUID, nom, description, date_debut, date_fin, lieu,
acces ('public'|'leadership'), a_billets, a_banquet,  -- CHECK (acces IN ('public','leadership'))
stripe_account ('principal'|'banquet'), statut, created_at,
a_reconnaissances BOOLEAN DEFAULT false, reconnaissances_date_limite DATE
```

### evenement_paliers
```sql
id UUID, evenement_id, prix, date_fin, ordre, created_at
```

### evenement_villes
```sql
id UUID, evenement_id, nom_ville, ordre, created_at
```

### billets
```sql
id UUID, evenement_id, compte_id, nom_pci, leader_id,
est_sans_frais, offert_par_admin, prix_paye, tps, tvq,
frais_stripe, prix_total, allergies TEXT, mode_participation TEXT DEFAULT 'sur_place',
stripe_payment_intent_id, stripe_refund_id, qr_code_token UNIQUE,
statut ('vendu'|'utilise'|'rembourse'), scanne_le, scanne_ville_id,
scanne_par_id, rembourse_le, rembourse_par, created_at
```

### banquets
```sql
id UUID, evenement_id, nom, prix, statut DEFAULT 'actif', cree_at
```

### billets_banquets
```sql
id UUID, billet_id, banquet_id, compte_id, nom_pci,
prix_paye, tps, tvq, frais_stripe, prix_total,
allergies TEXT, stripe_payment_intent_id, qr_code_token UNIQUE,
statut DEFAULT 'vendu', cree_at
```

### portiers_comptes
```sql
id UUID, compte_id, identifiant, nom_affichage, actif,
evenement_id, evenement_ville_id, created_at
```

### carrousel_images
```sql
id UUID, url, ordre, lien, texte_bouton, date_debut DATE, date_fin DATE, visible BOOLEAN DEFAULT true, cree_at
```
SQL : `sql/carrousel-options.sql`

### reconnaissance_types
```sql
id UUID, nom, ordre INT (= ordre sur la scène), actif BOOLEAN, created_at
```

### reconnaissances_virtuel
```sql
id UUID, evenement_id, leader_id (propriétaire), compte_id (PCI choisi, sinon NULL),
nom, nom_2 (co-PCI), numero_amway, ville, province, pays,
type_ids UUID[], autre, created_at, modifie_le
```

### reconnaissances_sur_place
```sql
id UUID, evenement_id, leader_id, ville_id (NULL = salle unique), type_id, nombre INT > 0, modifie_le
```
SQL : `sql/reconnaissances.sql` (+ GRANT) et `sql/reconnaissances-numero.sql` — RLS : admin et développeur seulement ; les leaders passent par `/api/reconnaissances/*`

---

## Structure des fichiers clés

### Pages
```
src/app/
├── page.tsx                          — Dashboard admin ou redirect
├── accueil/page.tsx                  — Page d'accueil PCI/leader (carrousel + photo leader)
├── connexion/page.tsx                — Login avec logos navy en-tête
├── inscription/page.tsx              — Inscription 4 étapes
├── inscription/merci/page.tsx        — Page de remerciement
├── mot-de-passe-oublie/page.tsx
├── reinitialiser-mot-de-passe/page.tsx
├── conditions/page.tsx
├── evenements/
│   ├── page.tsx                      — Liste événements PCI
│   ├── ListeEvenements.tsx
│   ├── achat/page.tsx                — Achat billet
│   ├── achat/FormulaireAchat.tsx     — Allergies par personne si banquet
│   ├── confirmation/page.tsx
│   ├── achat-banquet/page.tsx        — Achat banquet (sans frais)
│   ├── achat-banquet/FormulaireAchatBanquet.tsx
│   ├── confirmation-banquet/page.tsx
│   └── mes-billets/
│       ├── page.tsx
│       └── MesBilletsClient.tsx      — QR zoom, factures PDF
├── documents/page.tsx
├── contact/page.tsx
├── scan/
│   ├── page.tsx
│   └── ScanInterface.tsx             — Recherche et stats via API serveur (plus de lecture directe de billets)
├── admin/
│   ├── page.tsx                      — Dashboard admin avec stats live
│   ├── pci/page.tsx + GestionPCI.tsx — Recherche, filtres, orphelins, ajout manuel
│   ├── evenements/
│   │   ├── page.tsx
│   │   ├── GestionEvenements.tsx
│   │   └── FormulaireEvenement.tsx   — Config banquet via API
│   ├── billets/page.tsx + GestionBillets.tsx
│   ├── banquets/page.tsx + GestionBanquets.tsx — Rapport banquets + Excel + PDF
│   ├── portiers/page.tsx + GestionPortiers.tsx
│   ├── documents/page.tsx + GestionDocuments.tsx
│   ├── carrousel/page.tsx + AdminCarrouselClient.tsx
│   └── marketing/page.tsx + GestionMarketing.tsx — Envoi promo courriels par événement
└── leader/
    └── platines-et-plus/page.tsx + PlatinesEtPlus.tsx
```

### API Routes
```
src/app/api/
├── auth/resoudre-identifiant/route.ts
├── scan/
│   ├── route.ts                         — Portier / admin / développeur
│   ├── recherche/route.ts               — Recherche billet par nom (serveur)
│   └── stats/route.ts                   — Nb de scans par ville (admin / développeur)
├── public/leaders/route.ts              — Filtre visible_inscription=true
├── stripe/
│   ├── create-payment-intent/route.ts   — TPS/TVQ/gross-up, allergies par personne, modes
│   └── create-payment-intent-banquet/route.ts
├── admin/
│   ├── modifier-compte/route.ts
│   ├── creer-pci/route.ts              — Création manuelle + email bienvenue (déplacé dans api/ — corrigeait un 404)
│   ├── portiers/route.ts
│   ├── rapport-excel/route.ts
│   ├── banquet/route.ts                — CRUD banquets via supabaseAdmin (contourne RLS)
│   ├── rapport-banquets-excel/route.ts
│   ├── rapport-banquets-pdf/route.ts   — HTML imprimable Lettre paysage + Imprimer/Envoyer
│   ├── rapport-banquets-envoyer/route.ts — Envoi PDF en pièce jointe (Resend)
│   └── marketing/
│       ├── envoyer/route.ts            — Envoi promo à tous les PCI/leaders actifs+consentants
│       └── test/route.ts               — Envoi de test à l'admin connecté
├── billets/offrir/route.ts
├── remboursement/route.ts
├── facture/billet/route.ts             — PDF @react-pdf/renderer
├── leader/modifier-groupe/route.ts
├── leader/modifier-statut/route.ts     — Leader rend Actif/Inactif un PCI de son groupe
└── emails/
    ├── bienvenue-pci/route.ts
    ├── confirmation-billet-offert/route.ts
    └── notification-admin/route.ts
```

### Composants
```
src/components/
├── Navbar.tsx                          — Sticky, logos, menu Gestion admin
├── QRCode.tsx
├── CarrouselAccueil.tsx
├── NonAccessibleDeveloppeur.tsx        — Page 🔒 « Non accessible au développeur »
├── CompteNonActif.tsx                  — Message selon statut (en attente / inactif / refusé)
├── FiltreGroupe.tsx                    — Filtre par groupe (variantes regroupées)
└── BoutonPartager.tsx                  — Partage d'un document (menu du téléphone / copie du lien)

src/lib/
├── acces.ts                            — estAdmin, estDeveloppeur, estAdminOuDeveloppeur, peutScanner
├── allergies.ts                        — formaterAllergies (2 formats JSON)
├── rapportBanquets.ts / rapportBanquetsPDF.ts
├── types.ts
└── email.ts

sql/                                    — Scripts SQL exécutés dans Supabase (historique)
├── role-developpeur.sql
├── securite-rls-leaders.sql
└── statut-inactif-refuse.sql
```

---

## Fonctionnalités complétées ✅

### Auth & Navigation
- Inscription 4 étapes (province dynamique, dropdown leaders filtrés, conditions d'utilisation)
- Connexion avec logos Germain + Yager en en-tête navy
- Mot de passe oublié / réinitialisation
- Navbar sticky avec logos, menu déroulant "Gestion" admin
- Page de remerciement après inscription

### Rôle développeur (Session 7)
- Compte séparé, rôle `developpeur` (assigné par SQL ou par l'admin dans Gestion PCI)
- **Accès 100 %** : Gestion PCI, Gestion événements, Portiers, Documents, Carrousel, Marketing, Scanner
- **Tableau de bord** : visible, chiffres masqués « ••• », case Derniers billets 🔒
- **Non accessible** (page 🔒 avec message, menus quand même visibles) : Gestion billets, Rapport banquets, Platines et plus
- Exports, remboursement, offrir un billet : réservés à l'admin
- Garde-fou : le développeur ne peut pas modifier un compte admin/développeur ni donner ces rôles (code + RLS `comptes_update_developpeur`)
- Aucune règle RLS sur `billets` / `billets_banquets` pour le développeur

### Gestion PCI (Admin)
- Liste PCI actifs avec recherche (nom, courriel, # Amway)
- Filtre par leader + détection orphelins (badge ⚠️ Sans leader)
- Bouton alerte orange cliquable si orphelins existent
- Modal modification complet
- **Ajout manuel de PCI** avec mot de passe temporaire + email bienvenue
- Approbation/refus des PCI en attente (refus → statut `refuse`, confirmation demandée)
- **Section « PCI refusés »** (repliée, au bas de la page) : Approuver ou Effacer la demande (21 déc. 2026, SQL `sql/droit-effacer-demandes.sql` = `GRANT DELETE ON public.comptes TO service_role`)
- **Onglet PCI inactifs** + choix ● Actif ○ Inactif dans la fenêtre Modifier
- Photo leader (bucket `leaders-photos`)
- **Visibilité leader : Régulier / Invisible** (caché du dropdown inscription et du carrousel)
- Badge 👁️ Invisible dans la liste admin

### Événements
- Création/édition/duplication/activation
- Paliers de prix automatiques (max 4)
- Multi-villes
- Toggle `a_billets` / `a_banquet`
- **Configuration banquet (nom + prix) via API supabaseAdmin** (contourne RLS)
- Badges Session/Congrès/Banquet/Platine
- Countdown jours restants
- Description avec Voir plus/moins

### Paiements
- TPS (5%) + TVQ (9.975%) sur billets payants
- Frais Stripe gross-up : `(sous-total + taxes + 0.30) / (1 - 0.029)`
- Stripe principal pour billets, Stripe séparé pour banquets
- Confirmation Stripe avec sauvegarde taxes dans BD
- Remboursement 100% admin (non remboursable pour banquets)
- Carte test : `4242 4242 4242 4242`

### Système Banquet
- Banquet lié à un événement (table `banquets`)
- Disponible aux PCI sans frais après achat du billet dans page Événements
- Achat séparé avec Stripe banquet
- 3 résultats de scan :
  - 🔵 Billet régulier (payant — banquet inclus)
  - 🟢 Sans frais avec banquet
  - 🟡 Sans frais sans banquet
- Non remboursable
- Indicateur "Avec/Sans banquet" dans Gestion billets et Platines et plus (si événement a banquet)
- Légende bracelets dans scanner si événement avec banquet

### Allergies alimentaires
- **Billets payants avec banquet** : demandées à l'étape 1.5, **une section par personne** (Claude / Véronique séparés)
- **Achat du banquet sans frais** : demandées dans FormulaireAchatBanquet
- Options : Noix/arachides, Gluten, Lactose, Œufs, Poisson, Crustacés, Végétarien, Végétalien + texte libre
- Stockées dans `billets.allergies` (JSON **par personne** : `{"Claude": ["…"]}`) et `billets_banquets.allergies` (JSON **liste** : `["…"]`)
- **Toujours formater avec `formaterAllergies()` de `src/lib/allergies.ts`** (gère les 2 formats ; jamais `JSON.parse(...).join()`)
- Les libellés contiennent des émojis (🌾 🥛 🥜…) : à retirer dans les PDF

### Mode participation
- Question Sur place / Virtuel par personne à l'achat
- Affiché sous chaque nom coché individuellement
- Stocké dans `billets.mode_participation`
- Stats par événement dans Gestion billets et Platines et plus
- Filtre Sur place / Virtuel dans Gestion billets
- Un billet Virtuel peut quand même être scanné à la porte

### Bracelets (congrès avec banquet)
- Case **🎗️ Avec bracelets** dans la config du banquet (`evenements.a_bracelets`, défaut true)
- 3 couleurs + noms par événement : `bracelet_regulier_*`, `bracelet_sf_banquet_*`, `bracelet_sf_sans_banquet_*` (`_couleur`, `_nom`)
- Formulaire : 15 pastilles cliquables + couleur libre + « Nom affiché » ; copiés à la duplication
- Scanner : résultat dans la couleur du bracelet + « 🎗️ BRACELET ROUGE » ; texte noir auto sur couleur pâle
- Sans bracelets : couleurs standard (bleu/vert/or), « Légende des billets », aucune mention de bracelet
- Logique : `src/lib/bracelets.ts`

### Groupes et sous-groupes des leaders
- Champ libre `comptes.groupe`. Sous-groupe avec « / » : `MORIN / TREMBLAY / LATOUR` (le trait d'union ne crée PAS de sous-groupe)
- Forme unique enregistrée : majuscules + « / » entouré d'espaces (`cleGroupe()` dans `src/lib/groupes.ts`), aussi côté admin (creer-pci, modifier-compte)
- **Un groupe appartient au leader du PCI** (`comptes.leader_id`) : valeur du filtre = `idLeader::CHEMIN` ; le MORIN d'un leader n'est jamais mélangé avec celui d'un autre
- Filtrer MORIN inclut tous ses sous-groupes ; liste en arbre avec totaux, une section par leader (« Mes groupes » en premier, 🔒 pour les autres) — `src/components/FiltreGroupe.tsx`
- **Hiérarchie A** : un leader classe SEULEMENT ses propres PCI (vérifié par le serveur dans `/api/leader/modifier-groupe`) ; les PCI des leaders en dessous sont visibles avec 🔒 ; l'admin peut tout modifier
- Platines et plus : cases à cocher + « Placer dans ce groupe / Retirer du groupe » en lot, suggestions des groupes existants (datalist)
- Filtre utilisé dans : Platines et plus, Gestion PCI, Gestion billets, Rapport banquets (+ PDF, envoi, Excel)

### Audios (nouveaux PCI)
- Page `/audios` visible seulement par un PCI/leader **actif en période sans frais** (lien du menu caché sinon) — `src/lib/audios.ts` (`aAccesAudios`)
- Écoute seulement (`controlsList="nodownload"`, pas de clic droit), un seul audio à la fois
- Bucket Storage **privé** `audios` (50 Mo max, MP3/WAV) — liens signés de 3 h générés côté serveur
- Tables `audio_categories` et `audios` (RLS admin + développeur) — SQL : `sql/audios.sql`
- Admin `/admin/audios` : catégories (ajouter, renommer, ordre, effacer), audios (ajouter, modifier, ordre, activer/désactiver, effacer)
- ⚠️ Plan gratuit Supabase : 1 Go de stockage, 5 Go de bande passante/mois — privilégier le MP3 « voix »

### QR Codes & Scan
- QR code unique par billet (`qr_code_token`)
- **📷 Scanner avec la caméra du cellulaire** (`src/app/scan/CameraScanner.tsx`, librairie `qr-scanner`, iPhone + Android, https obligatoire) : caméra arrière, lecture **en continu** (billets l'un derrière l'autre), même billet ignoré 10 s, résultat affiché **jusqu'au billet suivant**, **vibration seulement** (1 courte = valide, 3 = problème), lampe de poche si disponible
- Lecteur QR externe / saisie du code toujours disponible
- Scanner portier avec étape de confirmation obligatoire (recherche par nom)
- Recherche manuelle par nom
- 3 couleurs de résultat pour banquet
- Légende bracelets si événement avec banquet
- Stats par ville (admin seulement)

### Mes billets (PCI)
- Liste billets actifs (30 jours après l'événement), **triés par date d'événement** (le prochain en premier)
- Zoom QR code en modal
- Bouton 📄 Télécharger la facture (billets payants)
- Bouton 📄 Facture pour banquets achetés

### Factures PDF
- Générées à la volée avec `@react-pdf/renderer` — **aucun fichier stocké**, rien ne disparaît (les montants restent dans la BD)
- Code partagé : `src/lib/facturePDF.ts` (`genererFacture(type, id, compteId)`)
- Numéro : `BIL-XXXXXXXX` ou `BAN-XXXXXXXX`
- En-tête : logo Famille Germain + « Membre du Yager Group » (c'est Accès Lybertech qui facture), adresse, courriel, **TPS 143732154 / TVQ 1023774131 TQ 0001** en haut à droite
- Bloc « FACTURÉ À » : nom + co-PCI, # PCI, adresse complète, courriel, téléphone
- **Une seule facture par achat** (même `stripe_payment_intent_id`) : une ligne par billet (ex. 2 billets pour le couple)
- Détail : sous-total, TPS, TVQ, frais de service, total payé ; si remboursé : montant remboursé + net payé ; badge PAYÉE, REMBOURSÉE ou PARTIELLEMENT REMBOURSÉE — **jamais de solde à payer**
- API : `/api/facture/billet?billet_id=X&type=billet|banquet`
- **Page `/factures` « Mes factures »** (PCI et leaders) : achats payés seulement (billets + banquets), du plus récent au plus ancien, regroupés par année avec total
- **PDF joint au courriel de confirmation** : une seule facture par achat ; courriel « Votre place au banquet est confirmée » + PDF après l'achat d'un banquet

### Rapport Banquets (Admin)
- Page `/admin/banquets` dans menu Gestion
- 3 types affichés : Régulier (banquet inclus), SF avec banquet, SF sans banquet
- Filtres : événement, leader, statut banquet (cliquables depuis stats)
- **Export Excel** (SheetJS/xlsx) — 3 feuilles : Rapport complet, Résumé, Allergies seulement
- **Rapport PDF** — HTML dans nouvel onglet, **Lettre paysage**, boutons 🖨️ Imprimer et 📧 Envoyer
- **Envoi par courriel** : PDF en pièce jointe (`@react-pdf`, sans courriels des PCI) à un leader actif (liste) ou à un courriel saisi — admin seulement
- Données partagées : `src/lib/rapportBanquets.ts` ; PDF : `src/lib/rapportBanquetsPDF.ts` (retire les émojis, police Helvetica)

### Page d'accueil
- Carrousel **toujours en 16:9** (aucun saut de hauteur d'une diapo à l'autre), défilement automatique aux 5 secondes + Pause/Play
- Diapo des leaders : photo à gauche, nom à droite, même cadre 16:9 (sur cellulaire : seulement « Vos leaders » + noms)
- Images affichées **en entier** (`object-contain`, fond marine) — aucun texte d'affiche coupé
- Seulement les images visibles aujourd'hui (visible + dates d'affichage, heure du Québec)
- Bouton d'appel or sur l'image (« Acheter mon billet → ») ; sur cellulaire, sous l'image (espace toujours réservé : rien ne bouge)
- Image liée à un événement terminé ou désactivé → non cliquable automatiquement
- Bouton Pause/Play
- Leader invisible → pas de photo affichée

### Admin Carrousel
- Upload (JPG/PNG/WebP, 3 Mo), ordre par glisser-déposer ou flèches ▲ ▼ (cellulaire)
- ⚙️ Réglages par image : lien en 4 choix (Aucun / Un événement / Une page du site / Un site externe), texte du bouton, dates « À partir du / Jusqu'au »
- 🙈 Cacher / 👁 Remettre sans supprimer ; état affiché (Visible, Cachée, ⏳ Programmée, ⌛ Terminée)
- Format du lien (`carrousel_images.lien`) : `/evenements#ev-<id>` (carte de l'événement, encadrée en or), `/documents`..., `https://...` — `src/lib/carrousel.ts`
- Bucket `carrousel` dans Supabase Storage

### Platines et plus (Leader)
- Billets du groupe + billets personnels du leader
- Filtre par leader, événement, groupe
- Indicateur banquet + mode participation
- Stats Sur place/Virtuel par événement
- Export CSV avec colonnes Banquet et Mode — **séparateur point-virgule** (Excel en français l'ouvre en colonnes)
- Tri : « Date achat » et « Statut » → toujours du plus récent au plus ancien achat
- **📄 Rapport PDF** (billets affichés, selon les filtres) : aperçu obligatoire avant tout envoi, ⬇️ Télécharger, 📧 Envoyer par courriel avec « Court message » optionnel — PDF Lettre paysage, logos, nom du leader, événement, groupe (sous-groupes inclus), résumé, tableau ; chaque billet revalidé côté serveur dans l'arbre du leader (`src/lib/rapportBilletsLeader.ts`, `/api/leader/rapport-billets`)
- Courriel du rapport (`RapportBillets`) : signature « VOTRE LEADER » (nom + courriel), `replyTo` = le leader, pied « répondez à ce courriel » (au lieu de « ne pas répondre »)
- Onglet Profils PCI avec modification du groupe
- **Onglet PCI inactifs** + statut Actif/Inactif dans le Profil (pas pour soi-même ; vérification du groupe côté serveur)
- Billets des PCI inactifs toujours affichés et comptés
- **Onglet 🏆 Reconnaissances** (voir section Reconnaissances sur scène)

### Gestion Billets (Admin)
- Filtres : statut, événement, leader, mode participation
- Recherche par nom/courriel/# Amway
- Stats Sur place/Virtuel par événement
- Rapport Excel par email (le bouton CSV a été retiré : inutile pour les admins)
- Offrir un billet (avec email de confirmation)
- Remboursement Stripe

### Reconnaissances sur scène (congrès et sessions payantes)
- **Admin — Gestion événements** : case « 🏆 Reconnaissances sur scène » + date limite (vide = veille de l'événement) ; copiée à la duplication
- **Admin — Gestion → 🏆 Reconnaissances** :
  - Liste des reconnaissances (ajouter, renommer, désactiver, ordre ▲ ▼ = ordre sur la scène) — 20 au départ
  - Rapport par conférence : résumé, **sur place = total par salle et par reconnaissance** (+ détail par leader), virtuel classé par reconnaissance, « Autre » à la fin
  - ⚠️ Doublons signalés (même numéro de PCI inscrit par deux organisations — possible seulement par l'écriture à la main)
  - **Feuilles de scène** : une par salle (ou toutes), page imprimable `/admin/reconnaissances/scene` (Lettre portrait, gros caractères) → Imprimer / Enregistrer en PDF ; pour chaque reconnaissance : « Sur place : X » puis les noms en virtuel (ville, province, pays) ou **AUCUN** ; une personne n'est nommée qu'une fois ; date d'impression en bas
  - Sous chaque nom en virtuel : **« LEADERS : MARIO HÉBERT ET NATHALIE CHARBONNEAU »** = le leader programmé dans **la fiche** de la personne (trouvée par compte ou numéro de PCI) ; sans fiche → le leader qui l'a inscrite ; leader du haut → pas de ligne
- **Leader — Platines et plus → 🏆 Reconnaissances** :
  - **Virtuel** (nommés dans toutes les salles) : une fiche par personne ; recherche dans ses PCI actifs **et lui-même** (remplissage auto du nom, co-PCI, numéro de PCI, ville, province, pays) ; écriture à la main = bouée de sauvetage seulement
  - **Sur place** : un nombre par salle et par reconnaissance (« sur place », jamais « présentiel ») — **seulement ses propres PCI (leader immédiat)**
  - Modifiable jusqu'à la date limite, ensuite verrouillé
  - Hiérarchie comme les billets : entrées des leaders en dessous en lecture seule 🔒, **classées en arbre** (« équipe de… »)
  - **Entrées du leader AU-DESSUS** pour des gens de son équipe (lui compris) : visibles en lecture seule, section « 👑 Déjà entrées par votre leader », étiquette « 👑 Entré par Constantin » ; bloque le doublon (« déjà inscrite par votre leader … ») à l'écran et au serveur (`entreesDesLeadersDuHaut`, `leadersAuDessus`) ; jamais les autres entrées du leader du haut
  - **Doublons bloqués par le NUMÉRO DE PCI** (jamais par le nom : deux Julie Tremblay peuvent exister), seulement dans sa propre organisation : fiche existante rouverte, ou bloqué avec le nom du leader en dessous ; rien n'est révélé entre organisations
- Code : `src/lib/reconnaissances.ts`, `src/lib/reconnaissancesServeur.ts`, `src/lib/rapportReconnaissances.ts`, `src/app/api/reconnaissances/virtuel` et `sur-place`

### Portiers
- Comptes indépendants (table `portiers_comptes`)
- Identifiant format : `PORTIER1-LONGUEUIL`
- Assignés à un événement + ville
- Login via `/api/auth/resoudre-identifiant` (dans publicRoutes)

### Documents
- Upload PDF dans Supabase Storage (bucket `documents`)
- Sections : Documents PCI, Documents Platine+
- Types : pdf, lien, youtube
- **Bouton 📤 Partager — section Platine+ seulement** (`src/components/BoutonPartager.tsx`) : sur écran tactile, menu de partage du téléphone (`navigator.share`, https requis) ; sur ordinateur, copie le lien (« Lien copié ✓ »)
- ⚠️ Le bucket `documents` est public : un lien partagé s'ouvre même sans compte

### Emails (Resend) — refonte Session 7
- **Gabarit commun** `src/emails/Gabarit.tsx` : en-tête marine, logos **côte à côte** (Yager Group à gauche, plus gros | filet or | Famille Germain + « Membre du Yager Group »), filet or, texte aéré, bouton or, pied de page (option `reponseLeader`)
- Composants : `Paragraphe`, `Bouton`, `Encadre`, `LigneEncadre`, `Note`, `Separateur` — tout nouveau courriel doit utiliser ce gabarit
- **Mot de passe oublié envoyé par le site** (plus par Supabase) : `/api/auth/mot-de-passe-oublie` → `auth.admin.generateLink({ type: 'recovery' })` → courriel `ReinitialisationMotDePasse` → lien `/reinitialiser-mot-de-passe?token_hash=…&type=recovery` → `verifyOtp` au moment d'enregistrer
- Protections : réponse toujours identique, 1 envoi/adresse/minute (table `demandes_mot_de_passe`), URL du lien jamais tirée de la requête
- Aucun gabarit Supabase à configurer

- Domaine `acceslybertech.com` vérifié dans WHC DNS
- Templates : bienvenue PCI, confirmation billet, confirmation remboursement, billet offert, notification admin

### Marketing (Admin)
- Page `/admin/marketing` — envoi de courriels promo en un clic par événement
- Sélection événement, sujet, **image bannière choisie depuis l'ordinateur** (bucket public `marketing`, 5 Mo, JPG/PNG/WebP — `sql/marketing-images.sql`), envoi de test à soi-même avant l'envoi réel
- Envoi aux PCI/leaders actifs et consentants (`consentement_communications`), par lots de 100 via Resend
- Description de l'événement mise en forme automatiquement dans le courriel : retours de ligne gardés, ligne vide = paragraphe, ligne courte seule (ex. « Longueuil ») = sous-titre or, « Libellé : » en gras — aide affichée sous la boîte Description du formulaire
- Template `PromoEvenement` : logos, badges (Session/Congrès/Platine/Banquet), paliers de prix avec dates, section banquet, gère aussi les événements sans billets (informatif) et multi-villes
- Historique des envois (table `campagnes_email`) affiché dans l'admin

---

### Plateforme bilingue FR / EN (Session 8 — 27 nov. 2026)
- **Bascule FR | EN** dans la barre du haut (et sur les pages de connexion/inscription) — français par défaut — `src/components/ChoixLangue.tsx`
- **Où est gardée la langue** : cookie `langue` (affichage, 1 an) + `comptes.langue` (courriels et PDF envoyés à la personne). `POST /api/langue` `{langue}` change les deux ; `{sync:true}` après la connexion. Route publique dans le middleware
- **Dictionnaires typés** : `src/i18n/fr.ts` (référence, `Dictionnaire = typeof fr`) et `src/i18n/en.ts` — une fonction avec paramètre dans fr.ts doit déclarer `: string` en retour. Serveur : `getLangue()`, `getT()`, `langueCookie()` (`src/i18n/serveur.ts`) ; client : `useLangue()`, `useT()` (`src/i18n/client.tsx`) ; formats : `formatArgent`, `dateLongue`, `dateCourte`, `heure` (`src/i18n/format.ts`)
- **Contenu écrit par l'admin** : `texteLangue(langue, fr, en)` → la version anglaise si elle existe, sinon le français
- **Les pages ADMIN restent en français** (le filtre Groupe a l'option `traduire` seulement dans Platines et plus)
- Traduit : connexion, inscription, mot de passe, conditions (texte complet FR/EN), accueil, événements, achat (formulaire Stripe dans la langue), confirmation, Mes billets, Mes factures, Documents, Audios, Contact, Platines et plus (billets, profils, Leadership, Reconnaissances, rapport PDF + son courriel, CSV), scanner du portier (couleurs de la palette des bracelets traduites), messages d'erreur du serveur
- **Courriels dans la langue du PCI** : confirmation billet/banquet (langue au moment de l'achat), bienvenue, billet offert, remboursement (langue du compte), mot de passe oublié (langue de l'appareil, sinon du compte), promo Marketing (langue de chaque destinataire). Le `Gabarit` a une option `langue`. Courriels à l'admin : toujours en français
- **Facture (Loi 96)** : toujours en français ; pour un PCI anglophone, **bilingue, français d'abord** (« Facture / Invoice », « TPS / GST »…) — validé par Mario
- **Allergies** : enregistrées en français (rapports cuisine inchangés), affichées traduites (`libelleAllergie`, `src/lib/allergies.ts`)
- **Champs anglais de l'admin** (`sql/champs-anglais.sql`, tous facultatifs — vide = français) avec le composant `src/components/ChampAnglais.tsx` (badge EN sous le champ français) :
  - Événements : `nom_en`, `description_en` · Banquets : `nom_en`
  - Documents : `titre_en`, `url_en` — **les deux versions s'affichent pour TOUT le monde** (un PCI ou un leader a souvent besoin des deux), la langue de la personne en premier ; Partager pour chaque version (Platine+)
  - Audios : `titre_en`, `description_en` ; catégories : `nom_en`
  - Carrousel : **image anglaise** `url_en` (sinon l'image française) + `texte_bouton_en`
  - Marketing : sujet anglais + image bannière anglaise facultative ; chaque PCI reçoit la promo dans sa langue ; le test envoie **les deux versions** ; `campagnes_email.sujet_en`
  - Reconnaissances : **pas traduites** pour l'instant (décision de Mario — nommées manuellement)
- **Page Contact** : envoie vraiment le message à l'admin par Resend (`/api/contact`, courriel `MessageContact`) ; « Répondre » écrit directement au PCI (`replyTo`). Avant : faux envoi
- Sécurité : `/api/emails/bienvenue-pci` et `/api/emails/confirmation-billet-offert` réservés à l'admin (et développeur pour la bienvenue)
- Heure du « Billet déjà scanné » maintenant en heure du Québec (était en UTC sur Vercel)

---

## Patterns techniques importants

### Supabase
- **Toujours `supabaseAdmin` (service role)** pour les requêtes admin côté serveur
- **RLS policies bloquent les inserts côté client** → utiliser API routes avec supabaseAdmin
- `get_my_role()` SECURITY DEFINER pour éviter récursion RLS
- Jointures explicites : `comptes!billets_compte_id_fkey`
- `get_groupe_ids` RPC pour hiérarchie leaders — **service_role seulement** (ne filtre pas par statut)
- **RLS durcies (Session 7)** : un leader ne lit que son propre compte et ses propres banquets ; le portier ne lit plus `billets` directement ; uploads carrousel / photos leaders = admin + développeur
- **Règle** : toute lecture de données d'autres utilisateurs passe par une route API avec `supabaseAdmin` + vérification du rôle, jamais par le navigateur
- Vérification des rôles centralisée dans `src/lib/acces.ts`
- **Villes d'un événement : mises à jour en place** (update par id), jamais effacer-puis-recréer — `portiers_comptes.evenement_ville_id` et `billets.scanne_ville_id` y sont liés (ancien bogue : villes dupliquées à chaque sauvegarde)
- Listes de leaders pour affichage historique : `.in('statut', ['actif', 'inactif'])` (sinon le nom d'un leader inactif disparaît)
- **GRANT explicites requis pour chaque nouvelle table** (sinon « permission denied » même avec la clé de serveur) — toujours les inclure dans le script SQL :
  `GRANT ALL ON TABLE ... TO service_role;` + `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE ... TO authenticated;`
- Après un `ALTER TABLE` : si « Could not find the column ... in the schema cache » → `NOTIFY pgrst, 'reload schema';`
- L'éditeur SQL de Supabase n'affiche que le résultat de la **dernière** requête
- **Plus de 1000 lignes (depuis l'import du 21 déc. 2026 : ~1090 comptes)** : Supabase ne renvoie jamais plus de « Max rows » lignes par demande, **sans erreur** (la liste est simplement coupée). Réglage Supabase → Project Settings → Data API → **Max rows = 10000** (filet de sécurité, ne pas remettre à 1000). Dans le code, toute liste qui peut grandir passe par `src/lib/paquets.ts` :
  - `toutesLesLignes(() => requête)` : relit 1000 lignes à la fois ; la requête doit finir par un tri sur une colonne unique (`.order('id')`), sinon des lignes sont sautées ou doublées
  - `parLots(ids, lot => requête .in(..., lot))` : un `.in()` avec des centaines d'identifiants fait une adresse trop longue → paquets de 300
  - `idsDuGroupe(supabaseAdmin, leaderId)` : tout le groupe d'un leader (`get_groupe_ids`) sans limite — à utiliser au lieu d'appeler la RPC directement
  - Les comptes (`count: 'exact', head: true`) ne sont pas touchés par la limite

### Next.js / TypeScript
- **Pas de `admin/layout.tsx`** — double navbar
- Chaque page admin a sa propre `<Navbar />`
- `window.location.href = '/'` plus fiable que `router.push` pour redirections post-login
- **Imports sans extension `.tsx`** — cause erreur TypeScript en production Vercel
- Champs nullable doivent avoir `?? ''` ou `?? null`
- `renderToBuffer()` → wrapper avec `as any` pour @react-pdf/renderer
- Buffer → `new Uint8Array(buffer)` pour NextResponse

### Stripe
- Gross-up : `(sous-total-taxé + 0.30) / (1 - 0.029)`
- Taxes et frais stockés dans metadata PaymentIntent
- Récupérés depuis metadata à la confirmation
- Allergies par personne stockées en JSON dans metadata

### CSS/Tailwind
- `font-size: 18px` dans `globals.css` pour meilleure lisibilité
- Styles inline avec `style={{ color: '#1A2535' }}` partout
- JSX attributs sur une seule ligne (évite erreurs parser)
- **Fichiers en fins de ligne Windows (CRLF)** — à conserver lors des modifications
- Pas de mode accessibilité (retiré — trop complexe)
- **Responsive (Session 7)** : toutes les pages vérifiées à 375 px (aucun défilement horizontal). Patterns : rangées de liste `flex flex-col sm:flex-row sm:items-center sm:justify-between` ; groupes de boutons `flex gap-2 flex-wrap` ; `select` avec `max-w-full` ; champs `flex-1` toujours avec `min-w-0` ; boutons `w-full sm:w-auto` sur cellulaire
- Tailwind v4 : `bg-opacity-*` ne fonctionne plus → utiliser la syntaxe `/10`

---

## Middleware
```typescript
const publicRoutes = [
  '/connexion', '/inscription', '/mot-de-passe-oublie',
  '/reinitialiser-mot-de-passe', '/api/auth', '/api/public', '/conditions'
]
```

---

## Supabase Storage buckets
- `leaders-photos` — photos des leaders
- `documents` — documents PCI/Platine (public)
- `carrousel` — images du carrousel page d'accueil
- `marketing` — images bannières des courriels promo (public)
- `audios` — audios des nouveaux PCI (privé, liens signés)

---

## Déploiement production

### Vercel
- Domaine principal : **www.acceslybertech.com** (Production) ; `acceslybertech.com` → 308 vers www ; famille-germain.vercel.app reste actif
- Plan : **Pro** (seuls les commits d'un membre de l'équipe Vercel déclenchent un déploiement)
- Auto-deploy sur `git push` vers `main`
- `NEXT_PUBLIC_APP_URL` = `https://www.acceslybertech.com` (type **Config**, pas Secret — une variable `NEXT_PUBLIC_` ne peut pas être Secret) ; tout changement exige un **Redeploy**

### Supabase (projet ACCESLYBERTECH / famille-germain — ⚠️ ne pas confondre avec Courtier Horizon)
- Site URL : https://www.acceslybertech.com
- Redirect URLs : `https://www.acceslybertech.com/**`, `https://acceslybertech.com/**`, `https://famille-germain.vercel.app/**`, localhost

### DNS chez WHC (zone acceslybertech.com)
- `acceslybertech.com` **A** → `216.150.1.1` (Vercel) · `www` **CNAME** → `73a7850b40fb0751.vercel-dns-017.com` (Vercel)
- **Courriels restent chez WHC** : `mail.acceslybertech.com` **A** → `173.209.53.234` ; **MX** → `mail.acceslybertech.com` (avant : MX vers le domaine lui-même → aurait suivi le site chez Vercel)
- Ne jamais toucher : webmail/cpanel/whm/ftp (A WHC), TXT spf/_dmarc/default._domainkey, `resend._domainkey` + `send` (MX/TXT Resend) + `bounce` (CNAME Resend Forge), `_acme-challenge`, `_cpanel-dcv`
- Applications courriel : serveur entrant/sortant = `mail.acceslybertech.com`

### Commande déploiement
```bash
git add .
git commit -m "description"
git push
# Vercel déploie automatiquement en ~1 minute
```

---

## ✅ Mise en ligne sur acceslybertech.com — FAITE le 23 nov. 2026

Domaine, DNS (courriels protégés), `NEXT_PUBLIC_APP_URL`, Supabase URL Configuration, abonnements Pro : faits. Testé OK : cadenas, connexion, courriel test, mot de passe oublié, achat test + confirmation + facture, courriels WHC, scanner caméra. **Stripe reste en mode TEST.** Depuis le 21 déc. 2026 : webhooks Stripe ajoutés (voir point 4 ci-dessous).

**Avant les vraies ventes (début janvier 2027) :**
1. ✅ Remboursement corrigé le 30 nov. 2026 : seulement la part du billet (prix + taxes + frais) ; le dernier billet actif d'un achat reçoit le solde exact ; clé anti-double-clic ; courriel au nom de la personne du billet avec le montant remboursé
2. **Stripe Billets en mode réel** (dès que l'admin a branché son compte de banque) : dans Vercel (Production) remplacer `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` et `STRIPE_WEBHOOK_SECRET` par les valeurs LIVE, puis Redeploy. **`.env.local` garde les clés TEST** (jamais de vraie carte en développement)
   - **Stripe Banquet reste en TEST** jusqu'au premier événement avec banquet (**avril/mai 2027**) : alors activer le compte Banquet (banque), clés LIVE `STRIPE_BANQUET_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_BANQUET_PUBLISHABLE_KEY`, `STRIPE_BANQUET_PUBLISHABLE_KEY` + webhook Banquet (`STRIPE_BANQUET_WEBHOOK_SECRET`). D'ici là, sur le vrai site, l'achat d'un banquet est **refusé** tant que la clé Banquet est une clé TEST (message « La vente des banquets n'est pas encore ouverte ») — et ne pas cocher « banquet » sur un événement
3. **Test du remboursement en LIVE** (à faire avec Mario) : événement de test caché à **1 $** → acheter **2 billets dans le même paiement** → rembourser **un seul** (Stripe : « Partiellement remboursé ») → rembourser le 2e (Stripe : « Remboursé », total exact) → désactiver l'événement de test
4. ✅ **Webhook Stripe codé le 21 déc. 2026** (filet de sécurité si l'acheteur paie puis perd le réseau avant la page de confirmation) : `/api/stripe/webhook` (Billets) et `/api/stripe/webhook-banquet` (Banquet), événement `payment_intent.succeeded`, signature vérifiée, routes publiques dans `middleware.ts`. Logique commune page de confirmation + webhook : `src/lib/billetsStripe.ts` (le premier arrivé crée les billets ; un seul courriel). Anti-doublon dans la base : `sql/anti-doublon-paiements.sql` (index uniques paiement + nom ; paiement pour les banquets). **Reste à faire en mode LIVE :** Stripe Billets → Développeurs → Webhooks → ajouter `https://www.acceslybertech.com/api/stripe/webhook`, événement `payment_intent.succeeded` → copier le secret `whsec_…` dans `STRIPE_WEBHOOK_SECRET` (Vercel). Vérifier pendant le test de 1 $ : le webhook répond 200 dans Stripe

**Lancement officiel en salle — 9 janvier 2027 (Mario sur scène) — des centaines de personnes en même temps :**
1. ✅ **Supabase → Authentication → Rate Limits montées le 21 déc. 2026** (limites **par adresse IP** : tout le monde sur le Wi-Fi de l'hôtel = une seule adresse) : Token refreshes **1500** / 5 min (défaut 150), Token verifications (clic sur le lien du courriel) **1000** (défaut 30), Sign-ups and sign-ins (connexions + enregistrement du mot de passe) **1000** (défaut 30). Ne pas toucher « Rate limit for sending emails » (2/h) : le site n'envoie aucun courriel par Supabase (liens générés par le serveur, envoyés par Resend). 🔁 **Vers le 16 janvier 2027 : redescendre à 150 / 30 / 30**
2. Sur scène : demander d'utiliser les **données cellulaires (4G/5G)** plutôt que le Wi-Fi de l'hôtel
   - Si possible, faire créer les mots de passe **par sections de la salle**, à quelques minutes d'intervalle (étale l'afflux : 1070 PCI importés sans mot de passe → presque tous passent par « Mot de passe oublié »)
3. ✅ Courriels Resend : relance automatique si Resend répond « trop de demandes » (429) — fait le 30 nov. 2026
   - ✅ **Limite Resend montée à 25 courriels/seconde** le 21 déc. 2026 (défaut 10, demande au support pour le 9 janvier). Plan Pro : 50 000 courriels/mois, aucune limite par jour. Pay-as-you-go : laisser désactivé
4. Pas d'envoi de courriels « choisissez votre mot de passe » avant le congrès (décision de Mario : les PCI ne connaissent pas encore la plateforme)
5. ✅ **Resend Forge activé le 2 déc. 2026** : Return-Path `bounce.acceslybertech.com` → CNAME `bounce` → `send.forge.rmta.net` ajouté dans la zone DNS WHC, « Verified ». Resend y déplace les envois graduellement. Aucun changement de code
6. ✅ Suivi des ouvertures et des clics Resend : jamais activé (vérifié le 2 déc. 2026) — **ne pas l'activer** (Forge ne le supporte pas, et les liens modifiés nuisent à la livraison des billets/factures)
7. ✅ Test après Forge le 2 déc. 2026 : rapport des ventes (avec PDF joint) envoyé au Gmail de Mario → « Sent » et « Delivered » à la même minute, arrivé dans **Principale** (pas Spam/Promotions). Tests futurs : toujours vers une adresse de Mario, jamais un vrai PCI
8. Plus tard (optionnel) : envoyer depuis un **sous-domaine** (ex. `billets@mail.acceslybertech.com`) pour protéger la réputation de l'adresse principale — demande du DNS + un petit changement de code
9. 🚧 **LE 9 JANVIER, JUSTE AVANT LA PRÉSENTATION SUR SCÈNE (~10 min avant) : ouvrir la plateforme** → tableau de bord admin (sur le cellulaire) → carte rouge « Plateforme FERMÉE » → **Ouvrir la plateforme** → « Oui, ouvrir ». Instantané, aucun commit ni déploiement. Vérifier ensuite sur un cellulaire (navigation privée) : plus de message rouge, « Mot de passe oublié » et « Créer un compte » fonctionnent. Réglage `plateforme_ouverte` de la table `reglages` (SQL `sql/plateforme-ouverte.sql`, 21 déc. 2026). Pendant que c'est FERMÉ : message rouge sur la connexion, inscription fermée (page + API), « Mot de passe oublié » désactivé pour tout le monde (lien, page et API — les utilisateurs actuels ont été avisés) ; les comptes qui ont déjà un mot de passe (leaders, PCI testeurs, admin, portiers) entrent normalement. Réversible avec « Refermer la plateforme »
10. 🚧 **Le 9 janvier : fermer l'interrupteur du co-PCI** (Gestion PCI) — les leaders ne modifient plus le co-PCI après le lancement

<details><summary>Plan d'origine (archivé)</summary>

1. **Domaine acceslybertech.com → Vercel**
   - Vercel : Settings → Domains → ajouter `acceslybertech.com` et `www.acceslybertech.com`
   - WHC : entrer dans la zone DNS les valeurs exactes données par Vercel (A et CNAME)
   - ⚠️ Ne pas toucher aux enregistrements MX si des courriels @acceslybertech.com existent chez WHC
2. **`NEXT_PUBLIC_APP_URL` = `https://acceslybertech.com`** dans Vercel, puis redéployer (sinon liens et logos des courriels pointent vers l'ancienne adresse)
3. **Supabase** : Authentication → URL Configuration → Site URL + Redirect URLs avec le nouveau domaine
4. **Resend** : vérifier le domaine acceslybertech.com (enregistrements SPF/DKIM dans WHC), puis envoyer depuis une adresse @acceslybertech.com (meilleure livraison, moins de courriels indésirables)
5. **Stripe — reste en TEST** : mettre à jour l'adresse des webhooks (mode test) vers le nouveau domaine, pour les **deux** comptes (Billets et Banquet). Paiements avec la carte test 4242 4242 4242 4242
6. **Tests sur téléphone** (https requis) : bouton Partager (Platine+), Scanner, QR dans Mes billets, achat complet, mot de passe oublié
7. **Comptes leaders** : vérifier rôles, groupes et hiérarchie (chaque leader ne voit que son groupe)
8. À prévoir avant les vraies ventes : Stripe en mode réel (clés live + webhooks live), Vercel Pro (Hobby = non commercial)

</details>

## À faire (liste — non urgent)

1. **Rapport financier détaillé événement** — détails à confirmer avec les admins
2. **Apple Wallet / Google Wallet** — intégration passes numériques (comptes développeur Apple/Google requis)
3. **Ajustements demandés par les leaders** après la présentation

### Notés / reportés
- Bouton Effacer un portier (reporté — Désactiver suffit)
- Lien « Se désabonner » en un clic dans le courriel promo (actuellement : via page Contact)
- Afficher dans Marketing les envois refusés par Resend (aujourd'hui : erreur silencieuse) — proposé, reporté par Mario
- Arrêt automatique des ventes (à la fin de l'événement ou à une date « Fin des ventes ») — proposé ; aujourd'hui l'admin clique Désactiver
- Ménage contrôlé des dépendances (`npm audit` : 19 avertissements, surtout outils/xlsx) — ne **jamais** lancer `npm audit fix --force`
- Documents Platine confidentiels : si certains ne doivent jamais sortir du groupe, prévoir des liens qui expirent (bucket privé)
- Reconnaissances : permettre à l'admin de corriger ou retirer une entrée directement dans le rapport (aujourd'hui : via le leader)
- Reconnaissances : nom anglais des types (Rubis → Ruby…) — reporté par Mario
- Renommer `middleware.ts` en `proxy.ts` (avertissement Next 16, sans effet pour l'instant)

### Terminés (Session 7)
- Rôle développeur · RLS durcies · Statut Actif/Inactif + refusé · Rapport banquets (imprimer/envoyer) · Correction allergies · Bracelets par événement · Correction villes dupliquées · Filtre Groupe · Page Audios · Courriels professionnels + mot de passe oublié en français · Courriel promo · Nom complet + co-PCI dans la navbar · Unicité courriel / numéro Amway · Responsive complet (cellulaire et tablette) · Bouton Partager (documents Platine+) · Image bannière Marketing · Yager Group en priorité · Sous-groupes des leaders · Mes factures + PDF joint aux courriels · Carrousel (liens faciles, bouton, dates, cacher, 16:9 fixe) · Reconnaissances sur scène (saisie, rapport, feuilles de scène) · CSV admin retiré, CSV leaders en points-virgules · Nouvelle facture (une par achat, TPS/TVQ, adresse) · Rapport PDF des leaders (aperçu, téléchargement, envoi) · Tri date d'achat · Courriels : en-tête côte à côte + description promo lisible

### Terminés (Session 8 — nov. 2026)
- Ménage de la base avant la formation des leaders (événements inactifs + billets/reconnaissances/campagnes liés)
- Accueil : « Bonjour, Didier et Marguerite » (deux prénoms si co-PCI) ; plus de diapo « Votre leader » pour le leader du haut (ni diapo vide)
- **Conférences LEADERSHIP** (remplace « Platine+ seulement ») : badge 👑 ; accès = tous les leaders + PCI avec la case **« 👑 Accès Leadership »** (`comptes.acces_leadership`) cochée par l'admin (Gestion PCI) ou par **n'importe quel leader au-dessus** dans l'arbre (Profils PCI, une fiche ou plusieurs d'un coup — `/api/leader/acces-leadership`) ; billet déjà acheté reste valide si l'accès est retiré ; même règle sans frais ; `src/lib/leadership.ts`
- Sécurité : accès vérifié aussi **à l'achat** (lien direct refusé) ; promo Marketing d'une conférence Leadership envoyée seulement aux autorisés ; **sans frais calculé par le serveur** (plus jamais pris du navigateur)
- **Paliers de prix** : « Prix augmente le … » = fin du palier **en cours** ; toutes les comparaisons à l'**heure du Québec** (`src/lib/heureQuebec.ts`) — avant, le prix changeait 5 h trop tôt. Un palier = prix valide **jusqu'à** sa date ; après le dernier, le prix reste (l'événement reste en vente jusqu'à Désactiver)
- Admin événements : le prochain à l'horaire en premier, les terminés à la fin
- Reconnaissances : entrées du leader du haut visibles pour l'équipe (anti-doublon) + leaders sur la feuille de scène
- Mise en ligne sur **www.acceslybertech.com** + abonnements Pro (Vercel, Supabase, Resend)
- **Scanner caméra** du cellulaire pour les portiers
- **Plateforme bilingue FR / EN** complète (5 étapes + champs anglais de l'admin) — voir la section « Plateforme bilingue »
- **Page Contact** branchée sur Resend (le message arrive vraiment à l'admin)
- **Courriels : relance automatique** sur l'erreur 429 de Resend (jusqu'à 4 essais : 1 s, 2 s, 4 s, 8 s) — jamais sur les autres erreurs, pour éviter les doublons (`src/lib/email.ts`)
- **Ville prévue SUR PLACE** (2 déc. 2026, SQL `sql/ville-prevue.sql`) : à l'achat, si l'événement a 2 villes ou plus et que la personne choisit SUR PLACE, elle choisit sa ville (obligatoire, une par personne). Colonne `billets.ville_prevue_id` (prévision seulement — le billet reste valide dans toutes les villes ; le décompte réel = le scan). Admin › Billets : tableau Prévus / Scannés par ville ; BILLETS PLATINES : prévisions par ville de son groupe + ville sur chaque billet, CSV et rapport PDF ; Mes billets : « Ville prévue ». Billets offerts et anciens billets : « Non précisée »
- **Œil 👁 pour afficher le mot de passe** (connexion, inscription, réinitialisation, portiers) — `src/components/ChampMotDePasse.tsx`
- **Co-PCI par les leaders** (interrupteur admin `reglages.leaders_modifient_co_pci` + trace `co_pci_modifie_par/le`) ; **Offrir un billet** : leaders, co-PCI, recherche # Amway, anti-doublon, sans les conférences sans billet
- **Importation complète des PCI (21 déc. 2026)** : liste Amway « Germain Group - Backup Liste PCI complete » nettoyée (noms remis Prénom Nom, accents « ? » corrigés, villes coupées à 20 lettres complétées, leaders exclus) → **1070 PCI** (après retrait de 2 comptes de test) + 18 leaders. Chaque PCI relié à son leader **par numéro** (Claude Germain = #2425954, Alex Lamontagne = #5755526), tous avec consentement, période sans frais = date Amway → +1 an exactement (`periode_sf_debut` / `periode_sf_fin`, la plupart expirées ; sans date Amway = pas de sans frais). Script `scripts/import-pci.mjs` (colonnes « Début sans frais » / « Fin sans frais », lit les comptes par paquets). Fichiers Excel (données personnelles) dans `D:\MONTAGE\SITEWEB-GERMAIN-YAGER\`, **jamais dans le projet**
- **Lecture par paquets** partout où une liste peut dépasser 1000 (Gestion PCI, Admin Billets, banquets, rapports Excel/PDF, destinataires Marketing, Platines et plus, reconnaissances, accès Leadership, groupes) — `src/lib/paquets.ts`

---

## Règles de développement
- **Depuis Session 7 : Claude a accès au dossier local et écrit lui-même les fichiers**, après validation de Mario. Claude présente les changements, Mario valide, Claude écrit et vérifie TypeScript (`tsc`), Mario teste (`npm run dev`) puis fait git add/commit/push
- Claude ne peut pas exécuter de commandes sur le PC ni effacer de fichiers : Mario s'en charge
- Toujours utiliser `supabaseAdmin` côté serveur pour les requêtes admin
- Commits descriptifs après chaque groupe logique de features
- Mario travaille sur Windows, VS Code, terminal intégré
- GitHub auth via personal access token (classic, repo scope)
- En local, si une page existante donne 404 : arrêter le serveur, `Remove-Item -Recurse -Force .next`, relancer `npm run dev` (cache Turbopack)
- `GET /sw.js 404` en local = service worker de Courtier Horizon (même localhost:3000) — sans effet ; au besoin F12 → Application → Service workers → Unregister

---

### Identité visuelle (novembre 2026)
- **Yager Group en priorité partout** : logo Yager Group en premier et plus gros, puis logo Famille Germain plus petit avec « Membre du Yager Group » (barre du haut, connexion, en-tête des courriels)
- Nom en texte : **« Yager Group – Famille Germain »** (jamais l'ancien ordre)

---

*Dernière mise à jour : 27 novembre 2026 — Session 8 (Leadership, paliers, reconnaissances, mise en ligne acceslybertech.com, scanner caméra, plateforme bilingue FR/EN, page Contact)*
