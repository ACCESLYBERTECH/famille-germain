'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import FiltreGroupe from '@/components/FiltreGroupe'
import Reconnaissances, { type PersonneChoix } from './Reconnaissances'
import type { EvenementReconnaissances, TypeReconnaissance, EntreeVirtuel, LigneSurPlace, LeaderOrdonne } from '@/lib/reconnaissances'
import { correspondGroupe, cheminsGroupes, libelleFiltreGroupe, SANS_GROUPE } from '@/lib/groupes'
import { useLangue, useT } from '@/i18n/client'
import { dateCourte } from '@/i18n/format'
import { maintenantQuebec } from '@/lib/heureQuebec'

interface PCI {
  id: string
  prenom_1: string
  nom_1: string
  prenom_2: string | null
  nom_2: string | null
  courriel: string
  telephone: string
  ville: string
  province: string
  numero_amway: string
  periode_sf_fin: string | null
  statut: string
  role: string
  leader_id: string | null
  groupe: string | null
  acces_leadership?: boolean | null
}

interface Billet {
  id: string
  compte_id: string
  nom_pci: string
  statut: string
  prix_paye: number
  est_sans_frais: boolean
  created_at: string
  mode_participation: string | null
  ville_prevue_id?: string | null
  ville_prevue?: { nom_ville: string } | null
  evenements: { nom: string; date_debut: string; date_fin?: string | null; a_banquet: boolean; villes?: { id: string; nom_ville: string; ordre: number }[] } | null
}

interface Leader {
  id: string
  prenom_1: string
  nom_1: string
}

interface BanquetAchete {
  billet_id: string
  banquet_id: string
  nom_pci: string
}

interface Props {
  pcis: PCI[]
  billets: Billet[]
  leadersGroupe: Leader[]
  leaderConnecteId: string
  banquetsAchetes: BanquetAchete[]
  estAdmin?: boolean
  // Interrupteur de l'admin : les leaders peuvent ajouter ou modifier le co-PCI
  coPciModifiable?: boolean
  reconnaissances?: {
    evenements: EvenementReconnaissances[]
    types: TypeReconnaissance[]
    erreurTypes?: string | null
    ordreLeaders?: LeaderOrdonne[]
    virtuel: EntreeVirtuel[]
    surPlace: LigneSurPlace[]
    personnes: PersonneChoix[]
  }
}

type TriBillets = 'nom' | 'evenement' | 'statut' | 'date'
type TriProfils = 'nom' | 'numero_amway' | 'ville'

export default function PlatinesEtPlus({ pcis, billets, leadersGroupe, leaderConnecteId, banquetsAchetes, estAdmin = false, coPciModifiable = false, reconnaissances }: Props) {
  const [onglet, setOnglet] = useState<'billets' | 'profils' | 'inactifs' | 'reconnaissances'>('billets')
  const [statutEdit, setStatutEdit] = useState('actif')
  const [statutChargement, setStatutChargement] = useState(false)
  const [statutSauvegarde, setStatutSauvegarde] = useState(false)
  const [coPrenom, setCoPrenom] = useState('')
  const [coNom, setCoNom] = useState('')
  const [coChargement, setCoChargement] = useState(false)
  const [coMessage, setCoMessage] = useState<{ type: 'succes' | 'erreur'; texte: string } | null>(null)
  const router = useRouter()
  const langue = useLangue()
  const tl = useT().leader
  const tErreurs = useT().erreursLeader
  // Date et heure courtes, dans la langue choisie
  const dateHeure = (d: string) => new Date(d).toLocaleString(langue === 'en' ? 'en-CA' : 'fr-CA', { dateStyle: 'short', timeStyle: 'short' })
  // Libellé du filtre Groupe (Tous / Sans groupe traduits)
  const libelleGroupe = (f: string) => !f ? tl.tousGroupes : f === SANS_GROUPE ? tl.sansGroupe : libelleFiltreGroupe(f)

  // Profils actifs et inactifs (l'historique des billets n'est jamais touché)
  const pcisActifs = useMemo(() => pcis.filter(p => p.statut !== 'inactif'), [pcis])
  const pcisInactifs = useMemo(() => pcis.filter(p => p.statut === 'inactif'), [pcis])
  const [recherche, setRecherche] = useState('')
  const [filtreEvenement, setFiltreEvenement] = useState('')
  const [filtreLeader, setFiltreLeader] = useState('')
  const [filtreGroupe, setFiltreGroupe] = useState('')
  const [triBillets, setTriBillets] = useState<TriBillets>('nom')

  // Rapport PDF : aperçu, téléchargement, envoi par courriel (seulement après l'aperçu)
  const [rapport, setRapport] = useState<{ url: string; nomFichier: string } | null>(null)
  const [rapportOuvert, setRapportOuvert] = useState(false)
  const [rapportChargement, setRapportChargement] = useState(false)
  const [rapportErreur, setRapportErreur] = useState<string | null>(null)
  const [rapportCourriel, setRapportCourriel] = useState('')
  const [rapportMessage, setRapportMessage] = useState('')
  const [rapportEnvoi, setRapportEnvoi] = useState<'non' | 'envoi' | 'envoye'>('non')
  const [triProfils, setTriProfils] = useState<TriProfils>('nom')
  const [profilOuvert, setProfilOuvert] = useState<PCI | null>(null)
  const [groupeEdit, setGroupeEdit] = useState('')
  const [sauvegroupeChargement, setSauveGroupeChargement] = useState(false)
  const [groupeSauvegarde, setGroupeSauvegarde] = useState(false)
  const [groupeErreur, setGroupeErreur] = useState<string | null>(null)

  // Classement de plusieurs PCI d'un coup
  const [selection, setSelection] = useState<Set<string>>(new Set())
  const [groupeLot, setGroupeLot] = useState('')
  const [lotChargement, setLotChargement] = useState(false)
  const [lotMessage, setLotMessage] = useState<{ type: 'succes' | 'erreur'; texte: string } | null>(null)

  // Un leader classe seulement SES PCI (ceux qui l'ont choisi comme leader)
  const peutClasser = (p: PCI) => estAdmin || p.leader_id === leaderConnecteId
  // Accès Leadership : n'importe quel PCI de son organisation (tous les niveaux), jamais soi-même
  const peutLeadership = (p: PCI) => p.role === 'pci' && p.id !== leaderConnecteId
  const peutSelectionner = (p: PCI) => peutClasser(p) || peutLeadership(p)
  const [leadershipChargement, setLeadershipChargement] = useState(false)
  const [leadershipErreur, setLeadershipErreur] = useState<string | null>(null)
  // Accès modifiés pendant la visite (affichage immédiat, avant le rafraîchissement)
  const [accesModifies, setAccesModifies] = useState<Record<string, boolean>>({})
  const aLeadership = (p: PCI) => (p.id in accesModifies ? accesModifies[p.id] : p.acces_leadership === true)

  // Groupes existants proposés pendant qu'on tape
  const elementsGroupes = useMemo(() => pcis.map(p => ({ groupe: p.groupe, leader_id: p.leader_id })), [pcis])
  const suggestionsPour = (leaderId: string | null) => cheminsGroupes(elementsGroupes, leaderId ?? '')
  const suggestionsLot = useMemo(
    () => estAdmin
      ? Array.from(new Set(leadersGroupe.map(l => l.id).concat(leaderConnecteId).flatMap(id => cheminsGroupes(elementsGroupes, id)))).sort()
      : cheminsGroupes(elementsGroupes, leaderConnecteId),
    [elementsGroupes, estAdmin, leadersGroupe, leaderConnecteId]
  )

  // Un événement est « passé » le lendemain de sa date de fin (heure du Québec).
  // Les billets virtuels ne sont jamais scannés : le scan ne mesure que la présence SUR PLACE.
  const aujourdhui = maintenantQuebec().toISOString().slice(0, 10)
  const finEvenement = (b: Billet) => (b.evenements?.date_fin || b.evenements?.date_debut || '').slice(0, 10)
  const estPasse = (b: Billet) => { const fin = finEvenement(b); return fin !== '' && fin < aujourdhui }

  // À venir d'abord (le plus proche en premier), puis les événements passés (le plus récent en premier)
  const evenements = useMemo(() => {
    const infos = new Map<string, { fin: string; passe: boolean }>()
    billets.forEach(b => { if (b.evenements?.nom) infos.set(b.evenements.nom, { fin: finEvenement(b), passe: estPasse(b) }) })
    return Array.from(infos.entries())
      .sort(([, a], [, z]) => a.passe !== z.passe ? (a.passe ? 1 : -1) : a.passe ? z.fin.localeCompare(a.fin) : a.fin.localeCompare(z.fin))
      .map(([nom]) => nom)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [billets, aujourdhui])
  const evenementPasse = useMemo(() => {
    const m: Record<string, boolean> = {}
    billets.forEach(b => { if (b.evenements?.nom) m[b.evenements.nom] = estPasse(b) })
    return m
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [billets, aujourdhui])
  const statsGroupe = useMemo(() => {
    const valides = billets.filter(b => b.statut !== 'rembourse')
    const aVenir = valides.filter(b => !estPasse(b))
    const passes = valides.filter(b => estPasse(b))
    const passesSurPlace = passes.filter(b => b.mode_participation !== 'virtuel')
    return {
      aVenir: aVenir.length,
      aVenirSurPlace: aVenir.filter(b => b.mode_participation !== 'virtuel').length,
      passes: passes.length,
      passesSurPlace: passesSurPlace.length,
      passesScannes: passesSurPlace.filter(b => b.statut === 'utilise').length,
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [billets, aujourdhui])

  const totauxParEvenement = useMemo(() => {
    const totaux: Record<string, { total: number; surPlace: number; virtuel: number; presents: number }> = {}
    billets.filter(b => b.statut !== 'rembourse').forEach(b => {
      const nom = b.evenements?.nom ?? 'Inconnu'
      if (!totaux[nom]) totaux[nom] = { total: 0, surPlace: 0, virtuel: 0, presents: 0 }
      totaux[nom].total++
      if (b.mode_participation === 'virtuel') totaux[nom].virtuel++
      else { totaux[nom].surPlace++; if (b.statut === 'utilise') totaux[nom].presents++ }
    })
    return totaux
  }, [billets])

  // Événements à plusieurs villes : prévisions SUR PLACE de son groupe, par ville (choix fait à l'achat)
  const villesParEvenement = useMemo(() => {
    const resultat: Record<string, { lignes: { nom: string; prevus: number }[]; nonPrecisee: number }> = {}
    const actifs = billets.filter(b => b.statut !== 'rembourse')
    actifs.forEach(b => {
      const nom = b.evenements?.nom ?? 'Inconnu'
      const villes = b.evenements?.villes ?? []
      if (villes.length < 2 || resultat[nom]) return
      const sp = actifs.filter(x => x.evenements?.nom === nom && x.mode_participation !== 'virtuel')
      resultat[nom] = {
        lignes: [...villes].sort((x, y) => x.ordre - y.ordre).map(v => ({ nom: v.nom_ville, prevus: sp.filter(x => x.ville_prevue_id === v.id).length })),
        nonPrecisee: sp.filter(x => !x.ville_prevue_id || !villes.some(v => v.id === x.ville_prevue_id)).length,
      }
    })
    return resultat
  }, [billets])

  function nomLeader(leaderId: string | null): string | null {
    if (!leaderId) return null
    const l = leadersGroupe.find(l => l.id === leaderId)
    return l ? `${l.prenom_1} ${l.nom_1}` : null
  }

  // Toute l'équipe du leader choisi dans le filtre : ses PCI directs, puis ceux de ses leaders
  // en dessous, et ainsi de suite jusqu'en bas de l'arbre (ex. David → Normand → Mario → ses PCI)
  const equipeDuLeader = useMemo(() => {
    if (!filtreLeader) return null
    const enfants = new Map<string, string[]>()
    for (const p of pcis) {
      if (!p.leader_id) continue
      if (!enfants.has(p.leader_id)) enfants.set(p.leader_id, [])
      enfants.get(p.leader_id)!.push(p.id)
    }
    const equipe = new Set<string>()
    const aVisiter = [filtreLeader]
    while (aVisiter.length > 0) {
      const id = aVisiter.shift()!
      for (const enfant of enfants.get(id) ?? []) {
        if (!equipe.has(enfant) && enfant !== filtreLeader) { equipe.add(enfant); aVisiter.push(enfant) }
      }
    }
    return equipe
  }, [pcis, filtreLeader])

  // Liste des leaders en arbre (chacun sous son leader) pour le menu déroulant
  const leadersEnArbre = useMemo(() => {
    const ids = new Set(leadersGroupe.map(l => l.id))
    const parentDe = new Map(pcis.map(p => [p.id, p.leader_id]))
    const nom = (l: { prenom_1: string; nom_1: string }) => `${l.prenom_1} ${l.nom_1}`
    const tries = [...leadersGroupe].sort((a, b) => nom(a).localeCompare(nom(b), 'fr-CA'))
    const resultat: { id: string; libelle: string }[] = []
    const vus = new Set<string>()
    const ajouter = (l: { id: string; prenom_1: string; nom_1: string }, niveau: number) => {
      if (vus.has(l.id)) return
      vus.add(l.id)
      resultat.push({ id: l.id, libelle: `${'\u00A0\u00A0\u00A0'.repeat(niveau)}${niveau > 0 ? '↳ ' : ''}${nom(l)}` })
      tries.filter(e => parentDe.get(e.id) === l.id).forEach(e => ajouter(e, niveau + 1))
    }
    tries.filter(l => !ids.has(parentDe.get(l.id) ?? '')).forEach(l => ajouter(l, 0))
    tries.forEach(l => ajouter(l, 0))   // sécurité : aucun leader oublié
    return resultat
  }, [leadersGroupe, pcis])

  // Billets : le leader choisi + toute son équipe
  const idsPCIFiltresParLeader = useMemo(() => {
    if (!equipeDuLeader) return null
    return new Set([...equipeDuLeader, filtreLeader])
  }, [equipeDuLeader, filtreLeader])

  const idsPCIFiltresParGroupe = useMemo(() => {
    if (!filtreGroupe) return null
    return new Set(pcis.filter(p => correspondGroupe(p.groupe, filtreGroupe, p.leader_id)).map(p => p.id))
  }, [pcis, filtreGroupe])

  const billetsFiltres = useMemo(() => {
    let result = billets.filter(b => {
      const matchRecherche = recherche.length < 2 ? true :
        b.nom_pci.toLowerCase().includes(recherche.toLowerCase()) ||
        !!pcis.find(p => p.id === b.compte_id &&
          (`${p.prenom_1} ${p.nom_1}`.toLowerCase().includes(recherche.toLowerCase()) ||
          p.numero_amway.toLowerCase().includes(recherche.toLowerCase())))
      const matchEvenement = filtreEvenement === '' ? true : b.evenements?.nom === filtreEvenement
      const matchLeader = !idsPCIFiltresParLeader ? true : idsPCIFiltresParLeader.has(b.compte_id)
      const matchGroupe = !idsPCIFiltresParGroupe ? true : idsPCIFiltresParGroupe.has(b.compte_id)
      return matchRecherche && matchEvenement && matchLeader && matchGroupe
    })

    // À égalité (même statut, même nom...) : toujours du plus récent achat au plus ancien
    const plusRecent = (a: { created_at: string }, b: { created_at: string }) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    result = [...result].sort((a, b) => {
      if (triBillets === 'nom') return (a.nom_pci.localeCompare(b.nom_pci)) || plusRecent(a, b)
      if (triBillets === 'evenement') return ((a.evenements?.nom ?? '').localeCompare(b.evenements?.nom ?? '')) || plusRecent(a, b)
      if (triBillets === 'statut') return (a.statut.localeCompare(b.statut)) || plusRecent(a, b)
      if (triBillets === 'date') return plusRecent(a, b)
      return 0
    })

    return result
  }, [billets, recherche, filtreEvenement, idsPCIFiltresParLeader, idsPCIFiltresParGroupe, triBillets, pcis])

  const pcisFiltres = useMemo(() => {
    const listeProfils = onglet === 'inactifs' ? pcisInactifs : pcisActifs
    let result = listeProfils.filter(p => {
      const matchRecherche = recherche.length < 2 ? true :
        `${p.prenom_1} ${p.nom_1}`.toLowerCase().includes(recherche.toLowerCase()) ||
        p.courriel.toLowerCase().includes(recherche.toLowerCase()) ||
        p.numero_amway.toLowerCase().includes(recherche.toLowerCase())
      const matchLeader = !equipeDuLeader ? true : equipeDuLeader.has(p.id)
      const matchGroupe = correspondGroupe(p.groupe, filtreGroupe, p.leader_id)
      return matchRecherche && matchLeader && matchGroupe
    })

    result = [...result].sort((a, b) => {
      if (triProfils === 'nom') return a.nom_1.localeCompare(b.nom_1)
      if (triProfils === 'numero_amway') return a.numero_amway.localeCompare(b.numero_amway)
      if (triProfils === 'ville') return a.ville.localeCompare(b.ville)
      return 0
    })

    return result
  }, [pcisActifs, pcisInactifs, onglet, recherche, equipeDuLeader, filtreGroupe, triProfils])

  async function sauvegarderGroupe() {
    if (!profilOuvert) return
    setSauveGroupeChargement(true)
    setGroupeErreur(null)

    const res = await fetch('/api/leader/modifier-groupe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: profilOuvert.id, groupe: groupeEdit }),
    })
    const data = await res.json().catch(() => ({}))
    setSauveGroupeChargement(false)

    if (!res.ok) {
      setGroupeErreur(data.error ?? tl.erreurSauvegarde)
      return
    }
    profilOuvert.groupe = data.groupe ?? null
    setGroupeEdit(data.groupe ?? '')
    setGroupeSauvegarde(true)
    setTimeout(() => setGroupeSauvegarde(false), 2000)
    router.refresh()
  }

  function basculerSelection(id: string) {
    setSelection(prev => {
      const suivant = new Set(prev)
      if (suivant.has(id)) suivant.delete(id)
      else suivant.add(id)
      return suivant
    })
    setLotMessage(null)
  }

  async function appliquerGroupeLot(retirer: boolean) {
    if (selection.size === 0) return
    if (!retirer && !groupeLot.trim()) {
      setLotMessage({ type: 'erreur', texte: tl.choisirGroupe })
      return
    }
    // Le groupe ne s'applique qu'à SES propres PCI (ceux des autres leaders sont ignorés)
    const idsGroupe = pcis.filter(p => selection.has(p.id) && peutClasser(p)).map(p => p.id)
    const ignores = selection.size - idsGroupe.length
    if (idsGroupe.length === 0) {
      setLotMessage({ type: 'erreur', texte: tl.autresLeadersSeulement })
      return
    }
    setLotChargement(true)
    setLotMessage(null)
    const res = await fetch('/api/leader/modifier-groupe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: idsGroupe, groupe: retirer ? '' : groupeLot }),
    })
    const data = await res.json().catch(() => ({}))
    setLotChargement(false)
    if (!res.ok) {
      setLotMessage({ type: 'erreur', texte: data.error ?? tl.erreurSauvegarde })
      return
    }
    const nombre = idsGroupe.length
    const note = ignores > 0 ? tl.nonTouches(ignores) : ''
    setLotMessage({
      type: 'succes',
      texte: (retirer
        ? tl.retiresGroupe(nombre)
        : tl.placesGroupe(nombre, data.groupe)) + note,
    })
    setSelection(new Set())
    setGroupeLot('')
    router.refresh()
  }

  // Donner ou retirer l'accès Leadership à un ou plusieurs PCI
  async function changerLeadership(ids: string[], acces: boolean): Promise<string | null> {
    const res = await fetch('/api/leader/acces-leadership', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids, acces }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) return data.error ?? tl.erreurSauvegarde
    const modifies: string[] = data.ids ?? ids
    setAccesModifies(prev => {
      const suivant = { ...prev }
      modifies.forEach(i => { suivant[i] = acces })
      return suivant
    })
    router.refresh()
    return null
  }

  async function appliquerLeadershipLot(acces: boolean) {
    const ids = pcis.filter(p => selection.has(p.id) && peutLeadership(p)).map(p => p.id)
    if (ids.length === 0) {
      setLotMessage({ type: 'erreur', texte: tl.leadersDejaAcces })
      return
    }
    setLotChargement(true)
    setLotMessage(null)
    const erreur = await changerLeadership(ids, acces)
    setLotChargement(false)
    if (erreur) {
      setLotMessage({ type: 'erreur', texte: erreur })
      return
    }
    const n = ids.length
    setLotMessage({
      type: 'succes',
      texte: acces
        ? tl.leadershipDonne(n)
        : tl.leadershipRetire(n),
    })
    setSelection(new Set())
  }

  async function basculerLeadershipProfil(acces: boolean) {
    if (!profilOuvert) return
    setLeadershipChargement(true)
    setLeadershipErreur(null)
    const erreur = await changerLeadership([profilOuvert.id], acces)
    setLeadershipChargement(false)
    if (erreur) setLeadershipErreur(erreur)
  }

  function demandeRapport() {
    return {
      billetIds: billetsFiltres.map(b => b.id),
      evenement: filtreEvenement,
      leaderFiltre: filtreLeader,
      groupe: filtreGroupe,
    }
  }

  async function ouvrirRapport() {
    setRapportOuvert(true)
    setRapportErreur(null)
    setRapportEnvoi('non')
    setRapportChargement(true)
    if (rapport) URL.revokeObjectURL(rapport.url)
    setRapport(null)
    const res = await fetch('/api/leader/rapport-billets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'pdf', ...demandeRapport() }),
    })
    setRapportChargement(false)
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      setRapportErreur(data.error ?? tl.erreurRapport)
      return
    }
    const nomFichier = res.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1] ?? 'rapport-billets.pdf'
    const blob = await res.blob()
    setRapport({ url: URL.createObjectURL(blob), nomFichier })
  }

  function fermerRapport() {
    setRapportOuvert(false)
    if (rapport) URL.revokeObjectURL(rapport.url)
    setRapport(null)
  }

  async function envoyerRapport() {
    setRapportErreur(null)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rapportCourriel.trim())) { setRapportErreur(tl.courrielInvalide); return }
    setRapportEnvoi('envoi')
    const res = await fetch('/api/leader/rapport-billets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'envoyer', destinataire: rapportCourriel.trim(), message: rapportMessage, ...demandeRapport() }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) { setRapportEnvoi('non'); setRapportErreur(data.error ?? tl.erreurEnvoi); return }
    setRapportEnvoi('envoye')
  }

  function exporterCSV() {
    const entetes = tl.csv.entetes

    const lignes = billetsFiltres.map(b => {
      const pci = pcis.find(p => p.id === b.compte_id)
      const date = dateHeure(b.created_at)
      const nom = b.nom_pci
      const amway = pci?.numero_amway ?? ''
      const groupe = pci?.groupe ?? ''
      const leader = pci ? (nomLeader(pci.leader_id) ?? '') : ''
      const evenement = b.evenements?.nom ?? ''
      const statut = statutBilletLabel(b.statut)
      const banquet = b.est_sans_frais && b.evenements?.a_banquet
        ? (banquetsAchetes.some(ba => ba.billet_id === b.id) ? tl.avecBanquet : tl.sansBanquet)
        : ''
      const mode = b.mode_participation === 'virtuel' ? tl.virtuel : tl.surPlace
      const ville = b.mode_participation === 'virtuel' ? '' : (b.ville_prevue?.nom_ville ?? '')
      return [date, nom, amway, groupe, leader, evenement, statut, mode, ville, banquet]
    })

    const contenu = [entetes, ...lignes]
      // Point-virgule : Excel en français ouvre alors chaque information dans sa propre colonne
      .map(ligne => ligne.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(';'))
      .join('\r\n')

    const blob = new Blob(['\uFEFF' + contenu], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const lien = document.createElement('a')
    lien.href = url
    const nomFichier = filtreEvenement
      ? `${tl.csv.fichier}-${filtreEvenement.replace(/\s+/g, '-')}.csv`
      : filtreGroupe
      ? `${tl.csv.fichier}-${libelleGroupe(filtreGroupe).replace(/\s*\/\s*/g, '_').replace(/\s+/g, '-')}.csv`
      : `${tl.csv.fichier}.csv`
    lien.download = nomFichier
    lien.click()
    URL.revokeObjectURL(url)
  }

  function ouvrirProfil(pci: PCI) {
    setProfilOuvert(pci)
    setGroupeEdit(pci.groupe ?? '')
    setGroupeSauvegarde(false)
    setGroupeErreur(null)
    setStatutEdit(pci.statut)
    setStatutSauvegarde(false)
    setLeadershipErreur(null)
    // Co-PCI déjà au dossier : affiché tel quel, le leader peut le corriger ou ne pas y toucher
    setCoPrenom(pci.prenom_2 ?? '')
    setCoNom(pci.nom_2 ?? '')
    setCoMessage(null)
  }

  async function sauvegarderCoPci() {
    if (!profilOuvert) return
    const prenom = coPrenom.trim()
    const nom = coNom.trim()
    if ((prenom && !nom) || (!prenom && nom)) {
      setCoMessage({ type: 'erreur', texte: tErreurs.coPciIncomplet })
      return
    }
    // Retrait : on demande de confirmer
    if (!prenom && !nom && profilOuvert.prenom_2) {
      if (!confirm(tl.confirmerRetraitCoPci(`${profilOuvert.prenom_2} ${profilOuvert.nom_2 ?? ''}`.trim()))) return
    }
    setCoChargement(true)
    setCoMessage(null)
    const res = await fetch('/api/leader/co-pci', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: profilOuvert.id, prenom_2: prenom, nom_2: nom }),
    })
    const data = await res.json().catch(() => ({}))
    setCoChargement(false)
    if (!res.ok) {
      setCoMessage({ type: 'erreur', texte: data.error ?? tl.erreurSauvegarde })
      return
    }
    setProfilOuvert({ ...profilOuvert, prenom_2: data.prenom_2, nom_2: data.nom_2 })
    setCoMessage({ type: 'succes', texte: data.prenom_2 ? tl.coPciSauve : tl.coPciRetire })
    router.refresh()
  }

  async function sauvegarderStatut() {
    if (!profilOuvert) return
    setStatutChargement(true)
    const res = await fetch('/api/leader/modifier-statut', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: profilOuvert.id, statut: statutEdit }),
    })
    setStatutChargement(false)
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      alert(data.error ?? tl.erreurSauvegarde)
      return
    }
    setStatutSauvegarde(true)
    profilOuvert.statut = statutEdit
    setTimeout(() => setStatutSauvegarde(false), 2000)
    router.refresh()
  }

  const statutBilletStyle = (statut: string) => {
    if (statut === 'vendu') return { backgroundColor: '#E3F2FD', color: '#2E86C1' }
    if (statut === 'utilise') return { backgroundColor: '#E8F5E9', color: '#4CAF7D' }
    if (statut === 'rembourse') return { backgroundColor: '#FFF3E0', color: '#E57373' }
    return {}
  }

  const statutBilletLabel = (statut: string) => {
    if (statut === 'vendu') return tl.statutVendu
    if (statut === 'utilise') return tl.statutUtilise
    if (statut === 'rembourse') return tl.statutRembourse
    return statut
  }

  const ongletClass = (actif: boolean) =>
    `px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${actif ? 'text-white' : 'text-gray-500'}`

  const triClass = (actif: boolean) =>
    `px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${actif ? 'text-white' : 'text-gray-500'}`

  return (
    <div>
      {/* Stats rapides */}
      <div className="grid grid-cols-3 gap-4 mb-4">
        <div className="bg-white rounded-xl p-4 shadow-sm text-center">
          <p className="text-2xl font-bold" style={{ color: '#1A2535' }}>{pcis.length}</p>
          <p className="text-xs mt-1" style={{ color: '#666666' }}>{tl.pcisGroupe}</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm text-center">
          <p className="text-2xl font-bold" style={{ color: '#2E86C1' }}>{statsGroupe.aVenir}</p>
          <p className="text-xs mt-1" style={{ color: '#666666' }}>{tl.evenementsAVenir}</p>
          <p className="text-xs mt-1" style={{ color: '#999999' }}>{tl.surPlaceVirtuels(statsGroupe.aVenirSurPlace, statsGroupe.aVenir - statsGroupe.aVenirSurPlace)}</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm text-center">
          <p className="text-2xl font-bold" style={{ color: '#4CAF7D' }}>{statsGroupe.passes}</p>
          <p className="text-xs mt-1" style={{ color: '#666666' }}>{tl.evenementsPasses}</p>
          <p className="text-xs mt-1" style={{ color: '#999999' }}>{tl.surPlaceVirtuels(statsGroupe.passesSurPlace, statsGroupe.passes - statsGroupe.passesSurPlace)}</p>
          {statsGroupe.passesSurPlace > 0 && (
            <p className="text-xs" style={{ color: '#999999' }}>{tl.presenceSurPlace(statsGroupe.passesScannes, statsGroupe.passesSurPlace)}</p>
          )}
        </div>
      </div>

      {/* Totaux par événement */}
      {evenements.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-4 mb-4">
          <p className="text-xs font-bold uppercase tracking-wide mb-3" style={{ color: '#C9A84C' }}>{tl.billetsParEvenement}</p>
          <div className="space-y-2">
            {evenements.map(ev => {
              const stats = totauxParEvenement[ev] ?? { total: 0, surPlace: 0, virtuel: 0, presents: 0 }
              const passe = evenementPasse[ev]
              return (
                <div key={ev}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm font-medium" style={{ color: passe ? '#888888' : '#1A2535' }}>
                      {ev}
                      {passe && <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-medium" style={{ backgroundColor: '#EEEEEE', color: '#666666' }}>{tl.passe}</span>}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ backgroundColor: '#E3F2FD', color: '#2E86C1' }}>
                      {tl.nbBillets(stats.total)}
                    </span>
                  </div>
                  <div className="flex gap-3 ml-1">
                    <span className="text-xs" style={{ color: '#4CAF7D' }}>🏛️ {tl.surPlace}{tl.dp}<strong>{stats.surPlace}</strong></span>
                    <span className="text-xs" style={{ color: '#2E86C1' }}>💻 {tl.virtuel}{tl.dp}<strong>{stats.virtuel}</strong></span>
                    {passe && stats.surPlace > 0 && (
                      <span className="text-xs" style={{ color: '#666666' }}>✅ {tl.presents(stats.presents, stats.surPlace)}</span>
                    )}
                  </div>
                  {villesParEvenement[ev] && !passe && (
                    <div className="mt-2 ml-1 rounded-lg overflow-hidden max-w-sm" style={{ border: '1px solid #E8E4DC' }}>
                      <p className="px-3 py-1.5 text-xs font-medium" style={{ backgroundColor: '#F8F7F4', color: '#666666' }}>🏙️ {tl.previsionsVilles}</p>
                      {villesParEvenement[ev].lignes.map(v => (
                        <div key={v.nom} className="flex justify-between px-3 py-1.5 text-xs border-t" style={{ borderColor: '#F0EDE6', color: '#1A2535' }}>
                          <span>{v.nom}</span>
                          <strong>{v.prevus}</strong>
                        </div>
                      ))}
                      {villesParEvenement[ev].nonPrecisee > 0 && (
                        <div className="flex justify-between px-3 py-1.5 text-xs border-t" style={{ borderColor: '#F0EDE6', color: '#999999' }}>
                          <span>{tl.villeNonPrecisee}</span>
                          <span>{villesParEvenement[ev].nonPrecisee}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Rapport PDF + export CSV */}
      <div className={`flex justify-end gap-2 flex-wrap mb-2 ${onglet === 'reconnaissances' ? 'invisible' : ''}`}>
        <button onClick={ouvrirRapport} disabled={billetsFiltres.length === 0} className="px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50" style={{ backgroundColor: '#1A2535' }}>
          📄 {tl.rapportPdf} ({billetsFiltres.length})
        </button>
        <button onClick={exporterCSV} className="px-4 py-2 rounded-lg text-sm font-medium text-white" style={{ backgroundColor: '#2E86C1' }}>
          ⬇️ CSV ({billetsFiltres.length})
        </button>
      </div>

      {/* Onglets */}
      <div className="flex gap-2 mb-0 flex-wrap">
        <button onClick={() => setOnglet('billets')} className={ongletClass(onglet === 'billets')} style={onglet === 'billets' ? { backgroundColor: '#C9A84C' } : { backgroundColor: '#E0E0E0' }}>
          {tl.ongletBillets} ({billets.length})
        </button>
        <button onClick={() => setOnglet('profils')} className={ongletClass(onglet === 'profils')} style={onglet === 'profils' ? { backgroundColor: '#C9A84C' } : { backgroundColor: '#E0E0E0' }}>
          {tl.ongletProfils} ({pcisActifs.length})
        </button>
        <button onClick={() => setOnglet('inactifs')} className={ongletClass(onglet === 'inactifs')} style={onglet === 'inactifs' ? { backgroundColor: '#C9A84C' } : { backgroundColor: '#E0E0E0' }}>
          {tl.ongletInactifs} ({pcisInactifs.length})
        </button>
        {reconnaissances && (
          <button onClick={() => setOnglet('reconnaissances')} className={ongletClass(onglet === 'reconnaissances')} style={onglet === 'reconnaissances' ? { backgroundColor: '#C9A84C' } : { backgroundColor: '#E0E0E0' }}>
            🏆 {tl.ongletReconnaissances}
          </button>
        )}
      </div>

      {onglet === 'reconnaissances' && reconnaissances ? (
        <div className="bg-white rounded-b-2xl rounded-tr-2xl shadow">
          <Reconnaissances
            evenements={reconnaissances.evenements}
            types={reconnaissances.types}
            erreurTypes={reconnaissances.erreurTypes}
            ordreLeaders={reconnaissances.ordreLeaders ?? []}
            virtuel={reconnaissances.virtuel}
            surPlace={reconnaissances.surPlace}
            personnes={reconnaissances.personnes}
            moiId={leaderConnecteId}
            nomLeader={nomLeader}
          />
        </div>
      ) : (
      <div className="bg-white rounded-b-2xl rounded-tr-2xl shadow">
        {/* Barre de filtres */}
        <div className="p-4 border-b space-y-3" style={{ borderColor: '#E0E0E0' }}>
          <input className="w-full border rounded-lg px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-yellow-400" style={{ borderColor: '#E0E0E0' }} placeholder={tl.rechercher} value={recherche} onChange={e => setRecherche(e.target.value)} />

          <div className="flex flex-wrap gap-2 items-center">
            {evenements.length > 0 && (
              <select className="border rounded-lg px-3 py-1.5 text-sm outline-none max-w-full" style={{ borderColor: '#E0E0E0' }} value={filtreEvenement} onChange={e => setFiltreEvenement(e.target.value)}>
                <option value="">{tl.tousEvenements}</option>
                {evenements.map(ev => <option key={ev} value={ev}>{ev}</option>)}
              </select>
            )}

            {leadersGroupe.length > 0 && (
              <select className="border rounded-lg px-3 py-1.5 text-sm outline-none max-w-full" style={{ borderColor: '#E0E0E0' }} value={filtreLeader} onChange={e => { setFiltreLeader(e.target.value); setFiltreGroupe('') }}>
                <option value="">{tl.tousLeaders}</option>
                {leadersEnArbre.map(l => <option key={l.id} value={l.id}>{l.libelle}</option>)}
              </select>
            )}

            <FiltreGroupe className="border rounded-lg px-3 py-1.5 text-sm outline-none max-w-full" valeur={filtreGroupe} onChange={setFiltreGroupe} elements={equipeDuLeader ? pcis.filter(p => equipeDuLeader.has(p.id)).map(p => ({ groupe: p.groupe, leader_id: p.leader_id })) : elementsGroupes} nomLeader={nomLeader} moiId={estAdmin ? undefined : leaderConnecteId} traduire />

            {onglet === 'billets' && (
              <div className="flex gap-1 ml-auto flex-wrap">
                <span className="text-xs self-center mr-1" style={{ color: '#999999' }}>{tl.trier}</span>
                {(['nom', 'evenement', 'statut', 'date'] as TriBillets[]).map(t => (
                  <button key={t} onClick={() => setTriBillets(t)} className={triClass(triBillets === t)} style={triBillets === t ? { backgroundColor: '#1A2535' } : { backgroundColor: '#E0E0E0' }}>
                    {t === 'nom' ? tl.triNom : t === 'evenement' ? tl.triEvenement : t === 'statut' ? tl.triStatut : tl.triDate}
                  </button>
                ))}
              </div>
            )}

            {(onglet === 'profils' || onglet === 'inactifs') && (
              <div className="flex gap-1 ml-auto flex-wrap">
                <span className="text-xs self-center mr-1" style={{ color: '#999999' }}>{tl.trier}</span>
                {(['nom', 'numero_amway', 'ville'] as TriProfils[]).map(t => (
                  <button key={t} onClick={() => setTriProfils(t)} className={triClass(triProfils === t)} style={triProfils === t ? { backgroundColor: '#1A2535' } : { backgroundColor: '#E0E0E0' }}>
                    {t === 'nom' ? tl.triNom : t === 'numero_amway' ? tl.triAmway : tl.triVille}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ONGLET BILLETS */}
        {onglet === 'billets' && (
          <div>
            {billetsFiltres.length === 0 ? (
              <div className="p-8 text-center" style={{ color: '#666666' }}>{tl.aucunBillet}</div>
            ) : (
              billetsFiltres.map(billet => {
                const pci = pcis.find(p => p.id === billet.compte_id)
                const leader = pci ? nomLeader(pci.leader_id) : null
                const aBanquetAchete = banquetsAchetes.some(b => b.billet_id === billet.id)
                return (
                  <div key={billet.id} className="p-4 border-b flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4" style={{ borderColor: '#E0E0E0' }}>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <p className="font-semibold" style={{ color: '#1A2535' }}>{billet.nom_pci}</p>
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={statutBilletStyle(billet.statut)}>
                          {statutBilletLabel(billet.statut)}
                        </span>
                        {billet.est_sans_frais && <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={{ backgroundColor: '#E8F5E9', color: '#4CAF7D' }}>{tl.sansFrais}</span>}
                        {billet.prix_paye === 0 && !billet.est_sans_frais && <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={{ backgroundColor: '#F3E5F5', color: '#9C27B0' }}>{tl.billetOffert}</span>}
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={{ backgroundColor: billet.mode_participation === 'virtuel' ? '#E3F2FD' : '#E8F5E9', color: billet.mode_participation === 'virtuel' ? '#2E86C1' : '#4CAF7D' }}>
                          {billet.mode_participation === 'virtuel' ? `💻 ${tl.virtuel}` : `🏛️ ${tl.surPlace}${billet.ville_prevue ? ` · ${billet.ville_prevue.nom_ville}` : ''}`}
                        </span>
                        {billet.est_sans_frais && billet.evenements?.a_banquet && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={{ backgroundColor: aBanquetAchete ? '#E8F5E9' : '#FFF3E0', color: aBanquetAchete ? '#4CAF7D' : '#E57373' }}>
                            {aBanquetAchete ? `🍽️ ${tl.avecBanquet}` : `🍽️ ${tl.sansBanquet}`}
                          </span>
                        )}
                      </div>
                      <p className="text-sm" style={{ color: '#666666' }}>{billet.evenements?.nom}</p>
                      <div className="flex gap-3 mt-0.5 flex-wrap">
                        {pci && <p className="text-xs" style={{ color: '#999999' }}>#{pci.numero_amway}</p>}
                        {leader && <p className="text-xs" style={{ color: '#2E86C1' }}>{tl.leaderDe(leader)}</p>}
                        {pci?.groupe && <p className="text-xs font-medium" style={{ color: '#C9A84C' }}>{tl.groupeDe(pci.groupe)}</p>}
                        <p className="text-xs" style={{ color: '#999999' }}>{tl.achete(dateHeure(billet.created_at))}</p>
                      </div>
                    </div>
                    {pci && (
                      <button onClick={() => ouvrirProfil(pci)} className="px-3 py-1.5 rounded-lg text-xs font-medium" style={{ backgroundColor: '#E3F2FD', color: '#2E86C1' }}>
                        ℹ️ {tl.profil}
                      </button>
                    )}
                  </div>
                )
              })
            )}
          </div>
        )}

        {/* ONGLET PROFILS */}
        {(onglet === 'profils' || onglet === 'inactifs') && (
          <div>
            {/* Plusieurs PCI d'un coup : groupe (ses propres PCI) ou accès Leadership (toute son organisation) */}
            {(() => {
              const classables = pcisFiltres.filter(peutSelectionner)
              if (classables.length === 0) return null
              const tousCoches = classables.every(p => selection.has(p.id))
              return (
                <div className="sticky top-16 sm:top-20 z-10">
                  {selection.size > 0 ? (
                    <div className="p-3 flex flex-wrap items-center gap-2" style={{ backgroundColor: '#1A2535' }}>
                      <span className="text-sm font-semibold text-white mr-1">{tl.nbSelectionnes(selection.size)}</span>
                      <input list="suggestions-groupes-lot" className="flex-1 min-w-[180px] rounded-lg px-3 py-2 text-sm outline-none bg-white" placeholder={tl.placeholderGroupeLot} value={groupeLot} onChange={e => setGroupeLot(e.target.value)} />
                      <datalist id="suggestions-groupes-lot">
                        {suggestionsLot.map(g => <option key={g} value={g} />)}
                      </datalist>
                      <button onClick={() => appliquerGroupeLot(false)} disabled={lotChargement} className="px-3 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50" style={{ backgroundColor: '#C9A84C' }}>
                        {lotChargement ? '...' : tl.placerGroupe}
                      </button>
                      <button onClick={() => appliquerGroupeLot(true)} disabled={lotChargement} className="px-3 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50 bg-white/10 hover:bg-white/20">
                        {tl.retirerGroupe}
                      </button>
                      <span className="hidden sm:block w-px self-stretch bg-white/20 mx-1" />
                      <button onClick={() => appliquerLeadershipLot(true)} disabled={lotChargement} className="px-3 py-2 rounded-lg text-sm font-medium disabled:opacity-50" style={{ backgroundColor: '#FFF8E1', color: '#1A2535' }}>
                        👑 {tl.donnerLeadership}
                      </button>
                      <button onClick={() => appliquerLeadershipLot(false)} disabled={lotChargement} className="px-3 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50 bg-white/10 hover:bg-white/20">
                        {tl.retirerLeadership}
                      </button>
                      <button onClick={() => { setSelection(new Set()); setLotMessage(null) }} className="px-2 py-2 text-sm text-white/70 hover:text-white">✕ {tl.annuler}</button>
                    </div>
                  ) : (
                    <div className="px-4 py-2.5 border-b text-sm bg-white" style={{ borderColor: '#E0E0E0', color: '#666666' }}>
                      ☑️ {tl.aideSelection}
                    </div>
                  )}
                  <label className="px-4 py-2 border-b flex items-center gap-3 text-xs cursor-pointer bg-white" style={{ borderColor: '#E0E0E0', color: '#666666' }}>
                    <input type="checkbox" className="w-4 h-4 accent-yellow-600" checked={tousCoches} onChange={() => {
                      setSelection(prev => {
                        const suivant = new Set(prev)
                        classables.forEach(p => { if (tousCoches) suivant.delete(p.id); else suivant.add(p.id) })
                        return suivant
                      })
                      setLotMessage(null)
                    }} />
                    {tl.toutSelectionner(classables.length)}
                  </label>
                  {lotMessage && (
                    <div className="px-4 py-2 text-sm" style={lotMessage.type === 'succes' ? { backgroundColor: '#E8F5E9', color: '#2E7D32' } : { backgroundColor: '#FDECEA', color: '#C62828' }}>
                      {lotMessage.texte}
                    </div>
                  )}
                </div>
              )
            })()}
            {pcisFiltres.length === 0 ? (
              <div className="p-8 text-center" style={{ color: '#666666' }}>{tl.aucunPci}</div>
            ) : (
              pcisFiltres.map(pci => {
                const leader = nomLeader(pci.leader_id)
                return (
                  <div key={pci.id} className="p-4 border-b flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4" style={{ borderColor: '#E0E0E0', backgroundColor: selection.has(pci.id) ? '#FBF6E8' : undefined }}>
                    <div className="flex-1 flex gap-3 min-w-0">
                    {peutSelectionner(pci) ? (
                      <input type="checkbox" aria-label={tl.selectionner(`${pci.prenom_1} ${pci.nom_1}`)} className="w-5 h-5 mt-0.5 flex-shrink-0 accent-yellow-600 cursor-pointer" checked={selection.has(pci.id)} onChange={() => basculerSelection(pci.id)} />
                    ) : (
                      <span className="w-5 flex-shrink-0 text-center text-sm mt-0.5" title={tl.groupeGerePar(leader)}>🔒</span>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold" style={{ color: '#1A2535' }}>
                        {pci.prenom_1} {pci.nom_1}
                        {pci.prenom_2 && <span className="text-sm font-normal ml-2" style={{ color: '#666666' }}>+ {pci.prenom_2} {pci.nom_2}</span>}
                        {pci.statut === 'inactif' && <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-medium" style={{ backgroundColor: '#ECEFF1', color: '#757575' }}>⏸️ {tl.inactif}</span>}
                        {pci.role === 'pci' && aLeadership(pci) && <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap" style={{ backgroundColor: '#FFF8E1', color: '#A07D1C' }}>👑 Leadership</span>}
                      </p>
                      {pci.groupe && <p className="text-xs font-medium mt-0.5" style={{ color: '#C9A84C' }}>{tl.groupeDe(pci.groupe)}{!peutClasser(pci) && <span title={tl.groupeGerePar(leader)}> 🔒</span>}</p>}
                      <p className="text-sm" style={{ color: '#666666' }}>{pci.courriel}</p>
                      <p className="text-sm" style={{ color: '#666666' }}>{pci.ville}, {pci.province} · #{pci.numero_amway}</p>
                      {leader && <p className="text-xs mt-0.5" style={{ color: '#2E86C1' }}>{tl.leaderDe(leader)}</p>}
                      <p className="text-xs mt-1" style={{ color: '#4CAF7D' }}>
                        {tl.sansFraisJusqu(pci.periode_sf_fin ? dateCourte(pci.periode_sf_fin, langue) : 'N/A')}
                      </p>
                    </div>
                    </div>
                    <button onClick={() => ouvrirProfil(pci)} className="px-3 py-1.5 rounded-lg text-xs font-medium" style={{ backgroundColor: '#E3F2FD', color: '#2E86C1' }}>
                      ℹ️ {tl.profil}
                    </button>
                  </div>
                )
              })
            )}
          </div>
        )}
      </div>
      )}

      {/* Rapport PDF : aperçu → télécharger ou envoyer par courriel */}
      {rapportOuvert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4" style={{ backgroundColor: 'rgba(0,0,0,0.55)' }}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-5xl max-h-[96vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b" style={{ borderColor: '#E0E0E0' }}>
              <div>
                <h2 className="text-lg font-bold" style={{ color: '#1A2535' }}>📄 {tl.rapportTitre}</h2>
                <p className="text-xs" style={{ color: '#666666' }}>
                  {filtreEvenement || tl.tousEvenements}{filtreGroupe ? ` · ${tl.groupeDe(libelleGroupe(filtreGroupe))}` : ''} · {tl.nbBillets(billetsFiltres.length)}
                </p>
              </div>
              <button onClick={fermerRapport} className="text-2xl leading-none px-2" style={{ color: '#999999' }} aria-label={tl.fermer}>×</button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto">
              {rapportChargement && <p className="p-10 text-center text-sm" style={{ color: '#666666' }}>⏳ {tl.preparation}</p>}
              {rapport && (
                <>
                  {/* Aperçu : ordinateur et tablette (sur cellulaire, bouton pour l'ouvrir) */}
                  <iframe src={rapport.url} title={tl.apercuRapport} className="hidden sm:block w-full border-0" style={{ height: '58vh', backgroundColor: '#F5F3EE' }} />
                  <div className="sm:hidden p-4">
                    <a href={rapport.url} target="_blank" rel="noopener noreferrer" className="block text-center px-4 py-3 rounded-xl text-sm font-medium" style={{ backgroundColor: '#F5F3EE', color: '#1A2535' }}>👁️ {tl.voirRapport}</a>
                  </div>
                </>
              )}
            </div>

            {rapport && (
              <div className="border-t px-4 sm:px-6 py-4 space-y-3" style={{ borderColor: '#E0E0E0', backgroundColor: '#FCFBF8' }}>
                {rapportEnvoi === 'envoye' ? (
                  <p className="text-sm font-medium" style={{ color: '#2E7D32' }}>{tl.rapportEnvoye(rapportCourriel)}</p>
                ) : (
                  <>
                    <p className="text-xs" style={{ color: '#666666' }}>{tl.verifierRapport}</p>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input type="email" className="flex-1 min-w-0 border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-yellow-400" style={{ borderColor: '#E0E0E0' }}
                        placeholder={tl.courrielDestinataire} value={rapportCourriel} onChange={e => setRapportCourriel(e.target.value)} />
                      <button onClick={envoyerRapport} disabled={rapportEnvoi === 'envoi' || !rapportCourriel.trim()} className="px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50" style={{ backgroundColor: '#C9A84C' }}>
                        {rapportEnvoi === 'envoi' ? tl.envoi : `📧 ${tl.envoyerCourriel}`}
                      </button>
                    </div>
                    <input className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-yellow-400" style={{ borderColor: '#E0E0E0' }}
                      placeholder={tl.messageOptionnel} maxLength={500} value={rapportMessage} onChange={e => setRapportMessage(e.target.value)} />
                  </>
                )}
                {rapportErreur && <p className="text-sm" style={{ color: '#C62828' }}>{rapportErreur}</p>}
                <div className="flex justify-end gap-2">
                  <a href={rapport.url} download={rapport.nomFichier} className="px-4 py-2 rounded-lg text-sm font-medium" style={{ backgroundColor: '#1A2535', color: 'white' }}>⬇️ {tl.telechargerPdf}</a>
                  <button onClick={fermerRapport} className="px-4 py-2 rounded-lg text-sm font-medium" style={{ backgroundColor: '#F5F3EE', color: '#666666' }}>{tl.fermer}</button>
                </div>
              </div>
            )}
            {!rapport && rapportErreur && <p className="px-6 pb-6 text-sm" style={{ color: '#C62828' }}>{rapportErreur}</p>}
          </div>
        </div>
      )}

      {/* Modal profil PCI */}
      {profilOuvert && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-2" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md mx-4 max-h-[92vh] overflow-y-auto overscroll-contain">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-lg font-bold" style={{ color: '#1A2535' }}>{tl.profilPci}</h2>
              <button onClick={() => setProfilOuvert(null)} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
            </div>
            <div className="space-y-3">
              <div className="rounded-lg p-4 space-y-2" style={{ backgroundColor: '#F5F3EE' }}>
                <p className="font-semibold text-lg" style={{ color: '#1A2535' }}>{profilOuvert.prenom_1} {profilOuvert.nom_1}</p>
                {profilOuvert.prenom_2
                  ? <p className="text-sm" style={{ color: '#666666' }}>{tl.coPci}{tl.dp}{profilOuvert.prenom_2} {profilOuvert.nom_2}</p>
                  : coPciModifiable && <p className="text-sm" style={{ color: '#999999' }}>{tl.coPciAucun}</p>}
              </div>
              {/* Co-PCI : seulement quand l'admin a ouvert l'interrupteur */}
              {coPciModifiable && (
                <div className="rounded-lg p-4 space-y-2" style={{ backgroundColor: '#F3F8FD', border: '1px solid #D6E6F2' }}>
                  <p className="text-sm font-semibold" style={{ color: '#1565C0' }}>👥 {tl.coPciTitre}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <input className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-yellow-400 bg-white" style={{ borderColor: '#E0E0E0' }}
                      placeholder={tl.coPciPrenom} maxLength={80} value={coPrenom} onChange={e => { setCoPrenom(e.target.value); setCoMessage(null) }} />
                    <input className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-yellow-400 bg-white" style={{ borderColor: '#E0E0E0' }}
                      placeholder={tl.coPciNom} maxLength={80} value={coNom} onChange={e => { setCoNom(e.target.value); setCoMessage(null) }} />
                  </div>
                  {(() => {
                    const change = coPrenom.trim() !== (profilOuvert.prenom_2 ?? '') || coNom.trim() !== (profilOuvert.nom_2 ?? '')
                    return change && (
                      <button onClick={sauvegarderCoPci} disabled={coChargement} className="px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50" style={{ backgroundColor: '#2E86C1' }}>
                        {coChargement ? tl.enregistrement : tl.coPciSauver}
                      </button>
                    )
                  })()}
                  {coMessage && <p className="text-sm" style={{ color: coMessage.type === 'succes' ? '#4CAF7D' : '#E57373' }}>{coMessage.texte}</p>}
                  <p className="text-xs" style={{ color: '#666666' }}>{profilOuvert.prenom_2 ? tl.coPciViderAide : tl.coPciAide}</p>
                </div>
              )}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span style={{ color: '#666666' }}>{tl.courriel}</span>
                  <span style={{ color: '#1A2535' }}>{profilOuvert.courriel}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: '#666666' }}>{tl.telephone}</span>
                  <span style={{ color: '#1A2535' }}>{profilOuvert.telephone}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: '#666666' }}>{tl.ville}</span>
                  <span style={{ color: '#1A2535' }}>{profilOuvert.ville}, {profilOuvert.province}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: '#666666' }}>{tl.numeroAmway}</span>
                  <span style={{ color: '#1A2535' }}>#{profilOuvert.numero_amway}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: '#666666' }}>{tl.leader}</span>
                  <span style={{ color: '#2E86C1' }}>{!estAdmin && profilOuvert.leader_id === leaderConnecteId ? tl.vous : nomLeader(profilOuvert.leader_id) ?? tl.aucun}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: '#666666' }}>{tl.sansFraisJusquAu}</span>
                  <span style={{ color: '#4CAF7D' }}>{profilOuvert.periode_sf_fin ? dateCourte(profilOuvert.periode_sf_fin, langue) : 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: '#666666' }}>{tl.billets}</span>
                  <span style={{ color: '#1A2535' }}>{tl.nbBilletsProfil(billets.filter(b => b.compte_id === profilOuvert.id).length)}</span>
                </div>
              </div>

              <div className="border-t pt-3" style={{ borderColor: '#E0E0E0' }}>
                <label className="block text-sm font-medium mb-1" style={{ color: '#C9A84C' }}>{tl.groupe}</label>
                {peutClasser(profilOuvert) ? (
                  <>
                    <div className="flex gap-2 flex-wrap">
                      <input list="suggestions-groupes-profil" className="flex-1 min-w-0 border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-yellow-400" style={{ borderColor: '#E0E0E0' }} placeholder={tl.placeholderGroupe} value={groupeEdit} onChange={e => setGroupeEdit(e.target.value)} />
                      <datalist id="suggestions-groupes-profil">
                        {suggestionsPour(profilOuvert.leader_id).map(g => <option key={g} value={g} />)}
                      </datalist>
                      <button onClick={sauvegarderGroupe} disabled={sauvegroupeChargement} className="px-3 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50" style={{ backgroundColor: groupeSauvegarde ? '#4CAF7D' : '#C9A84C' }}>
                        {sauvegroupeChargement ? '...' : groupeSauvegarde ? '✓' : tl.sauver}
                      </button>
                    </div>
                    <p className="text-xs mt-1" style={{ color: '#999999' }}>{tl.aideSousGroupe}</p>
                    {groupeErreur && <p className="text-xs mt-1" style={{ color: '#C62828' }}>{groupeErreur}</p>}
                  </>
                ) : (
                  <p className="text-sm" style={{ color: '#1A2535' }}>
                    {profilOuvert.groupe ?? <span style={{ color: '#999999' }}>{tl.aucunGroupe}</span>}
                    <span className="block text-xs mt-1" style={{ color: '#999999' }}>{tl.groupeGereParLeader(nomLeader(profilOuvert.leader_id))}</span>
                  </p>
                )}
              </div>

              {/* Accès aux conférences Leadership — tout leader au-dessus du PCI peut le changer */}
              {peutLeadership(profilOuvert) && (
                <div className="border-t pt-3" style={{ borderColor: '#E0E0E0' }}>
                  <label className="flex items-start gap-3 p-3 rounded-lg border cursor-pointer" style={{ borderColor: aLeadership(profilOuvert) ? '#C9A84C' : '#E0E0E0', backgroundColor: aLeadership(profilOuvert) ? '#FFF8E1' : undefined }}>
                    <input type="checkbox" className="w-5 h-5 mt-0.5 accent-yellow-600 cursor-pointer" checked={aLeadership(profilOuvert)} disabled={leadershipChargement} onChange={e => basculerLeadershipProfil(e.target.checked)} />
                    <span>
                      <span className="block text-sm font-semibold" style={{ color: '#1A2535' }}>👑 {tl.accesLeadership}</span>
                      <span className="block text-xs mt-0.5" style={{ color: '#666666' }}>{tl.accesLeadershipAide}</span>
                    </span>
                  </label>
                  {leadershipChargement && <p className="text-xs mt-1" style={{ color: '#999999' }}>{tl.enregistrement}</p>}
                  {leadershipErreur && <p className="text-xs mt-1" style={{ color: '#C62828' }}>{leadershipErreur}</p>}
                </div>
              )}

              {/* Statut Actif / Inactif — pas pour soi-même ni pour une demande en attente */}
              {profilOuvert.id !== leaderConnecteId && (profilOuvert.statut === 'actif' || profilOuvert.statut === 'inactif') && (
                <div className="border-t pt-3" style={{ borderColor: '#E0E0E0' }}>
                  <label className="block text-sm font-medium mb-1" style={{ color: '#C9A84C' }}>{tl.statut}</label>
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-1.5 text-sm cursor-pointer" style={{ color: '#4CAF7D' }}>
                      <input type="radio" name="statut-profil" checked={statutEdit === 'actif'} onChange={() => setStatutEdit('actif')} /> {tl.actif}
                    </label>
                    <label className="flex items-center gap-1.5 text-sm cursor-pointer" style={{ color: '#757575' }}>
                      <input type="radio" name="statut-profil" checked={statutEdit === 'inactif'} onChange={() => setStatutEdit('inactif')} /> {tl.inactif}
                    </label>
                    <button onClick={sauvegarderStatut} disabled={statutChargement || statutEdit === profilOuvert.statut} className="ml-auto px-3 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50" style={{ backgroundColor: statutSauvegarde ? '#4CAF7D' : '#C9A84C' }}>
                      {statutChargement ? '...' : statutSauvegarde ? '✓' : tl.sauver}
                    </button>
                  </div>
                  <p className="text-xs mt-1" style={{ color: '#999999' }}>{tl.inactifAide}</p>
                </div>
              )}
            </div>

            <button onClick={() => setProfilOuvert(null)} className="w-full mt-6 py-2 rounded-lg text-sm font-medium text-white" style={{ backgroundColor: '#C9A84C' }}>
              {tl.fermer}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
