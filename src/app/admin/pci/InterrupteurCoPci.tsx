'use client'

import { useState } from 'react'

// Interrupteur temporaire : les leaders peuvent ajouter ou modifier le co-PCI de leurs PCI
export default function InterrupteurCoPci({ initial, peutChanger }: { initial: boolean; peutChanger: boolean }) {
  const [ouvert, setOuvert] = useState(initial)
  const [chargement, setChargement] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  async function basculer() {
    setChargement(true)
    setErreur(null)
    const res = await fetch('/api/admin/reglages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cle: 'leaders_modifient_co_pci', valeur: !ouvert }),
    })
    const data = await res.json().catch(() => ({}))
    setChargement(false)
    if (!res.ok) { setErreur(data.error ?? 'Erreur lors de la sauvegarde'); return }
    setOuvert(data.valeur)
  }

  return (
    <div className="bg-white rounded-2xl shadow p-4 mb-6 flex flex-col sm:flex-row sm:items-center gap-3" style={{ border: ouvert ? '2px solid #4CAF7D' : '1px solid #E0E0E0' }}>
      <div className="flex-1">
        <p className="font-semibold" style={{ color: '#1A2535' }}>👥 Les leaders peuvent ajouter ou modifier le co-PCI</p>
        <p className="text-sm" style={{ color: '#666666' }}>
          {ouvert
            ? 'OUVERT — dans Platines et plus, chaque leader peut compléter le co-PCI des PCI de son organisation. Fermez quand le travail est terminé.'
            : 'FERMÉ — seul l\'administrateur peut modifier le co-PCI.'}
        </p>
        {erreur && <p className="text-sm mt-1" style={{ color: '#E57373' }}>{erreur}</p>}
      </div>
      {peutChanger ? (
        <button onClick={basculer} disabled={chargement} role="switch" aria-checked={ouvert}
          className="px-5 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50 whitespace-nowrap"
          style={{ backgroundColor: ouvert ? '#E57373' : '#4CAF7D' }}>
          {chargement ? '...' : ouvert ? 'Fermer' : 'Ouvrir'}
        </button>
      ) : (
        <span className="text-xs" style={{ color: '#999999' }}>Réservé à l&apos;administrateur</span>
      )}
    </div>
  )
}
