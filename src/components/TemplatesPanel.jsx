/**
 * TemplatesPanel — grille de miniatures CVPreview
 * Invite à se connecter si pas de compte
 */
import { useTheme } from '../ThemeContext.jsx'
import { useGhosting } from '../GhostingContext.jsx'
import { C } from '../data.js'
import CVPreview from './CVPreview.jsx'

export default function TemplatesPanel({ setCV, onOpenUserModal }) {
  const { t } = useTheme()
  const { session, templates } = useGhosting()

  if (!session) return (
    <div>
      <div style={{ textAlign: 'center', padding: '32px 0 24px' }}>
        <div style={{ fontSize: 40, marginBottom: 14, opacity: .5 }}>🎨</div>
        <div style={{ fontSize: 15, fontWeight: 700, color: t.text, marginBottom: 8 }}>Templates CV</div>
        <div style={{ fontSize: 12, color: t.textSub, lineHeight: 1.7, marginBottom: 20, maxWidth: 280, margin: '0 auto 20px' }}>
          Connecte-toi pour accéder aux templates et appliquer un design en un clic.
        </div>
        <button onClick={onOpenUserModal} style={{
          padding: '9px 20px', borderRadius: 9, background: `linear-gradient(135deg,${C.teal},#379e91)`,
          color: '#fff', border: 'none', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
        }}>
          👤 Se connecter
        </button>
      </div>

      {/* Preview blurred placeholders */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 20 }}>
        {[1, 2, 3, 4].map(i => (
          <div key={i} style={{ borderRadius: 10, overflow: 'hidden', border: `1px solid ${t.border}`, height: 160, background: t.bgCard, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
            <div style={{ position: 'absolute', inset: 0, backdropFilter: 'blur(6px)', background: 'rgba(0,0,0,.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: 24, opacity: .4 }}>🔒</span>
            </div>
            <div style={{ width: '100%', height: '100%', background: `linear-gradient(135deg, ${t.bgCard}, ${t.bgHover || t.bg})`, opacity: .4 }} />
          </div>
        ))}
      </div>
    </div>
  )

  if (templates.length === 0) return (
    <div style={{ textAlign: 'center', padding: '40px 0', color: t.textSub }}>
      <div style={{ fontSize: 36, marginBottom: 12, opacity: .35 }}>🎨</div>
      <div style={{ fontSize: 14, fontWeight: 700, color: t.text2 || t.textSub, marginBottom: 8 }}>Aucun template</div>
      <div style={{ fontSize: 12, lineHeight: 1.6 }}>
        Les templates sont gérés depuis le dashboard GhostingDB.<br />
        Ajoute des templates dans le store <code style={{ background: t.bg, padding: '2px 6px', borderRadius: 4, fontSize: 11 }}>templates</code>.
      </div>
    </div>
  )

  return (
    <div>
      <div style={{ marginBottom: 14, fontSize: 12, color: t.textSub }}>
        {templates.length} template{templates.length !== 1 ? 's' : ''} disponible{templates.length !== 1 ? 's' : ''}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {templates.map(tpl => (
          <div key={tpl.recordId}
            onClick={() => { if (window.confirm(`Appliquer le template "${tpl.name}" ? Le CV actuel sera remplacé.`)) setCV(tpl.cv) }}
            style={{
              borderRadius: 10, overflow: 'hidden', cursor: 'pointer',
              border: `1.5px solid ${t.border}`, transition: 'all .15s',
              position: 'relative',
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = C.teal; e.currentTarget.style.boxShadow = `0 0 0 2px ${C.teal}25` }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = t.border; e.currentTarget.style.boxShadow = 'none' }}
          >
            {/* Miniature CVPreview */}
            <div style={{ height: 160, overflow: 'hidden', position: 'relative', background: '#fff' }}>
              <div style={{ transform: 'scale(0.2)', transformOrigin: 'top left', width: 500, height: 800, pointerEvents: 'none' }}>
                <CVPreview cv={tpl.cv} scale={1} />
              </div>
            </div>
            {/* Label */}
            <div style={{ padding: '8px 10px', background: t.bgCard, borderTop: `1px solid ${t.border}` }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: t.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tpl.name}</div>
            </div>
            {/* Hover overlay */}
            <div style={{ position: 'absolute', inset: 0, background: `${C.teal}10`, opacity: 0, transition: 'opacity .15s', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 9 }}
              onMouseEnter={e => { e.currentTarget.style.opacity = '1' }}
              onMouseLeave={e => { e.currentTarget.style.opacity = '0' }}
            >
              <div style={{ background: C.teal, color: '#fff', padding: '6px 14px', borderRadius: 20, fontSize: 11, fontWeight: 700 }}>Appliquer →</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
