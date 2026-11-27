'use client'

import { useState, useEffect } from 'react'
import type { Compte } from '@/lib/types'
import { estAdminOuDeveloppeur } from '@/lib/acces'
import { braceletsEvenement, couleurTexte, nomCouleur, type TypeBracelet } from '@/lib/bracelets'
import { useLangue, useT } from '@/i18n/client'
import { texteLangue } from '@/i18n'
import CameraScanner from './CameraScanner'

interface Props {
  compte: Compte
  evenement: any
  ville: any
  evenements: any[] | null
}

type ResultatScan = {
  type: 'succes' | 'erreur' | 'deja_scanne' | 'annule'
  couleurResultat?: string
  bracelet?: string | null
  message: string
  sousTitre?: string
  couleur: string
}

export default function ScanInterface({ compte, evenement, ville, evenements }: Props) {
  const [token, setToken] = useState('')
  const [recherche, setRecherche] = useState('')
  const [resultat, setResultat] = useState<ResultatScan | null>(null)
  const [chargement, setChargement] = useState(false)
  const [evenementChoisi, setEvenementChoisi] = useState(evenement?.id ?? '')
  const [villeChoisie, setVilleChoisie] = useState(ville?.id ?? '')
  const [billetsRecherche, setBilletsRecherche] = useState<any[]>([])
  const [statsVilles, setStatsVilles] = useState<{ nom: string; count: number }[]>([])
  const voitToutLeScanner = estAdminOuDeveloppeur(compte.role)
  const [cameraOuverte, setCameraOuverte] = useState(false)
  const [scanSource, setScanSource] = useState<'camera' | 'autre'>('autre')
  const langue = useLangue()
  const ts = useT().scan

  const evenementActif = evenement ?? evenements?.find(e => e.id === evenementChoisi)
  const villeActive = ville ?? evenementActif?.villes?.find((v: any) => v.id === villeChoisie)
  const avecBracelets = !!evenementActif?.a_banquet && evenementActif?.a_bracelets !== false

  useEffect(() => {
    if (!voitToutLeScanner) return
    if (!evenementActif?.id) return
    chargerStats()
  }, [evenementChoisi, resultat])

  async function chargerStats() {
    if (!evenementActif?.id) return

    const res = await fetch('/api/scan/stats?evenement_id=' + evenementActif.id)
    if (!res.ok) return
    const { scans: billets } = await res.json()

    if (!billets) return

    const stats: Record<string, { nom: string; count: number }> = {}
    evenementActif.villes?.forEach((v: any) => {
      stats[v.id] = { nom: v.nom_ville, count: 0 }
    })
    stats['sans_ville'] = { nom: ts.nonAssigne, count: 0 }

    billets.forEach((b: any) => {
      if (b.scanne_ville_id && stats[b.scanne_ville_id]) {
        stats[b.scanne_ville_id].count++
      } else {
        stats['sans_ville'].count++
      }
    })

    const result = Object.values(stats).filter(s => s.nom !== ts.nonAssigne || s.count > 0)
    setStatsVilles(result)
  }

  function getCouleurResultat(couleurResultat?: string, resultatType?: string): string {
    if (resultatType === 'deja_scanne') return '#FF9800'
    if (resultatType === 'erreur') return '#E57373'
    switch (couleurResultat) {
      case 'regulier': return '#2E86C1'      // 🔵 Bleu — billet régulier
      case 'succes': return '#4CAF7D'         // 🟢 Vert — sans frais avec banquet
      case 'sans_banquet': return '#C9A84C'   // 🟡 Or — sans frais sans banquet
      default: return '#4CAF7D'
    }
  }

  async function scanner(tokenScan: string, depuisCamera = false) {
    if (!tokenScan.trim()) return
    setChargement(true)
    // Caméra : l'ancien résultat reste affiché jusqu'à l'arrivée du nouveau (pas de clignotement)
    if (!depuisCamera) setResultat(null)
    setBilletsRecherche([])

    const res = await fetch('/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: tokenScan.trim(),
        evenement_id: evenementActif?.id ?? null,
        ville_id: villeActive?.id ?? villeChoisie ?? null,
      }),
    })

    const data = await res.json()

    const typeResultat = data.resultat === 'succes' ? 'succes'
      : data.resultat === 'deja_scanne' ? 'deja_scanne'
      : 'erreur'

    setResultat({
      type: typeResultat,
      couleurResultat: data.couleurResultat,
      bracelet: data.bracelet ?? null,
      message: data.message,
      sousTitre: data.sousTitre,
      couleur: typeResultat === 'succes' && data.couleur ? data.couleur : getCouleurResultat(data.couleurResultat, typeResultat),
    })

    // Vibration : une courte si le billet est valide, trois si problème (déjà scanné, invalide...)
    try { navigator.vibrate?.(typeResultat === 'succes' ? 150 : [120, 80, 120, 80, 120]) } catch { /* non supporté */ }

    setToken('')
    setChargement(false)
  }

  // Lecture par la caméra : même vérification que le lecteur externe
  function scanCamera(tokenLu: string) {
    if (chargement) return
    setScanSource('camera')
    scanner(tokenLu, true)
  }

  async function rechercherManuel() {
    if (!recherche.trim()) return
    setChargement(true)
    setResultat(null)
    setBilletsRecherche([])

    const res = await fetch('/api/scan/recherche', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ evenement_id: evenementActif?.id, recherche }),
    })
    const { billets } = res.ok ? await res.json() : { billets: [] }
    const trouves: any[] = billets ?? []

    if (trouves.length === 0) {
      setResultat({ type: 'erreur', message: ts.aucunBillet, couleur: '#E57373' })
    } else {
      setBilletsRecherche(trouves)
    }
    setChargement(false)
  }

  async function confirmerScan(billet: any) {
    setBilletsRecherche([])
    await scanner(billet.qr_code_token)
  }

  return (
    <div className="space-y-4">

      {/* Sélection événement (admin seulement) */}
      {voitToutLeScanner && evenements && (
        <div className="bg-white rounded-2xl shadow p-4 space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: '#1A2535' }}>{ts.evenement}</label>
            <select className="w-full border rounded-lg px-4 py-2.5 text-sm outline-none" style={{ borderColor: '#E0E0E0' }} value={evenementChoisi} onChange={e => { setEvenementChoisi(e.target.value); setVilleChoisie('') }}>
              <option value="">{ts.selectionner}</option>
              {evenements.map(ev => <option key={ev.id} value={ev.id}>{texteLangue(langue, ev.nom, ev.nom_en)}</option>)}
            </select>
          </div>
          {evenementActif?.villes?.length > 0 && (
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: '#1A2535' }}>{ts.ville}</label>
              <select className="w-full border rounded-lg px-4 py-2.5 text-sm outline-none" style={{ borderColor: '#E0E0E0' }} value={villeChoisie} onChange={e => setVilleChoisie(e.target.value)}>
                <option value="">{ts.toutesVilles}</option>
                {evenementActif.villes.map((v: any) => <option key={v.id} value={v.id}>{v.nom_ville}</option>)}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Légende des couleurs — si événement avec banquet */}
      {evenementActif?.a_banquet && (
        <div className="bg-white rounded-2xl shadow p-4">
          <p className="text-xs font-bold uppercase tracking-wide mb-3" style={{ color: '#C9A84C' }}>{avecBracelets ? ts.legendeBracelets : ts.legendeBillets}</p>
          <div className="space-y-2">
            {(['regulier', 'sf_banquet', 'sf_sans_banquet'] as TypeBracelet[]).map(type => {
              const b = braceletsEvenement(avecBracelets ? evenementActif : null)[type]
              return (
                <div key={type} className="flex items-center gap-3">
                  {avecBracelets
                    ? <div className="px-2.5 py-1 rounded-full text-xs font-bold flex-shrink-0 min-w-16 text-center" style={{ backgroundColor: b.couleur, color: couleurTexte(b.couleur), border: '1px solid #CCCCCC' }}>{nomCouleur(b.nom, langue)}</div>
                    : <div className="w-4 h-4 rounded-full flex-shrink-0" style={{ backgroundColor: b.couleur }}></div>}
                  <span className="text-sm" style={{ color: '#1A2535' }}>{ts.libelles[type]}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Stats par ville (admin seulement) */}
      {voitToutLeScanner && statsVilles.length > 0 && (
        <div className="bg-white rounded-2xl shadow p-4">
          <p className="text-xs font-bold uppercase tracking-wide mb-3" style={{ color: '#C9A84C' }}>{ts.scansParVille}</p>
          <div className="space-y-2">
            {statsVilles.map(stat => (
              <div key={stat.nom} className="flex justify-between items-center">
                <span className="text-sm" style={{ color: '#1A2535' }}>{stat.nom}</span>
                <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ backgroundColor: '#E8F5E9', color: '#4CAF7D' }}>
                  {ts.nbScans(stat.count)}
                </span>
              </div>
            ))}
            <div className="flex justify-between items-center pt-2 border-t" style={{ borderColor: '#E0E0E0' }}>
              <span className="text-sm font-bold" style={{ color: '#1A2535' }}>{ts.total}</span>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ backgroundColor: '#E3F2FD', color: '#2E86C1' }}>
                {ts.nbScans(statsVilles.reduce((acc, s) => acc + s.count, 0))}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Scanner avec la caméra du cellulaire */}
      {!cameraOuverte ? (
        <button onClick={() => { setCameraOuverte(true); setResultat(null); setBilletsRecherche([]) }} className="w-full py-4 rounded-2xl text-white font-bold text-lg shadow" style={{ backgroundColor: '#C9A84C' }}>
          {ts.scannerCamera}
        </button>
      ) : (
        <CameraScanner onScan={scanCamera} occupe={chargement} compact={!!resultat && scanSource === 'camera'} onFermer={() => setCameraOuverte(false)} />
      )}

      {/* Résultat du scan (reste affiché jusqu'au billet suivant) */}
      {resultat && (
        <div className={`rounded-2xl text-center ${cameraOuverte ? 'p-8' : 'p-6'}`} style={{ backgroundColor: resultat.couleur, color: couleurTexte(resultat.couleur), border: '1px solid #CCCCCC' }}>
          <p className={`font-bold ${cameraOuverte ? 'text-3xl' : 'text-2xl'}`}>{resultat.message}</p>
          {resultat.bracelet && <p className="font-bold text-3xl mt-3 uppercase">{ts.bracelet(resultat.bracelet)}</p>}
          {resultat.sousTitre && <p className="text-base mt-2 opacity-90 font-medium">{resultat.sousTitre}</p>}
        </div>
      )}

      {/* Résultats de recherche */}
      {billetsRecherche.length > 0 && (
        <div className="bg-white rounded-2xl shadow p-4">
          <p className="text-sm font-medium mb-3" style={{ color: '#1A2535' }}>
            {ts.resultats(billetsRecherche.length)}
          </p>
          <div className="space-y-2">
            {billetsRecherche.map(b => (
              <div key={b.id} className="flex items-center justify-between p-3 rounded-lg border" style={{ borderColor: '#E0E0E0' }}>
                <div>
                  <p className="font-medium text-sm" style={{ color: '#1A2535' }}>{b.nom_pci}</p>
                  <p className="text-xs" style={{ color: b.statut === 'utilise' ? '#FF9800' : '#4CAF7D' }}>
                    {b.statut === 'utilise' ? ts.dejaScanne : ts.valide}
                  </p>
                </div>
                <button onClick={() => confirmerScan(b)} disabled={chargement} className="px-4 py-2 rounded-lg text-white text-sm font-medium disabled:opacity-50" style={{ backgroundColor: b.statut === 'utilise' ? '#FF9800' : '#4CAF7D' }}>
                  {ts.confirmer}
                </button>
              </div>
            ))}
          </div>
          <button onClick={() => setBilletsRecherche([])} className="mt-3 text-sm w-full text-center" style={{ color: '#666666' }}>
            {ts.annuler}
          </button>
        </div>
      )}

      {/* Scan QR */}
      <div className="bg-white rounded-2xl shadow p-4">
        <label className="block text-sm font-medium mb-2" style={{ color: '#1A2535' }}>{ts.lecteurExterne}</label>
        <div className="flex gap-2">
          <input className="flex-1 min-w-0 border rounded-lg px-4 py-2.5 text-sm outline-none" style={{ borderColor: '#E0E0E0' }} placeholder={ts.placeholderToken} value={token} onChange={e => setToken(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { setScanSource('autre'); scanner(token) } }} autoFocus={!cameraOuverte} />
          <button onClick={() => { setScanSource('autre'); scanner(token) }} disabled={chargement || !token.trim()} className="flex-shrink-0 px-4 py-2.5 rounded-lg text-white font-medium text-sm disabled:opacity-50" style={{ backgroundColor: '#C9A84C' }}>
            {chargement ? '...' : ts.scanner}
          </button>
        </div>
        <p className="text-xs mt-2" style={{ color: '#999999' }}>{ts.lecteurAide}</p>
      </div>

      {/* Recherche manuelle */}
      <div className="bg-white rounded-2xl shadow p-4">
        <label className="block text-sm font-medium mb-2" style={{ color: '#1A2535' }}>{ts.rechercheManuelle}</label>
        <div className="flex gap-2">
          <input className="flex-1 min-w-0 border rounded-lg px-4 py-2.5 text-sm outline-none" style={{ borderColor: '#E0E0E0' }} placeholder={ts.placeholderRecherche} value={recherche} onChange={e => setRecherche(e.target.value)} onKeyDown={e => e.key === 'Enter' && rechercherManuel()} />
          <button onClick={rechercherManuel} disabled={chargement || !recherche.trim()} className="flex-shrink-0 px-4 py-2.5 rounded-lg text-white font-medium text-sm disabled:opacity-50" style={{ backgroundColor: '#2E86C1' }}>
            {ts.chercher}
          </button>
        </div>
      </div>

    </div>
  )
}