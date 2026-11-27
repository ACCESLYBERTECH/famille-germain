'use client'

import { useState, useMemo } from 'react'
import { createClient } from '@/utils/supabase/client'
import { maintenantQuebec } from '@/lib/heureQuebec'
import ChampAnglais from '@/components/ChampAnglais'

const TYPES_IMAGE = ['image/jpeg', 'image/png', 'image/webp']
const TAILLE_MAX = 5 * 1024 * 1024 // 5 Mo

interface Palier { id: string; prix: number; date_fin: string; ordre: number }
interface Ville { id: string; nom_ville: string }

interface Evenement {
  id: string
  nom: string
  nom_en?: string | null
  description: string | null
  date_debut: string
  lieu: string | null
  acces?: string | null
  paliers: Palier[]
  villes: Ville[]
}

interface Campagne {
  id: string
  evenement_nom: string
  sujet: string
  sujet_en?: string | null
  nombre_destinataires: number
  created_at: string
}

interface Props {
  evenements: Evenement[]
  nombreDestinataires: number
  nombreLeadership: number
  campagnes: Campagne[]
}

export default function GestionMarketing({ evenements, nombreDestinataires: nombreTous, nombreLeadership, campagnes }: Props) {
  const [evenementId, setEvenementId] = useState('')
  const [sujet, setSujet] = useState('')
  const [sujetEn, setSujetEn] = useState('')
  const [imageUrlEn, setImageUrlEn] = useState('')
  const [imageFichierEn, setImageFichierEn] = useState<string | null>(null)
  const [imageUrl, setImageUrl] = useState('')
  const [imageFichier, setImageFichier] = useState<string | null>(null) // chemin dans le bucket
  const [televersement, setTeleversement] = useState(false)
  const [chargementTest, setChargementTest] = useState(false)
  const [chargementEnvoi, setChargementEnvoi] = useState(false)
  const [message, setMessage] = useState<{ type: 'succes' | 'erreur'; texte: string } | null>(null)

  const evenement = useMemo(() => evenements.find(e => e.id === evenementId) ?? null, [evenements, evenementId])
  // Conférence Leadership : la promo part seulement aux leaders et aux PCI qui ont l'accès
  const estLeadership = evenement?.acces === 'leadership'
  const nombreDestinataires = estLeadership ? nombreLeadership : nombreTous
  const publicCible = estLeadership ? 'leaders et PCI ayant l\'accès Leadership' : 'PCI/leaders'

  const prixActuel = useMemo(() => {
    if (!evenement || evenement.paliers.length === 0) return null
    const maintenant = maintenantQuebec()
    const paliersTries = [...evenement.paliers].sort((a, b) => a.ordre - b.ordre)
    const palierActuel = paliersTries.find(p => new Date(p.date_fin) > maintenant)
    return palierActuel ? palierActuel.prix : paliersTries[paliersTries.length - 1].prix
  }, [evenement])

  function choisirEvenement(id: string) {
    setEvenementId(id)
    setMessage(null)
    const ev = evenements.find(e => e.id === id)
    setSujet(ev ? `🎉 ${ev.nom} arrive bientôt !` : '')
    setSujetEn(ev ? `🎉 ${ev.nom_en?.trim() || ev.nom} is coming soon!` : '')
  }

  // Bannière française (version = 'fr') ou anglaise (version = 'en')
  async function choisirImage(e: React.ChangeEvent<HTMLInputElement>, version: 'fr' | 'en' = 'fr') {
    const fichier = e.target.files?.[0]
    e.target.value = ''
    if (!fichier) return
    setMessage(null)
    if (!TYPES_IMAGE.includes(fichier.type)) {
      setMessage({ type: 'erreur', texte: 'Format non accepté. Choisissez une image JPG, PNG ou WebP.' })
      return
    }
    if (fichier.size > TAILLE_MAX) {
      setMessage({ type: 'erreur', texte: `Image trop lourde (${(fichier.size / 1024 / 1024).toFixed(1)} Mo). Maximum : 5 Mo.` })
      return
    }
    setTeleversement(true)
    const supabase = createClient()
    const extension = fichier.name.split('.').pop()?.toLowerCase() || 'jpg'
    const chemin = `banniere-${version === 'en' ? 'en-' : ''}${Date.now()}.${extension}`
    const { error } = await supabase.storage.from('marketing').upload(chemin, fichier, { contentType: fichier.type })
    if (error) {
      setTeleversement(false)
      const detail = error.message?.toLowerCase().includes('bucket')
        ? "l'espace « marketing » n'existe pas encore dans Supabase (script sql/marketing-images.sql)"
        : error.message
      setMessage({ type: 'erreur', texte: `Impossible d'ajouter l'image : ${detail}` })
      return
    }
    // On retire l'ancienne image si elle n'a pas encore été envoyée
    const ancien = version === 'en' ? imageFichierEn : imageFichier
    if (ancien) await supabase.storage.from('marketing').remove([ancien])
    const { data } = supabase.storage.from('marketing').getPublicUrl(chemin)
    if (version === 'en') { setImageUrlEn(data.publicUrl); setImageFichierEn(chemin) }
    else { setImageUrl(data.publicUrl); setImageFichier(chemin) }
    setTeleversement(false)
  }

  async function retirerImage(version: 'fr' | 'en' = 'fr') {
    const ancien = version === 'en' ? imageFichierEn : imageFichier
    if (ancien) {
      const supabase = createClient()
      await supabase.storage.from('marketing').remove([ancien])
    }
    if (version === 'en') { setImageUrlEn(''); setImageFichierEn(null) }
    else { setImageUrl(''); setImageFichier(null) }
  }

  // Zone d'image (française ou anglaise)
  function blocImage(version: 'fr' | 'en') {
    const url = version === 'en' ? imageUrlEn : imageUrl
    return url ? (
      <div className="mb-4">
        <img src={url} alt="Aperçu de la bannière" className="w-full max-w-xl rounded-lg border" style={{ borderColor: '#E0E0E0' }} />
        <div className="flex flex-wrap gap-2 mt-2">
          <label className="px-4 py-2 rounded-lg text-sm font-medium cursor-pointer border bg-white" style={{ borderColor: '#C9A84C', color: '#1A2535' }}>
            {televersement ? 'Ajout en cours...' : "🔄 Changer l'image"}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={e => choisirImage(e, version)} disabled={televersement} />
          </label>
          <button type="button" onClick={() => retirerImage(version)} disabled={televersement} className="px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50" style={{ backgroundColor: '#FDECEA', color: '#E57373' }}>
            ✕ Retirer
          </button>
        </div>
      </div>
    ) : (
      <label className="mb-4 flex flex-col items-center justify-center gap-1 w-full p-6 rounded-lg border-2 border-dashed cursor-pointer text-center hover:bg-gray-50" style={{ borderColor: version === 'en' ? '#90CAF9' : '#C9A84C' }}>
        <span className="font-medium" style={{ color: '#1A2535' }}>{televersement ? "Ajout de l'image en cours..." : version === 'en' ? '🖼️ Choisir une image anglaise' : '🖼️ Choisir une image'}</span>
        <span className="text-xs" style={{ color: '#999999' }}>
          {version === 'en' ? "Facultatif — si vide, l'image française est utilisée" : 'JPG, PNG ou WebP · 5 Mo maximum · idéalement 1200 px de large'}
        </span>
        <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={e => choisirImage(e, version)} disabled={televersement} />
      </label>
    )
  }

  async function envoyerTest() {
    if (!evenementId || !sujet) return
    setMessage(null)
    setChargementTest(true)
    const res = await fetch('/api/admin/marketing/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ evenementId, sujet, sujetEn, imageUrl, imageUrlEn }),
    })
    const data = await res.json()
    setChargementTest(false)
    if (!res.ok) {
      setMessage({ type: 'erreur', texte: data.error ?? "Erreur lors de l'envoi du test." })
      return
    }
    setMessage({ type: 'succes', texte: 'Deux courriels de test envoyés à votre adresse : la version française et la version anglaise.' })
  }

  async function envoyerATous() {
    if (!evenementId || !sujet) return
    const confirmation = window.confirm(
      `Envoyer ce courriel à environ ${nombreDestinataires} ${publicCible} actifs ? Cette action est irréversible.`
    )
    if (!confirmation) return

    setMessage(null)
    setChargementEnvoi(true)
    const res = await fetch('/api/admin/marketing/envoyer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ evenementId, sujet, sujetEn, imageUrl, imageUrlEn }),
    })
    const data = await res.json()
    setChargementEnvoi(false)
    if (!res.ok) {
      setMessage({ type: 'erreur', texte: data.error ?? "Erreur lors de l'envoi." })
      return
    }
    setMessage({ type: 'succes', texte: `Envoyé avec succès à ${data.nombre} destinataires.` })
    setImageUrl('')
    setImageFichier(null)
    setImageUrlEn('')
    setImageFichierEn(null)
    window.location.reload()
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow p-6">
        <h2 className="font-semibold mb-4" style={{ color: '#1A2535' }}>Composer une promotion</h2>

        <label className="block text-sm font-medium mb-1" style={{ color: '#1A2535' }}>Événement</label>
        <select
          value={evenementId}
          onChange={e => choisirEvenement(e.target.value)}
          className="w-full p-2.5 rounded-lg border mb-4"
          style={{ borderColor: '#E0E0E0' }}
        >
          <option value="">— Choisir un événement —</option>
          {evenements.map(ev => (
            <option key={ev.id} value={ev.id}>
              {ev.nom} ({new Date(ev.date_debut).toLocaleDateString('fr-CA')})
            </option>
          ))}
        </select>

        {evenement && (
          <div className="rounded-xl p-4 mb-4" style={{ backgroundColor: '#F5F3EE' }}>
            <p className="text-sm" style={{ color: '#666666' }}>
              📅 {new Date(evenement.date_debut).toLocaleDateString('fr-CA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              {evenement.lieu && ` · 📍 ${evenement.lieu}`}
            </p>
            {evenement.villes.length > 0 && (
              <p className="text-sm mt-1" style={{ color: '#666666' }}>🏙️ {evenement.villes.map(v => v.nom_ville).join(' · ')}</p>
            )}
            {prixActuel !== null && (
              <p className="text-sm mt-1 font-medium" style={{ color: '#C9A84C' }}>💰 À partir de {prixActuel.toFixed(2)} $</p>
            )}
          </div>
        )}

        <label className="block text-sm font-medium mb-1" style={{ color: '#1A2535' }}>Sujet du courriel</label>
        <input
          type="text"
          value={sujet}
          onChange={e => setSujet(e.target.value)}
          className="w-full p-2.5 rounded-lg border mb-4"
          style={{ borderColor: '#E0E0E0' }}
          placeholder="Sujet du courriel"
        />
        <div className="-mt-2 mb-4">
          <ChampAnglais libelle="Sujet en anglais (pour les PCI anglophones)" valeur={sujetEn} onChange={setSujetEn} placeholder="Facultatif — si vide, le sujet français est utilisé" />
        </div>

        <label className="block text-sm font-medium mb-1" style={{ color: '#1A2535' }}>Image bannière (optionnel)</label>
        {blocImage('fr')}

        <div className="flex items-center gap-2 mb-1">
          <span className="px-2 py-0.5 rounded text-[11px] font-bold" style={{ backgroundColor: '#E3F2FD', color: '#1565C0' }}>EN</span>
          <span className="text-sm font-medium" style={{ color: '#1A2535' }}>Image bannière en anglais (optionnel)</span>
        </div>
        {blocImage('en')}

        <p className="text-xs mb-4" style={{ color: '#666666' }}>
          🌐 Chaque PCI reçoit la promo dans sa langue. Le nom et la description en anglais viennent de la fiche de l&apos;événement.
        </p>

        {message && (
          <div
            className="rounded-lg p-3 mb-4 text-sm"
            style={{
              backgroundColor: message.type === 'succes' ? '#E8F5E9' : '#FDECEA',
              color: message.type === 'succes' ? '#4CAF7D' : '#E57373',
            }}
          >
            {message.texte}
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            onClick={envoyerTest}
            disabled={!evenementId || !sujet || chargementTest || chargementEnvoi || televersement}
            className="px-4 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50"
            style={{ backgroundColor: '#E3F2FD', color: '#2E86C1' }}
          >
            {chargementTest ? 'Envoi du test...' : 'Envoyer un test à moi-même (FR + EN)'}
          </button>
          <button
            onClick={envoyerATous}
            disabled={!evenementId || !sujet || chargementTest || chargementEnvoi || televersement}
            className="px-4 py-2.5 rounded-lg text-sm font-medium text-white disabled:opacity-50"
            style={{ backgroundColor: '#C9A84C' }}
          >
            {chargementEnvoi ? 'Envoi en cours...' : estLeadership ? `👑 Envoyer aux autorisés Leadership (~${nombreDestinataires})` : `Envoyer à tous (~${nombreDestinataires} PCI/leaders)`}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow">
        <div className="p-4 border-b" style={{ borderColor: '#E0E0E0' }}>
          <h2 className="font-semibold" style={{ color: '#1A2535' }}>Historique des envois</h2>
        </div>
        {campagnes.length === 0 ? (
          <div className="p-8 text-center" style={{ color: '#666666' }}>Aucun envoi pour l'instant.</div>
        ) : (
          campagnes.map(c => (
            <div key={c.id} className="p-4 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4" style={{ borderColor: '#E0E0E0' }}>
              <div>
                <p className="font-medium" style={{ color: '#1A2535' }}>{c.evenement_nom}</p>
                <p className="text-sm" style={{ color: '#666666' }}>{c.sujet}</p>
                {c.sujet_en && <p className="text-xs" style={{ color: '#999999' }}>EN : {c.sujet_en}</p>}
              </div>
              <div className="sm:text-right sm:flex-shrink-0">
                <p className="text-sm font-medium" style={{ color: '#1A2535' }}>{c.nombre_destinataires} destinataires</p>
                <p className="text-xs" style={{ color: '#999999' }}>
                  {new Date(c.created_at).toLocaleDateString('fr-CA', { year: 'numeric', month: 'long', day: 'numeric' })} à {new Date(c.created_at).toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}