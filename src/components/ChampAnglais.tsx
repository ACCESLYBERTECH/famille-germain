'use client'

// Champ anglais facultatif, placé sous le champ français dans les formulaires admin.
// Vide = les PCI anglophones voient le texte français.
interface Props {
  libelle: string
  valeur: string
  onChange: (valeur: string) => void
  multiligne?: boolean
  lignes?: number
  placeholder?: string
  fondBlanc?: boolean
}

export default function ChampAnglais({ libelle, valeur, onChange, multiligne = false, lignes = 6, placeholder, fondBlanc = false }: Props) {
  const classe = 'w-full border rounded-lg px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-yellow-400'
  const style = { borderColor: '#E0E0E0', ...(fondBlanc ? { backgroundColor: 'white' } : {}) }
  const aide = placeholder ?? 'Facultatif — si vide, le texte français est affiché'
  return (
    <div className="mt-2">
      <div className="flex items-center gap-2 mb-1">
        <span className="px-2 py-0.5 rounded text-[11px] font-bold" style={{ backgroundColor: '#E3F2FD', color: '#1565C0' }}>EN</span>
        <span className="text-xs" style={{ color: '#666666' }}>{libelle}</span>
      </div>
      {multiligne
        ? <textarea className={classe} style={style} rows={lignes} value={valeur} placeholder={aide} onChange={e => onChange(e.target.value)} />
        : <input className={classe} style={style} value={valeur} placeholder={aide} onChange={e => onChange(e.target.value)} />}
    </div>
  )
}
