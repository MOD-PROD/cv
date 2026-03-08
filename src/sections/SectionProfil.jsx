import Field from '../components/Field.jsx'
import { useTheme } from '../ThemeContext.jsx'
import { C } from '../data.js'

export default function SectionProfil({ cv, setCV }) {
  const { t } = useTheme()
  return (
    <div>
      <Field label="Texte de profil" value={cv.profil} onChange={v => setCV(p => ({ ...p, profil: v }))} multiline rows={6} />
      <div style={{ background: `${C.teal}14`, border: `1px solid ${C.teal}`, borderRadius: 8, padding: '10px 14px', fontSize: 12, color: t.textSub }}>
        💡 Utilisez <strong>Entrée</strong> pour sauter une ligne.
      </div>
    </div>
  )
}
