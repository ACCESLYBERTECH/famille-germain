'use client'

import { useEffect, useRef, useState } from 'react'
import { useT } from '@/i18n/client'

// Scanner QR avec la caméra du cellulaire (iPhone et Android) — librairie qr-scanner
// - Caméra arrière, lecture continue : chaque NOUVEAU billet est lu automatiquement
// - Le même billet est ignoré pendant 10 secondes (pas de double lecture par accident)
// - La caméra exige le https (ou localhost)
interface Props {
  onScan: (token: string) => void
  occupe: boolean            // un scan est en cours d'envoi : on attend
  compact: boolean           // un résultat est affiché : la caméra devient une bande plus petite
  onFermer: () => void
}

const DELAI_MEME_BILLET_MS = 10_000

export default function CameraScanner({ onScan, occupe, compact, onFermer }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const scannerRef = useRef<any>(null)
  const dernierRef = useRef<{ token: string; quand: number } | null>(null)
  const occupeRef = useRef(occupe)
  const onScanRef = useRef(onScan)
  const [erreur, setErreur] = useState<string | null>(null)
  const [demarre, setDemarre] = useState(false)
  const [aLampe, setALampe] = useState(false)
  const [lampe, setLampe] = useState(false)
  const ts = useT().scan
  // Textes lus dans l'effet de démarrage (sans le relancer si la langue change)
  const tsRef = useRef(ts)
  useEffect(() => { tsRef.current = ts }, [ts])

  useEffect(() => { occupeRef.current = occupe }, [occupe])
  useEffect(() => { onScanRef.current = onScan }, [onScan])

  useEffect(() => {
    let annule = false
    async function demarrer() {
      if (!window.isSecureContext) {
        setErreur(tsRef.current.cameraHttps)
        return
      }
      try {
        const { default: QrScanner } = await import('qr-scanner')
        if (annule || !videoRef.current) return
        const scanner = new QrScanner(
          videoRef.current,
          resultat => {
            const token = (resultat?.data ?? '').trim()
            if (!token || occupeRef.current) return
            const maintenant = Date.now()
            const dernier = dernierRef.current
            if (dernier && dernier.token === token && maintenant - dernier.quand < DELAI_MEME_BILLET_MS) return
            dernierRef.current = { token, quand: maintenant }
            onScanRef.current(token)
          },
          {
            preferredCamera: 'environment',
            maxScansPerSecond: 8,
            highlightScanRegion: false,
            highlightCodeOutline: false,
            returnDetailedScanResult: true,
          }
        )
        scannerRef.current = scanner
        await scanner.start()
        if (annule) { scanner.destroy(); return }
        setDemarre(true)
        setALampe(await scanner.hasFlash().catch(() => false))
      } catch (e: any) {
        const texte = String(e?.name ?? e?.message ?? e ?? '')
        if (/NotAllowed|Permission/i.test(texte)) {
          setErreur(tsRef.current.cameraRefusee)
        } else if (/NotFound|Camera not found|no camera/i.test(texte)) {
          setErreur(tsRef.current.cameraAucune)
        } else {
          setErreur(tsRef.current.cameraImpossible)
        }
      }
    }
    demarrer()
    return () => {
      annule = true
      scannerRef.current?.destroy()
      scannerRef.current = null
    }
  }, [])

  async function basculerLampe() {
    try {
      await scannerRef.current?.toggleFlash()
      setLampe(!!scannerRef.current?.isFlashOn())
    } catch { /* lampe non disponible */ }
  }

  if (erreur) {
    return (
      <div className="bg-white rounded-2xl shadow p-4 space-y-3">
        <p className="text-sm rounded-lg px-3 py-2" style={{ backgroundColor: '#FDECEA', color: '#C62828' }}>📷 {erreur}</p>
        <button onClick={onFermer} className="w-full py-2.5 rounded-lg text-sm font-medium" style={{ backgroundColor: '#F5F3EE', color: '#1A2535' }}>{ts.fermer}</button>
      </div>
    )
  }

  return (
    <div className="relative rounded-2xl overflow-hidden shadow" style={{ backgroundColor: '#1A2535', height: compact ? 170 : 340, transition: 'height 0.2s' }}>
      <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover" muted playsInline />
      {/* Cadre de visée */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div style={{ width: compact ? 120 : 210, height: compact ? 120 : 210, border: '3px solid #C9A84C', borderRadius: 16, boxShadow: '0 0 0 9999px rgba(0,0,0,0.25)', transition: 'all 0.2s' }} />
      </div>
      <div className="absolute bottom-2 left-0 right-0 text-center text-xs font-medium text-white drop-shadow">
        {!demarre ? ts.ouverture : occupe ? ts.verification : ts.visez}
      </div>
      <button onClick={onFermer} aria-label={ts.fermerCamera} className="absolute top-2 left-2 px-3 py-1.5 rounded-lg text-sm font-medium text-white" style={{ backgroundColor: 'rgba(0,0,0,0.45)' }}>✕ {ts.fermer}</button>
      {aLampe && (
        <button onClick={basculerLampe} aria-label={ts.lampeAria} className="absolute top-2 right-2 px-3 py-1.5 rounded-lg text-sm font-medium" style={lampe ? { backgroundColor: '#C9A84C', color: '#1A2535' } : { backgroundColor: 'rgba(0,0,0,0.45)', color: 'white' }}>🔦 {lampe ? ts.eteindre : ts.lampe}</button>
      )}
    </div>
  )
}
