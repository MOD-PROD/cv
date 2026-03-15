import { useState, useEffect } from 'react'
import Field from '../components/Field.jsx'

export default function SectionIdentite({ cv, setCV }) {
  const u = (f, v) => setCV(p => ({ ...p, [f]: v }))
  const [isNarrow, setIsNarrow] = useState(() => window.innerWidth < 520)
  useEffect(() => {
    const handler = () => setIsNarrow(window.innerWidth < 520)
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])
  const grid = isNarrow ? {} : { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 24px' }

  return (
    <div>
      <div style={grid}>
        <Field label="Prénom" value={cv.prenom} onChange={v => u('prenom', v)} />
        <Field label="Nom" value={cv.nom} onChange={v => u('nom', v)} />
        <Field label="Titre ligne 1" value={cv.titre1} onChange={v => u('titre1', v)} />
        <Field label="Titre ligne 2" value={cv.titre2} onChange={v => u('titre2', v)} />
      </div>
      <Field label="Accroche (sous le nom)" value={cv.sousTitre} onChange={v => u('sousTitre', v)} multiline rows={3} />
      <div style={grid}>
        <Field label="Adresse" value={cv.adresse} onChange={v => u('adresse', v)} />
        <Field label="Ville & Code postal" value={cv.ville} onChange={v => u('ville', v)} />
        <Field label="Téléphone" value={cv.telephone} onChange={v => u('telephone', v)} />
        <Field label="Date de naissance" value={cv.naissance} onChange={v => u('naissance', v)} />
        <Field label="Permis" value={cv.permis} onChange={v => u('permis', v)} />
      </div>
    </div>
  )
}
