'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import FiltreGroupe from '@/components/FiltreGroupe'
import { correspondGroupe } from '@/lib/groupes'

interface Billet {
  id: string
  nom_pci: string
  statut: string
  prix_paye: number
  est_sans_frais: boolean
  created_at: string
  stripe_payment_intent_id: string | null
  mode_participation: string | null
  ville_prevue_id?: string | null
  scanne_ville_id?: string | null
  ville_prevue?: { nom_ville: string } | null
  evenements: { nom: string; date_debut: string; a_banquet: boolean; villes?: { id: string; nom_ville: string; ordre: number }[] } | null
  comptes: { prenom_1: string; nom_1: string; courriel: string; numero_amway: string; leader_id: string | null; groupe?: string | null } | null
}

interface Evenement {
  id: string
  nom: string
  a_billets?: boolean | null
}

interface PCI {
  id: string
  prenom_1: string
  nom_1: string
  courriel: string
  role?: string
  numero_amway?: string | null
  ville?: string | null
  prenom_2?: string | null
  nom_2?: string | null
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
  billets: Billet[]
  evenements: Evenement[]
  pcis: PCI[]
  leaders: Leader[]
  banquetsAchetes: BanquetAchete[]
}

type TriType = 'nom' | 'evenement' | 'statut' | 'numero_amway' | 'date'

export default function GestionBillets({ billets, evenements, pcis, leaders, banquetsAchetes = [] }: Props) {
  const [chargement, setChargement] = useState<string | null>(null)
  const [filtreStatut, setFiltreStatut] = useState<'tous' | 'vendu' | 'utilise' | 'rembourse'>('tous')
  const [filtreEvenement, setFiltreEvenement] = useState('')
  const [filtreLeader, setFiltreLeader] = useState('')
  const [filtreMode, setFiltreMode] = useState('')
  const [filtreGroupe, setFiltreGroupe] = useState('')
  const [recherche, setRecherche] = useState('')
  const [tri, setTri] = useState<TriType>('nom')
  const [modalOuvert, setModalOuvert] = useState(false)
  const [recherchePCI, setRecherchePCI] = useState('')
  const [selectedPCI, setSelectedPCI] = useState<PCI | null>(null)
  const [selectedEvenement, setSelectedEvenement] = useState('')
  const [envoiBillet, setEnvoiBillet] = useState(false)
  const [erreurBillet, setErreurBillet] = useState('')
  // À qui offrir : le titulaire du compte, le co-PCI, ou les deux (billets indépendants)
  const [pourTitulaire, setPourTitulaire] = useState(true)
  const [pourCoPci, setPourCoPci] = useState(false)
  const [modalRapport, setModalRapport] = useState(false)
  const [rapportEvenement, setRapportEvenement] = useState('')
  const [rapportDestinataire, setRapportDestinataire] = useState('')
  const [envoiRapport, setEnvoiRapport] = useState(false)
  const [erreurRapport, setErreurRapport] = useState('')
  const [rapportEnvoye, setRapportEnvoye] = useState(false)
  const router = useRouter()

  const totauxParEvenement = useMemo(() => {
    const totaux: Record<string, { total: number; surPlace: number; virtuel: number }> = {}
    billets.filter(b => b.statut !== 'rembourse').forEach(b => {
      const nom = b.evenements?.nom ?? 'Inconnu'
      if (!totaux[nom]) totaux[nom] = { total: 0, surPlace: 0, virtuel: 0 }
      totaux[nom].total++
      if (b.mode_participation === 'virtuel') totaux[nom].virtuel++
      else totaux[nom].surPlace++
    })
    return totaux
  }, [billets])

  // Événements à plusieurs villes : prévisions SUR PLACE (choix à l'achat) et scans réels par ville
  const villesParEvenement = useMemo(() => {
    const resultat: Record<string, { lignes: { nom: string; prevus: number; scannes: number }[]; nonPrecisee: number }> = {}
    const actifs = billets.filter(b => b.statut !== 'rembourse')
    actifs.forEach(b => {
      const nom = b.evenements?.nom ?? 'Inconnu'
      const villes = b.evenements?.villes ?? []
      if (villes.length < 2 || resultat[nom]) return
      const duMeme = actifs.filter(x => x.evenements?.nom === nom)
      const sp = duMeme.filter(x => x.mode_participation !== 'virtuel')
      resultat[nom] = {
        lignes: [...villes].sort((x, y) => x.ordre - y.ordre).map(v => ({
          nom: v.nom_ville,
          prevus: sp.filter(x => x.ville_prevue_id === v.id).length,
          scannes: duMeme.filter(x => x.scanne_ville_id === v.id).length,
        })),
        nonPrecisee: sp.filter(x => !x.ville_prevue_id || !villes.some(v => v.id === x.ville_prevue_id)).length,
      }
    })
    return resultat
  }, [billets])

  const nomsEvenements = useMemo(() => {
    const noms = new Set<string>()
    billets.forEach(b => { if (b.evenements?.nom) noms.add(b.evenements.nom) })
    return Array.from(noms).sort()
  }, [billets])

  const billetsFiltres = useMemo(() => {
    let result = billets.filter(b => {
      const matchStatut = filtreStatut === 'tous' ? true : b.statut === filtreStatut
      const matchEvenement = filtreEvenement === '' ? true : b.evenements?.nom === filtreEvenement
      const matchLeader = filtreLeader === '' ? true : b.comptes?.leader_id === filtreLeader
      const matchMode = filtreMode === '' ? true : (b.mode_participation ?? 'sur_place') === filtreMode
      const matchGroupe = correspondGroupe(b.comptes?.groupe, filtreGroupe, b.comptes?.leader_id)
      const matchRecherche = recherche.length < 2 ? true :
        b.nom_pci.toLowerCase().includes(recherche.toLowerCase()) ||
        b.comptes?.courriel.toLowerCase().includes(recherche.toLowerCase()) ||
        b.comptes?.numero_amway.toLowerCase().includes(recherche.toLowerCase())
      return matchStatut && matchEvenement && matchLeader && matchMode && matchGroupe && matchRecherche
    })

    // À égalité (même statut, même nom...) : toujours du plus récent achat au plus ancien
    const plusRecent = (a: { created_at: string }, b: { created_at: string }) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    result = [...result].sort((a, b) => {
      if (tri === 'nom') return (a.nom_pci.localeCompare(b.nom_pci)) || plusRecent(a, b)
      if (tri === 'evenement') return ((a.evenements?.nom ?? '').localeCompare(b.evenements?.nom ?? '')) || plusRecent(a, b)
      if (tri === 'statut') return (a.statut.localeCompare(b.statut)) || plusRecent(a, b)
      if (tri === 'numero_amway') return ((a.comptes?.numero_amway ?? '').localeCompare(b.comptes?.numero_amway ?? '')) || plusRecent(a, b)
      if (tri === 'date') return plusRecent(a, b)
      return 0
    })

    return result
  }, [billets, filtreStatut, filtreEvenement, filtreLeader, filtreMode, filtreGroupe, recherche, tri])

  async function envoyerRapport() {
    setErreurRapport('')
    if (!rapportEvenement) { setErreurRapport('Veuillez sélectionner un événement.'); return }
    if (!rapportDestinataire) { setErreurRapport('Veuillez entrer un courriel destinataire.'); return }
    setEnvoiRapport(true)

    const res = await fetch('/api/admin/rapport-excel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ evenement_id: rapportEvenement, destinataire: rapportDestinataire }),
    })

    const data = await res.json()
    if (!res.ok) {
      setErreurRapport(data.error)
      setEnvoiRapport(false)
      return
    }

    setEnvoiRapport(false)
    setRapportEnvoye(true)
    setTimeout(() => {
      setModalRapport(false)
      setRapportEnvoye(false)
      setRapportEvenement('')
      setRapportDestinataire('')
    }, 2000)
  }

  const resultatsRecherche = recherchePCI.length >= 2
    ? pcis.filter(p => {
        const q = recherchePCI.toLowerCase().trim().replace(/^#/, '')
        // Nom, courriel ou numéro Amway (unique : le plus sûr quand deux PCI ont le même nom)
        return `${p.prenom_1} ${p.nom_1} ${p.prenom_2 ?? ''} ${p.nom_2 ?? ''} ${p.courriel} ${p.numero_amway ?? ''}`.toLowerCase().includes(q)
      }).slice(0, 8)
    : []

  async function rembourser(billetId: string) {
    if (!confirm('Rembourser CE billet seulement (son prix, ses taxes et ses frais)? Les autres billets payés dans le même achat ne sont pas touchés. Cette action est irréversible.')) return
    setChargement(billetId)
    const res = await fetch('/api/remboursement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ billet_id: billetId }),
    })
    const data = await res.json()
    if (!res.ok) { alert(`Erreur : ${data.error}`) } else {
      alert(`✓ Billet remboursé : ${Number(data.montant).toFixed(2).replace('.', ',')} $`)
      router.refresh()
    }
    setChargement(null)
  }

  // Choisir une personne dans la recherche : le titulaire est coché par défaut
  function choisirPersonne(pci: PCI | null) {
    setSelectedPCI(pci)
    setRecherchePCI('')
    setPourTitulaire(true)
    setPourCoPci(false)
    setErreurBillet('')
  }

  async function offirBillet() {
    setErreurBillet('')
    if (!selectedPCI || !selectedEvenement) { setErreurBillet('Veuillez sélectionner un PCI et un événement.'); return }
    const aCoPci = !!(selectedPCI.prenom_2 && selectedPCI.prenom_2.trim())
    const personnes: { prenom: string; nom: string }[] = []
    if (pourTitulaire) personnes.push({ prenom: selectedPCI.prenom_1, nom: selectedPCI.nom_1 })
    if (aCoPci && pourCoPci) personnes.push({ prenom: selectedPCI.prenom_2 ?? '', nom: selectedPCI.nom_2 ?? '' })
    if (personnes.length === 0) { setErreurBillet('Cochez au moins une personne.'); return }
    setEnvoiBillet(true)

    const evenement = evenements.find(e => e.id === selectedEvenement)!
    const refus: string[] = []
    let offerts = 0
    // Un billet indépendant par personne (son propre code QR), chacun vérifié contre les doublons
    for (const p of personnes) {
      const nomComplet = `${p.prenom} ${p.nom}`.trim()
      const res = await fetch('/api/billets/offrir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ evenement_id: selectedEvenement, compte_id: selectedPCI.id, nom_pci: nomComplet }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        refus.push(data.error ?? `Erreur pour ${nomComplet}`)
        continue
      }
      offerts++
      // Courriel « Billet offert » au courriel du compte, au nom de la personne
      await fetch('/api/emails/confirmation-billet-offert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prenom: p.prenom, nom: p.nom, email: selectedPCI.courriel, evenement: evenement.nom, evenementId: evenement.id, ville: '' }),
      })
    }

    setEnvoiBillet(false)
    if (offerts > 0) router.refresh()
    if (refus.length > 0) {
      // On garde la fenêtre ouverte pour que l'admin lise le message
      setErreurBillet((offerts > 0 ? `✓ ${offerts} billet offert. ` : '') + refus.join(' '))
      return
    }
    setModalOuvert(false)
    choisirPersonne(null)
    setSelectedEvenement('')
  }

  function ouvrirModal() {
    setModalOuvert(true)
    choisirPersonne(null)
    setSelectedEvenement('')
    setErreurBillet('')
  }

  const statutStyle = (statut: string) => {
    if (statut === 'vendu') return { backgroundColor: '#E3F2FD', color: '#2E86C1' }
    if (statut === 'utilise') return { backgroundColor: '#E8F5E9', color: '#4CAF7D' }
    if (statut === 'rembourse') return { backgroundColor: '#FFF3E0', color: '#E57373' }
    return {}
  }

  const statutLabel = (statut: string) => {
    if (statut === 'vendu') return 'Vendu'
    if (statut === 'utilise') return 'Utilisé'
    if (statut === 'rembourse') return 'Remboursé'
    return statut
  }

  const filtreClass = (actif: boolean) =>
    `px-4 py-2 text-sm font-medium rounded-lg transition-colors ${actif ? 'text-white' : 'text-gray-500'}`

  const triClass = (actif: boolean) =>
    `px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${actif ? 'text-white' : 'text-gray-500'}`

  return (
    <div>
      {/* Totaux par événement avec stats Sur place / Virtuel */}
      {nomsEvenements.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-4 mb-4">
          <p className="text-xs font-bold uppercase tracking-wide mb-3" style={{ color: '#C9A84C' }}>Billets par événement</p>
          <div className="space-y-3">
            {nomsEvenements.map(ev => {
              const stats = totauxParEvenement[ev] ?? { total: 0, surPlace: 0, virtuel: 0 }
              return (
                <div key={ev}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm font-medium" style={{ color: '#1A2535' }}>{ev}</span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ backgroundColor: '#E3F2FD', color: '#2E86C1' }}>
                      {stats.total} billet{stats.total > 1 ? 's' : ''}
                    </span>
                  </div>
                  <div className="flex gap-3 ml-1">
                    <span className="text-xs flex items-center gap-1" style={{ color: '#4CAF7D' }}>
                      🏛️ Sur place : <strong>{stats.surPlace}</strong>
                    </span>
                    <span className="text-xs flex items-center gap-1" style={{ color: '#2E86C1' }}>
                      💻 Virtuel : <strong>{stats.virtuel}</strong>
                    </span>
                  </div>
                  {villesParEvenement[ev] && (
                    <div className="mt-2 ml-1 rounded-lg overflow-hidden max-w-md" style={{ border: '1px solid #E8E4DC' }}>
                      <div className="grid grid-cols-3 px-3 py-1.5 text-xs font-medium" style={{ backgroundColor: '#F8F7F4', color: '#666666' }}>
                        <span>🏙️ Sur place par ville</span>
                        <span className="text-right">Prévus</span>
                        <span className="text-right">Scannés</span>
                      </div>
                      {villesParEvenement[ev].lignes.map(v => (
                        <div key={v.nom} className="grid grid-cols-3 px-3 py-1.5 text-xs border-t" style={{ borderColor: '#F0EDE6', color: '#1A2535' }}>
                          <span>{v.nom}</span>
                          <span className="text-right font-bold">{v.prevus}</span>
                          <span className="text-right">{v.scannes}</span>
                        </div>
                      ))}
                      {villesParEvenement[ev].nonPrecisee > 0 && (
                        <div className="grid grid-cols-3 px-3 py-1.5 text-xs border-t" style={{ borderColor: '#F0EDE6', color: '#999999' }}>
                          <span>Non précisée</span>
                          <span className="text-right">{villesParEvenement[ev].nonPrecisee}</span>
                          <span />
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

      {/* Barre d'actions */}
      <div className="flex justify-between items-center mb-3 flex-wrap gap-3">
        <div className="flex gap-2 flex-wrap">
          {(['tous', 'vendu', 'utilise', 'rembourse'] as const).map(f => (
            <button key={f} onClick={() => setFiltreStatut(f)} className={filtreClass(filtreStatut === f)} style={filtreStatut === f ? { backgroundColor: '#C9A84C' } : { backgroundColor: '#E0E0E0' }}>
              {f === 'tous' ? 'Tous' : statutLabel(f)}
              <span className="ml-2 text-xs">({f === 'tous' ? billets.length : billets.filter(b => b.statut === f).length})</span>
            </button>
          ))}
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => { setModalRapport(true); setErreurRapport(''); setRapportEnvoye(false) }} className="px-4 py-2 rounded-lg text-sm font-medium text-white" style={{ backgroundColor: '#1A2535' }}>
            📧 Rapport Excel
          </button>
          <button onClick={ouvrirModal} className="px-4 py-2 rounded-lg text-sm font-medium text-white" style={{ backgroundColor: '#4CAF7D' }}>
            + Offrir un billet
          </button>
        </div>
      </div>

      {/* Filtres secondaires */}
      <div className="bg-white rounded-t-2xl shadow px-4 pt-4 pb-3 border-b" style={{ borderColor: '#E0E0E0' }}>
        <div className="flex flex-wrap gap-3 items-center mb-3">
          <input className="flex-1 min-w-48 border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-yellow-400" style={{ borderColor: '#E0E0E0' }} placeholder="Rechercher par nom, courriel ou # Amway..." value={recherche} onChange={e => setRecherche(e.target.value)} />
          {nomsEvenements.length > 0 && (
            <select className="border rounded-lg px-3 py-2 text-sm outline-none max-w-full" style={{ borderColor: '#E0E0E0' }} value={filtreEvenement} onChange={e => setFiltreEvenement(e.target.value)}>
              <option value="">Tous les événements</option>
              {nomsEvenements.map(ev => <option key={ev} value={ev}>{ev}</option>)}
            </select>
          )}
          {leaders.length > 0 && (
            <select className="border rounded-lg px-3 py-2 text-sm outline-none max-w-full" style={{ borderColor: '#E0E0E0' }} value={filtreLeader} onChange={e => { setFiltreLeader(e.target.value); setFiltreGroupe('') }}>
              <option value="">Tous les leaders</option>
              {leaders.map(l => <option key={l.id} value={l.id}>{l.prenom_1} {l.nom_1}</option>)}
            </select>
          )}
          <FiltreGroupe valeur={filtreGroupe} onChange={setFiltreGroupe} elements={billets.map(b => ({ groupe: b.comptes?.groupe, leader_id: b.comptes?.leader_id }))} filtreLeader={filtreLeader} nomLeader={id => { const l = leaders.find(x => x.id === id); return l ? `${l.prenom_1} ${l.nom_1}` : null }} />
          <select className="border rounded-lg px-3 py-2 text-sm outline-none max-w-full" style={{ borderColor: '#E0E0E0' }} value={filtreMode} onChange={e => setFiltreMode(e.target.value)}>
            <option value="">Sur place + Virtuel</option>
            <option value="sur_place">🏛️ Sur place seulement</option>
            <option value="virtuel">💻 Virtuel seulement</option>
          </select>
        </div>
        <div className="flex gap-1 items-center flex-wrap">
          <span className="text-xs mr-1" style={{ color: '#999999' }}>Trier :</span>
          {(['nom', 'evenement', 'statut', 'numero_amway', 'date'] as TriType[]).map(t => (
            <button key={t} onClick={() => setTri(t)} className={triClass(tri === t)} style={tri === t ? { backgroundColor: '#1A2535' } : { backgroundColor: '#E0E0E0' }}>
              {t === 'nom' ? 'Nom' : t === 'evenement' ? 'Événement' : t === 'statut' ? 'Statut' : t === 'numero_amway' ? '# Amway' : 'Date achat'}
            </button>
          ))}
          <span className="ml-auto text-xs" style={{ color: '#999999' }}>{billetsFiltres.length} résultat{billetsFiltres.length !== 1 ? 's' : ''}</span>
        </div>
      </div>

      {/* Liste billets */}
      <div className="bg-white rounded-b-2xl shadow">
        {billetsFiltres.length === 0 ? (
          <div className="p-8 text-center" style={{ color: '#666666' }}>Aucun billet trouvé</div>
        ) : (
          billetsFiltres.map(billet => {
            const leaderNom = billet.comptes?.leader_id
              ? leaders.find(l => l.id === billet.comptes?.leader_id)
              : null
            const aBanquetAchete = banquetsAchetes.some(b => b.billet_id === billet.id)
            const estVirtuel = billet.mode_participation === 'virtuel'
            return (
              <div key={billet.id} className="p-4 border-b flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4" style={{ borderColor: '#E0E0E0' }}>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <p className="font-semibold" style={{ color: '#1A2535' }}>{billet.nom_pci}</p>
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={statutStyle(billet.statut)}>{statutLabel(billet.statut)}</span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={{ backgroundColor: estVirtuel ? '#E3F2FD' : '#E8F5E9', color: estVirtuel ? '#2E86C1' : '#4CAF7D' }}>
                      {estVirtuel ? '💻 Virtuel' : `🏛️ Sur place${billet.ville_prevue ? ` · ${billet.ville_prevue.nom_ville}` : ''}`}
                    </span>
                    {billet.est_sans_frais && <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={{ backgroundColor: '#E8F5E9', color: '#4CAF7D' }}>Sans frais</span>}
                    {billet.prix_paye === 0 && !billet.est_sans_frais && <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={{ backgroundColor: '#F3E5F5', color: '#9C27B0' }}>Billet offert</span>}
                    {billet.est_sans_frais && billet.evenements?.a_banquet && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={{ backgroundColor: aBanquetAchete ? '#E8F5E9' : '#FFF3E0', color: aBanquetAchete ? '#4CAF7D' : '#E57373' }}>
                        {aBanquetAchete ? '🍽️ Avec banquet' : '🍽️ Sans banquet'}
                      </span>
                    )}
                  </div>
                  <p className="text-sm" style={{ color: '#666666' }}>{billet.evenements?.nom}</p>
                  <div className="flex gap-3 mt-0.5 flex-wrap">
                    <p className="text-xs" style={{ color: '#999999' }}>{billet.comptes?.courriel}</p>
                    {billet.comptes?.numero_amway && <p className="text-xs" style={{ color: '#999999' }}>#{billet.comptes.numero_amway}</p>}
                    {leaderNom && <p className="text-xs" style={{ color: '#2E86C1' }}>Leader : {leaderNom.prenom_1} {leaderNom.nom_1}</p>}
                  </div>
                  <div className="flex gap-3 mt-0.5 flex-wrap">
                    <p className="text-xs" style={{ color: '#999999' }}>
                      {billet.prix_paye === 0 && !billet.est_sans_frais ? 'Billet offert' : billet.est_sans_frais ? 'Sans frais' : `${billet.prix_paye?.toFixed(2)} $`}
                    </p>
                    <p className="text-xs" style={{ color: '#999999' }}>
                      Acheté le {new Date(billet.created_at).toLocaleString('fr-CA', { dateStyle: 'short', timeStyle: 'short' })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {billet.statut === 'vendu' && billet.stripe_payment_intent_id && (
                    <button onClick={() => rembourser(billet.id)} disabled={chargement === billet.id} className="px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50" style={{ backgroundColor: '#E57373' }}>
                      {chargement === billet.id ? '...' : 'Rembourser'}
                    </button>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Modal offrir un billet */}
      {modalOuvert && (
        <div className="fixed inset-0 flex items-center justify-center z-50" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md mx-4 max-h-[92vh] overflow-y-auto overscroll-contain">
            <h2 className="text-lg font-bold mb-4" style={{ color: '#1A2535' }}>Offrir un billet</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#1A2535' }}>PCI</label>
                {selectedPCI ? (
                  <div className="flex items-center justify-between rounded-lg px-4 py-2.5 border" style={{ borderColor: '#C9A84C', backgroundColor: '#FFFDF5' }}>
                    <div>
                      <p className="text-sm font-medium" style={{ color: '#1A2535' }}>
                        {selectedPCI.prenom_1} {selectedPCI.nom_1}
                        {selectedPCI.role === 'leader' && <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-medium" style={{ backgroundColor: '#FFF8E1', color: '#A07D1C' }}>👑 Leader</span>}
                      </p>
                      <p className="text-xs" style={{ color: '#666666' }}>
                        {selectedPCI.numero_amway && <strong style={{ color: '#1A2535' }}>#{selectedPCI.numero_amway}</strong>}
                        {selectedPCI.numero_amway && ' · '}{selectedPCI.ville && `${selectedPCI.ville} · `}{selectedPCI.courriel}
                      </p>
                    </div>
                    <button onClick={() => choisirPersonne(null)} className="text-xs px-2 py-1 rounded" style={{ color: '#E57373' }}>✕ Changer</button>
                  </div>
                ) : (
                  <div className="relative">
                    <input className="w-full border rounded-lg px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-yellow-400" style={{ borderColor: '#E0E0E0' }} placeholder="Rechercher un PCI ou un leader (nom, courriel ou # Amway)..." value={recherchePCI} onChange={e => setRecherchePCI(e.target.value)} autoFocus />
                    {resultatsRecherche.length > 0 && (
                      <div className="absolute z-10 w-full bg-white border rounded-lg shadow-lg mt-1" style={{ borderColor: '#E0E0E0' }}>
                        {resultatsRecherche.map(pci => (
                          <button key={pci.id} onClick={() => choisirPersonne(pci)} className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b last:border-b-0 transition-colors" style={{ borderColor: '#F0F0F0' }}>
                            <p className="text-sm font-medium" style={{ color: '#1A2535' }}>
                              {pci.prenom_1} {pci.nom_1}
                              {pci.prenom_2 && <span className="text-xs font-normal ml-1" style={{ color: '#666666' }}>+ {pci.prenom_2} {pci.nom_2}</span>}
                              {pci.role === 'leader' && <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-medium" style={{ backgroundColor: '#FFF8E1', color: '#A07D1C' }}>👑 Leader</span>}
                            </p>
                            <p className="text-xs" style={{ color: '#666666' }}>
                              {pci.numero_amway && <strong style={{ color: '#1A2535' }}>#{pci.numero_amway}</strong>}
                              {pci.numero_amway && ' · '}{pci.ville && `${pci.ville} · `}{pci.courriel}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                    {recherchePCI.length >= 2 && resultatsRecherche.length === 0 && (
                      <div className="absolute z-10 w-full bg-white border rounded-lg shadow-lg mt-1 px-4 py-3" style={{ borderColor: '#E0E0E0' }}>
                        <p className="text-sm" style={{ color: '#666666' }}>Aucun PCI trouvé</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
              {/* Billet pour qui : le titulaire, le co-PCI, ou les deux (billets indépendants) */}
              {selectedPCI && (
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: '#1A2535' }}>Billet pour</label>
                  <div className="space-y-1.5">
                    <label className="flex items-center gap-2 text-sm cursor-pointer" style={{ color: '#1A2535' }}>
                      <input type="checkbox" checked={pourTitulaire} onChange={e => setPourTitulaire(e.target.checked)} className="w-4 h-4 accent-yellow-600" />
                      {selectedPCI.prenom_1} {selectedPCI.nom_1}
                    </label>
                    {selectedPCI.prenom_2 && selectedPCI.prenom_2.trim() ? (
                      <label className="flex items-center gap-2 text-sm cursor-pointer" style={{ color: '#1A2535' }}>
                        <input type="checkbox" checked={pourCoPci} onChange={e => setPourCoPci(e.target.checked)} className="w-4 h-4 accent-yellow-600" />
                        {selectedPCI.prenom_2} {selectedPCI.nom_2} <span className="text-xs" style={{ color: '#999999' }}>(co-PCI)</span>
                      </label>
                    ) : (
                      <p className="text-xs" style={{ color: '#999999' }}>Aucun co-PCI au dossier.</p>
                    )}
                  </div>
                  <p className="text-xs mt-1" style={{ color: '#999999' }}>Chaque personne cochée reçoit son propre billet (code QR séparé).</p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#1A2535' }}>Événement</label>
                <select className="w-full border rounded-lg px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-yellow-400" style={{ borderColor: '#E0E0E0' }} value={selectedEvenement} onChange={e => setSelectedEvenement(e.target.value)}>
                  <option value="">Sélectionner un événement...</option>
                  {/* Seulement les événements avec billets (pas les conférences sans billet) */}
                  {evenements.filter(ev => ev.a_billets !== false).map(ev => <option key={ev.id} value={ev.id}>{ev.nom}</option>)}
                </select>
              </div>
              {erreurBillet && <p className="text-sm" style={{ color: '#E57373' }}>{erreurBillet}</p>}
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setModalOuvert(false)} className="px-4 py-2 rounded-lg text-sm font-medium" style={{ color: '#666666', backgroundColor: '#F5F3EE' }}>Annuler</button>
              <button onClick={offirBillet} disabled={envoiBillet} className="px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50" style={{ backgroundColor: '#4CAF7D' }}>
                {envoiBillet ? 'Envoi...' : (pourTitulaire && pourCoPci && selectedPCI?.prenom_2 ? 'Offrir les 2 billets' : 'Offrir le billet')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal rapport Excel */}
      {modalRapport && (
        <div className="fixed inset-0 flex items-center justify-center z-50" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md mx-4 max-h-[92vh] overflow-y-auto overscroll-contain">
            <h2 className="text-lg font-bold mb-4" style={{ color: '#1A2535' }}>Rapport Excel par email</h2>
            {rapportEnvoye ? (
              <div className="text-center py-6">
                <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: '#4CAF7D' }}>
                  <span className="text-white text-3xl">✓</span>
                </div>
                <p className="font-medium" style={{ color: '#1A2535' }}>Rapport envoyé avec succès!</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: '#1A2535' }}>Événement</label>
                  <select className="w-full border rounded-lg px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-yellow-400" style={{ borderColor: '#E0E0E0' }} value={rapportEvenement} onChange={e => setRapportEvenement(e.target.value)}>
                    <option value="">Sélectionner un événement...</option>
                    {evenements.map(ev => <option key={ev.id} value={ev.id}>{ev.nom}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: '#1A2535' }}>Courriel destinataire</label>
                  <input type="email" className="w-full border rounded-lg px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-yellow-400" style={{ borderColor: '#E0E0E0' }} placeholder="exemple@courriel.com" value={rapportDestinataire} onChange={e => setRapportDestinataire(e.target.value)} />
                </div>
                {erreurRapport && <p className="text-sm" style={{ color: '#E57373' }}>{erreurRapport}</p>}
                <div className="flex justify-end gap-3 mt-2">
                  <button onClick={() => setModalRapport(false)} className="px-4 py-2 rounded-lg text-sm font-medium" style={{ color: '#666666', backgroundColor: '#F5F3EE' }}>Annuler</button>
                  <button onClick={envoyerRapport} disabled={envoiRapport} className="px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50" style={{ backgroundColor: '#1A2535' }}>
                    {envoiRapport ? 'Envoi...' : 'Envoyer le rapport'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
