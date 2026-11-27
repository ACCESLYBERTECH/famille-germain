import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import Navbar from '@/components/Navbar'
import BoutonPartager from '@/components/BoutonPartager'
import { getLangue } from '@/i18n/serveur'
import { dict, texteLangue } from '@/i18n'

export default async function DocumentsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/connexion')

  const { data: compte } = await supabase
    .from('comptes')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!compte || compte.statut !== 'actif') redirect('/')

  const { data: documents } = await supabase
    .from('documents')
    .select('*')
    .eq('actif', true)
    .order('section', { ascending: true })
    .order('ordre', { ascending: true })

  const docsPci = (documents ?? []).filter(d => d.section === 'pci')
  const docsPlatine = (documents ?? []).filter(d => d.section === 'platine')

  const langue = await getLangue()
  const t = dict(langue).documents
  const titreDoc = (doc: any) => texteLangue(langue, doc.titre, doc.titre_en)
  // Les deux versions (française et anglaise) sont offertes à tout le monde :
  // un PCI ou un leader a souvent besoin des deux. Sa langue apparaît en premier.
  const versions = (doc: any): { code: 'FR' | 'EN'; libelle: string; url: string }[] => {
    const liste: { code: 'FR' | 'EN'; libelle: string; url: string }[] = [{ code: 'FR', libelle: t.versionFr, url: doc.url }]
    if (doc.url_en) liste.push({ code: 'EN', libelle: t.versionEn, url: doc.url_en })
    return langue === 'en' ? liste.reverse() : liste
  }
  const icone = (type: string) => type === 'pdf' ? '📄' : type === 'youtube' ? '🎥' : '🔗'
  const labelBouton = (type: string) => type === 'pdf' ? t.ouvrirPdf : type === 'youtube' ? t.voirVideo : t.ouvrirLien

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F5F3EE' }}>
      <Navbar prenom={compte.prenom_1} role={compte.role} />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6" style={{ color: '#1A2535' }}>{t.titre}</h1>

        {/* Section PCI */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold mb-4" style={{ color: '#1A2535' }}>{t.pci}</h2>
          {docsPci.length === 0 ? (
            <div className="bg-white rounded-2xl shadow p-8 text-center" style={{ color: '#666666' }}>
              {t.aucun}
            </div>
          ) : (
            <div className="grid gap-3">
              {docsPci.map(doc => (
                <div key={doc.id} className="bg-white rounded-2xl shadow p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-2xl">{icone(doc.type)}</span>
                    <div className="min-w-0">
                      <p className="font-medium" style={{ color: '#1A2535' }}>{titreDoc(doc)}</p>
                      {doc.url_en && <p className="text-xs" style={{ color: '#999999' }}>{t.deuxVersions}</p>}
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto flex-shrink-0">
                    {versions(doc).map(v => (
                      <a key={v.code} href={v.url} target="_blank" rel="noopener noreferrer" className="w-full sm:w-auto text-center px-4 py-2.5 sm:py-2 rounded-lg text-white text-sm font-medium" style={{ backgroundColor: '#C9A84C' }}>
                        {doc.url_en ? `${v.libelle} · ${labelBouton(doc.type)}` : labelBouton(doc.type)}
                      </a>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section Platine */}
        {(compte.role === 'leader' || compte.role === 'admin' || compte.role === 'developpeur') && (
          <div>
            <h2 className="text-lg font-semibold mb-4" style={{ color: '#1A2535' }}>{t.platine}</h2>
            {docsPlatine.length === 0 ? (
              <div className="bg-white rounded-2xl shadow p-8 text-center" style={{ color: '#666666' }}>
                {t.aucun}
              </div>
            ) : (
              <div className="grid gap-3">
                {docsPlatine.map(doc => (
                  <div key={doc.id} className="bg-white rounded-2xl shadow p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-2xl">{icone(doc.type)}</span>
                      <div className="min-w-0">
                        <p className="font-medium" style={{ color: '#1A2535' }}>{titreDoc(doc)}</p>
                        {doc.url_en && <p className="text-xs" style={{ color: '#999999' }}>{t.deuxVersions}</p>}
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 w-full sm:w-auto flex-shrink-0">
                      {versions(doc).map(v => (
                        <div key={v.code} className="flex gap-2">
                          <a href={v.url} target="_blank" rel="noopener noreferrer" className="flex-1 sm:flex-none text-center px-4 py-2.5 sm:py-2 rounded-lg text-white text-sm font-medium" style={{ backgroundColor: '#2E86C1' }}>
                            {doc.url_en ? `${v.libelle} · ${labelBouton(doc.type)}` : labelBouton(doc.type)}
                          </a>
                          <BoutonPartager titre={doc.url_en ? `${titreDoc(doc)} (${v.libelle})` : titreDoc(doc)} url={v.url} />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  )
}
