'use client'

import { useState } from 'react'

// Grand interrupteur du lancement : plateforme FERMÉE (en construction) ou OUVERTE pour tout le monde
export default function InterrupteurPlateforme({ initial, peutChanger }: { initial: boolean; peutChanger: boolean }) {
  const [ouvert, setOuvert] = useState(initial)
  const [confirmer, setConfirmer] = useState(false)
  const [chargement, setChargement] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  async function changer(valeur: boolean) {
    setChargement(true)
    setErreur(null)
    const res = await fetch('/api/admin/reglages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cle: 'plateforme_ouverte', valeur }),
    })
    const data = await res.json().catch(() => ({}))
    setChargement(false)
    setConfirmer(false)
    if (!res.ok) { setErreur(data.error ?? 'Erreur lors de la sauvegarde'); return }
    setOuvert(data.valeur)
  }

  return (
    <div className="mb-6">
      <div className="rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3"
        style={ouvert
          ? { backgroundColor: '#EAF3DE', border: '1px solid #97C459' }
          : { backgroundColor: '#FDECEA', border: '1px solid #F5C2C0' }}>
        <div className="flex-1">
          <p className="font-bold" style={{ color: ouvert ? '#27500A' : '#C62828' }}>
            {ouvert ? '🔓 Plateforme OUVERTE' : '🔒 Plateforme FERMÉE — en construction'}
          </p>
          <p className="text-sm mt-1" style={{ color: ouvert ? '#3B6D11' : '#791F1F' }}>
            {ouvert
              ? 'Tout le monde peut se connecter, créer un compte et utiliser « Mot de passe oublié ».'
              : 'Message rouge sur la connexion · « Créer un compte » fermé · « Mot de passe oublié » désactivé · Les comptes qui ont déjà un mot de passe entrent normalement.'}
          </p>
          {erreur && <p className="text-sm mt-1 font-medium" style={{ color: '#C62828' }}>{erreur}</p>}
        </div>
        {peutChanger ? (
          <button onClick={() => ouvert ? changer(false) : setConfirmer(true)} disabled={chargement}
            className="px-5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap disabled:opacity-50"
            style={ouvert
              ? { backgroundColor: 'white', color: '#1A2535', border: '1px solid #CCCCCC' }
              : { backgroundColor: '#1D7A4C', color: 'white' }}>
            {chargement ? '...' : ouvert ? 'Refermer la plateforme' : 'Ouvrir la plateforme'}
          </button>
        ) : (
          <span className="text-xs" style={{ color: '#999999' }}>Réservé à l&apos;administrateur et au développeur</span>
        )}
      </div>
      {confirmer && (
        <div className="mt-2 bg-white rounded-2xl shadow p-4">
          <p className="text-sm mb-3" style={{ color: '#1A2535' }}>
            <strong>Ouvrir la plateforme maintenant ?</strong> Le message « en construction » disparaît, et tout le monde pourra utiliser « Mot de passe oublié » et « Créer un compte ».
          </p>
          <div className="flex gap-2">
            <button onClick={() => changer(true)} disabled={chargement} className="px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50" style={{ backgroundColor: '#1D7A4C' }}>
              {chargement ? '...' : 'Oui, ouvrir'}
            </button>
            <button onClick={() => setConfirmer(false)} className="px-4 py-2 rounded-lg text-sm" style={{ border: '1px solid #CCCCCC', color: '#1A2535' }}>Annuler</button>
          </div>
        </div>
      )}
    </div>
  )
}
