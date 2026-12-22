import { NextResponse } from 'next/server'
import { envoyerNotificationAdminNouveauPCI } from '@/lib/email'

export async function POST(request: Request) {
  try {
    const { type, prenomPCI, nomPCI } = await request.json()

    // Seul l'avis « nouveau PCI » existe (l'avis « nouveau billet » a été retiré le 21 déc. 2026)
    if (type === 'nouveau_pci') {
      await envoyerNotificationAdminNouveauPCI(prenomPCI, nomPCI)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Erreur notification admin:', error)
    return NextResponse.json({ error: 'Erreur envoi email' }, { status: 500 })
  }
}