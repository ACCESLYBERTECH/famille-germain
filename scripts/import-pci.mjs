// ============================================================
// IMPORT UNIQUE DE PCI / LEADERS À PARTIR D'UN FICHIER EXCEL
// (programme jetable — à effacer du projet après l'import)
//
// Le fichier Excel ne doit PAS être dans le dossier du projet (il irait sur GitHub).
//
// 1) Essai (ne crée rien, vérifie contre la vraie base) :
//      node scripts/import-pci.mjs "D:\MONTAGE\SITEWEB-GERMAIN-YAGER\Verification-Import-Leaders.xlsx" --essai
// 2) Import réel :
//      node scripts/import-pci.mjs "D:\MONTAGE\SITEWEB-GERMAIN-YAGER\Verification-Import-Leaders.xlsx"
// 3) Plus tard, seulement les liens « leader du leader » (colonne « No PCI de son leader ») :
//      node scripts/import-pci.mjs "…\fichier.xlsx" --leaders-seulement --essai   (puis sans --essai)
//
// - Lit l'onglet « Prêt à importer »
// - Rôle pris dans la colonne « Rôle » (leader ou pci), statut actif
// - Toujours AVEC consentement aux communications (courriels Marketing)
// - Aucun courriel envoyé : chacun utilise « Mot de passe oublié »
// - Un courriel ou un numéro déjà dans le site → sauté et signalé (rien n'est écrasé)
// - Leader : relié dès l'import avec « No PCI de son leader », sinon par le nom de « Leader (fichier) »
//   (sans accents ni majuscules, titulaire ou co-PCI d'un compte leader du site). Leader introuvable → sauté.
//   Ex. : node scripts/import-pci.mjs "D:\MONTAGE\SITEWEB-GERMAIN-YAGER\Verification-Import-PCI-1.xlsx" --essai
// - Période sans frais : colonnes « Début sans frais » et « Fin sans frais » (si présentes)
//   Ex. : node scripts/import-pci.mjs "D:\MONTAGE\SITEWEB-GERMAIN-YAGER\Verification-Import-PCI-Complete.xlsx" --essai
// ============================================================
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const XLSX = require('xlsx')
const { createClient } = require('@supabase/supabase-js')

const args = process.argv.slice(2)
const fichier = args.find(a => !a.startsWith('--'))
const ESSAI = args.includes('--essai')
const LEADERS_SEULEMENT = args.includes('--leaders-seulement')
if (!fichier || !fs.existsSync(fichier)) {
  console.error('❌ Fichier Excel introuvable. Exemple : node scripts/import-pci.mjs "D:\\chemin\\fichier.xlsx" --essai')
  process.exit(1)
}

// Clés Supabase lues dans .env.local (jamais affichées)
const env = {}
for (const ligne of fs.readFileSync(path.join(process.cwd(), '.env.local'), 'utf8').split(/\r?\n/)) {
  const m = ligne.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
  if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '')
}
if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error('❌ NEXT_PUBLIC_SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY absent de .env.local')
  process.exit(1)
}
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })

const COLONNES = {
  numero: 'No PCI', prenom_1: 'Prénom', nom_1: 'Nom', prenom_2: 'Prénom co-PCI', nom_2: 'Nom co-PCI',
  adresse: 'Adresse', ville: 'Ville', province: 'Province', code_postal: 'Code postal', pays: 'Pays',
  courriel: 'Courriel', telephone: 'Téléphone', date_inscription_amway: 'Inscription Amway', role: 'Rôle',
  leader: 'No PCI de son leader',
  leaderAncien: 'No PCI de son leader (à remplir plus tard)',
  leaderNom: 'Leader (fichier)',
  debut_sf: 'Début sans frais', fin_sf: 'Fin sans frais',
}
const wb = XLSX.readFile(fichier, { cellDates: true })
const feuille = wb.Sheets['Prêt à importer']
if (!feuille) { console.error('❌ Onglet « Prêt à importer » introuvable dans le fichier.'); process.exit(1) }
const brutes = XLSX.utils.sheet_to_json(feuille, { defval: null, raw: true })

const texte = v => (v === null || v === undefined || String(v).trim() === '' ? null : String(v).trim())
const numero = v => (texte(v) ?? '').replace(/[\s-]/g, '').toUpperCase() || null
const dateISO = v => {
  if (!v) return null
  if (v instanceof Date) return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}`
  const s = String(v).trim()
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null
}
const lignes = brutes.map((r, i) => ({
  ligne: i + 2,
  numero: numero(r[COLONNES.numero]),
  prenom_1: texte(r[COLONNES.prenom_1]), nom_1: texte(r[COLONNES.nom_1]),
  prenom_2: texte(r[COLONNES.prenom_2]), nom_2: texte(r[COLONNES.nom_2]),
  adresse: texte(r[COLONNES.adresse]), ville: texte(r[COLONNES.ville]), province: texte(r[COLONNES.province]),
  code_postal: texte(r[COLONNES.code_postal]), pays: texte(r[COLONNES.pays]) ?? 'Canada',
  courriel: (texte(r[COLONNES.courriel]) ?? '').toLowerCase() || null,
  telephone: texte(r[COLONNES.telephone]),
  date_inscription_amway: dateISO(r[COLONNES.date_inscription_amway]),
  role: (texte(r[COLONNES.role]) ?? 'pci').toLowerCase() === 'leader' ? 'leader' : 'pci',
  leader: numero(r[COLONNES.leader] ?? r[COLONNES.leaderAncien]),
  leaderNom: texte(r[COLONNES.leaderNom]),
  periode_sf_debut: dateISO(r[COLONNES.debut_sf]),
  periode_sf_fin: dateISO(r[COLONNES.fin_sf]),
})).filter(l => l.numero || l.courriel)

console.log(`\n📄 ${lignes.length} ligne(s) lue(s) dans « Prêt à importer »  —  ${ESSAI ? '🧪 MODE ESSAI (rien ne sera créé)' : '🚀 IMPORT RÉEL'}\n`)

// Comptes déjà dans le site
// Tous les comptes, 1000 à la fois (Supabase n'en renvoie jamais plus par demande)
const existants = []
let errExistants = null
for (let debut = 0; ; debut += 1000) {
  const { data, error } = await supabase.from('comptes').select('id, courriel, numero_amway, prenom_1, nom_1, prenom_2, nom_2, role, leader_id').order('id').range(debut, debut + 999)
  if (error) { errExistants = error; break }
  existants.push(...data)
  if (data.length < 1000) break
}
if (errExistants) { console.error('❌ Lecture des comptes :', errExistants.message); process.exit(1) }
const parCourriel = new Map(existants.map(c => [String(c.courriel ?? '').toLowerCase(), c]))
const parNumero = new Map(existants.filter(c => c.numero_amway).map(c => [String(c.numero_amway).replace(/[\s-]/g, '').toUpperCase(), c]))

// Trouver le leader d'une ligne : par son numéro, sinon par son nom (titulaire ou co-PCI d'un compte leader)
const sansAccents = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
function trouverLeader(l) {
  if (l.leader) {
    const c = parNumero.get(l.leader)
    if (!c) return { erreur: `leader #${l.leader} introuvable dans le site` }
    if (c.role !== 'leader') return { erreur: `#${l.leader} (${c.prenom_1} ${c.nom_1}) n'est pas un leader dans le site` }
    return { compte: c }
  }
  if (!l.leaderNom) return { compte: null }
  const cle = sansAccents(l.leaderNom)
  const trouves = existants.filter(c => c.role === 'leader' &&
    (sansAccents(`${c.prenom_1} ${c.nom_1}`) === cle || (c.prenom_2 && sansAccents(`${c.prenom_2} ${c.nom_2}`) === cle)))
  if (trouves.length === 1) return { compte: trouves[0] }
  if (trouves.length > 1) return { erreur: `plusieurs leaders s'appellent « ${l.leaderNom} »` }
  return { erreur: `leader « ${l.leaderNom} » introuvable dans le site` }
}

// ---------- Mode « leaders seulement » : remplir leader_id ----------
if (LEADERS_SEULEMENT) {
  let ok = 0, problemes = 0
  for (const l of lignes.filter(x => x.leader)) {
    const compte = parNumero.get(l.numero)
    const leader = parNumero.get(l.leader)
    if (!compte) { console.log(`⚠️  ligne ${l.ligne} #${l.numero} : compte introuvable dans le site`); problemes++; continue }
    if (!leader) { console.log(`⚠️  ligne ${l.ligne} #${l.numero} : leader #${l.leader} introuvable dans le site`); problemes++; continue }
    if (leader.id === compte.id) { console.log(`⚠️  ligne ${l.ligne} #${l.numero} : un compte ne peut pas être son propre leader`); problemes++; continue }
    console.log(`${ESSAI ? '🧪' : '✅'} ${compte.prenom_1} ${compte.nom_1} (#${l.numero})  →  leader : ${leader.prenom_1} ${leader.nom_1} (#${l.leader})`)
    if (!ESSAI) {
      const { error } = await supabase.from('comptes').update({ leader_id: leader.id }).eq('id', compte.id)
      if (error) { console.log(`   ❌ ${error.message}`); problemes++; continue }
    }
    ok++
  }
  console.log(`\nRésumé : ${ok} lien(s) ${ESSAI ? 'à faire' : 'faits'}, ${problemes} problème(s).\n`)
  process.exit(0)
}

// ---------- Import des comptes ----------
const crees = [], sautes = [], erreurs = []
const vusFichier = new Set()
for (const l of lignes) {
  const nom = `${l.prenom_1 ?? ''} ${l.nom_1 ?? ''}`.trim()
  const raison =
    !l.courriel || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(l.courriel) ? 'courriel manquant ou invalide'
    : !l.numero ? 'numéro de PCI manquant'
    : !l.prenom_1 || !l.nom_1 ? 'nom incomplet'
    : vusFichier.has(l.courriel) || vusFichier.has(l.numero) ? 'en double dans le fichier'
    : parCourriel.has(l.courriel) ? `courriel déjà dans le site (${parCourriel.get(l.courriel).prenom_1} ${parCourriel.get(l.courriel).nom_1})`
    : parNumero.has(l.numero) ? `numéro déjà dans le site (${parNumero.get(l.numero).prenom_1} ${parNumero.get(l.numero).nom_1})`
    : null
  vusFichier.add(l.courriel); vusFichier.add(l.numero)
  if (raison) { sautes.push({ ...l, nom, raison }); continue }

  const resLeader = trouverLeader(l)
  if (resLeader.erreur) { sautes.push({ ...l, nom, raison: resLeader.erreur }); continue }
  l.leaderTrouve = resLeader.compte

  if (ESSAI) { crees.push({ ...l, nom }); continue }

  const { data: auth, error: errAuth } = await supabase.auth.admin.createUser({
    email: l.courriel,
    password: crypto.randomBytes(24).toString('base64url'), // inconnu de tous : chacun fera « Mot de passe oublié »
    email_confirm: true,
  })
  if (errAuth) { erreurs.push({ ...l, nom, raison: errAuth.message }); continue }
  const { error: errCompte } = await supabase.from('comptes').insert({
    id: auth.user.id,
    prenom_1: l.prenom_1, nom_1: l.nom_1, prenom_2: l.prenom_2, nom_2: l.nom_2,
    courriel: l.courriel, telephone: l.telephone,
    adresse: l.adresse, ville: l.ville, province: l.province, code_postal: l.code_postal, pays: l.pays,
    numero_amway: l.numero, date_inscription_amway: l.date_inscription_amway,
    periode_sf_debut: l.periode_sf_debut, periode_sf_fin: l.periode_sf_fin,
    role: l.role, leader_id: l.leaderTrouve?.id ?? null, statut: 'actif',
    consentement_communications: true, // toutes les importations : AVEC consentement (décision de Mario)
  })
  if (errCompte) {
    await supabase.auth.admin.deleteUser(auth.user.id)
    erreurs.push({ ...l, nom, raison: errCompte.message }); continue
  }
  crees.push({ ...l, nom })
  parCourriel.set(l.courriel, { prenom_1: l.prenom_1, nom_1: l.nom_1 })
  parNumero.set(l.numero, { id: auth.user.id, prenom_1: l.prenom_1, nom_1: l.nom_1 })
}

console.log(`${ESSAI ? '🧪 Seraient créés' : '✅ Créés'} (${crees.length}) :`)
for (const c of crees) console.log(`   • ${c.nom}${c.prenom_2 ? ` & ${c.prenom_2} ${c.nom_2 ?? ''}` : ''}  #${c.numero}  ${c.courriel}  [${c.role}, consentement ✓${c.periode_sf_fin ? `, sans frais jusqu'au ${c.periode_sf_fin}` : ''}]${c.leaderTrouve ? `  → leader : ${c.leaderTrouve.prenom_1} ${c.leaderTrouve.nom_1}` : '  → aucun leader'}`)
if (sautes.length) {
  console.log(`\n⚠️  Sautés (${sautes.length}) — rien n'a été écrasé :`)
  for (const s of sautes) console.log(`   • ligne ${s.ligne}  ${s.nom}  #${s.numero ?? '?'}  → ${s.raison}`)
}
if (erreurs.length) {
  console.log(`\n❌ Erreurs (${erreurs.length}) :`)
  for (const e of erreurs) console.log(`   • ligne ${e.ligne}  ${e.nom}  → ${e.raison}`)
}
console.log(`\nRésumé : ${crees.length} ${ESSAI ? 'à créer' : 'créé(s)'}, ${sautes.length} sauté(s), ${erreurs.length} erreur(s).`)
if (ESSAI) console.log('Si tout est correct, relancez la même commande SANS --essai.\n')
else console.log('Aucun courriel envoyé : chacun utilise « Mot de passe oublié » à la page de connexion.\n')
