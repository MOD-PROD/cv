/**
 * CloudPanel — CV Editor · GhostingDB
 * Fiche session : nom, date, nb saves · Éditer · Supprimer · PDF
 */
import { useTheme } from '../ThemeContext.jsx'
import { useGhosting } from '../GhostingContext.jsx'
import { C } from '../data.js'
import { printCV } from '../utils/printCV.js'
import { useState } from 'react'

function fmt(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

function StatusDot({ online }) {
  return (
    <span style={{
      width: 7, height: 7, borderRadius: '50%', display: 'inline-block', flexShrink: 0,
      background: online ? '#4ade80' : '#555',
      boxShadow: online ? '0 0 0 3px #4ade8025' : 'none',
    }} />
  )
}

function Btn({ children, onClick, disabled, variant = 'primary', style = {}, title }) {
  const { t } = useTheme()
  const V = {
    primary: { bg: `linear-gradient(135deg,${C.teal},#379e91)`, color: '#fff',    border: 'none' },
    ghost:   { bg: 'transparent',                               color: t.textSub, border: `1px solid ${t.border}` },
    danger:  { bg: 'rgba(220,50,50,.08)',                       color: '#e05555', border: '1px solid rgba(220,50,50,.22)' },
    accent:  { bg: `${C.teal}15`,                               color: C.teal,    border: `1px solid ${C.teal}30` },
  }
  const v = V[variant] || V.primary
  return (
    <button onClick={onClick} disabled={disabled} title={title} style={{
      flex: 1, padding: '9px 12px', borderRadius: 9,
      border: v.border, background: v.bg, color: v.color,
      fontSize: 12, fontWeight: 600,
      cursor: disabled ? 'not-allowed' : 'pointer',
      opacity: disabled ? .5 : 1, transition: 'opacity .15s',
      whiteSpace: 'nowrap', fontFamily: 'inherit',
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
      ...style,
    }}>{children}</button>
  )
}

// ── Save status badge ─────────────────────────────────────────
export function SaveStatusBadge() {
  const { saveStatus, session } = useGhosting()
  if (!session) return null
  const states = {
    idle:    null,
    pending: { icon: '○', label: 'Unsaved…',    color: '#888' },
    saving:  { icon: '⏳', label: 'Saving…',     color: '#e0b84a' },
    saved:   { icon: '✓',  label: 'Saved',       color: '#4ade80' },
    error:   { icon: '✕',  label: 'Save failed', color: '#e05555' },
  }
  const s = states[saveStatus]
  if (!s) return null
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 5,
      fontSize: 11, color: s.color, fontWeight: 600,
      padding: '4px 10px', borderRadius: 20,
      background: s.color + '15', border: `1px solid ${s.color}30`,
      transition: 'all .3s',
    }}>
      <span>{s.icon}</span><span>{s.label}</span>
    </div>
  )
}

// ── Auth panel ────────────────────────────────────────────────
function AuthPanel() {
  const { t } = useTheme()
  const { authStep, authError, loading, sendMagicLink, sendRecovery, loginWithCredential, autoCred, setAuthStep, setAuthError } = useGhosting()
  const [email, setEmail] = useState('')
  const [mode,  setMode]  = useState('login')

  const submit = () => {
    if (!email.trim()) return
    mode === 'login' ? sendMagicLink(email.trim()) : sendRecovery(email.trim())
  }

  if (authStep === 'sent' || authStep === 'recoverySent') return (
    <div style={{ textAlign: 'center', padding: '28px 0' }}>
      <div style={{ fontSize: 44, marginBottom: 12 }}>✉️</div>
      <div style={{ fontSize: 14, fontWeight: 700, color: t.text, marginBottom: 8 }}>
        {authStep === 'sent' ? 'Lien envoyé !' : 'Lien de récupération envoyé !'}
      </div>
      <div style={{ fontSize: 12, color: t.textSub, lineHeight: 1.8, marginBottom: 20 }}>
        Vérifie <strong style={{ color: t.text }}>{email}</strong><br />
        Valide <strong>15 min</strong> · usage unique.
      </div>
      <Btn variant="ghost" onClick={() => { setAuthStep('idle'); setAuthError(null) }} style={{ flex: 'none', padding: '7px 16px' }}>← Retour</Btn>
    </div>
  )

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, flexShrink: 0, background: `${C.teal}14`, border: `1px solid ${C.teal}35`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>👻</div>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: t.text }}>GhostingDB Cloud</div>
          <div style={{ fontSize: 10, color: t.textSub }}>Sauvegarde auto · 10 versions · Sans mot de passe</div>
        </div>
      </div>

      {autoCred && (
        <div style={{ marginBottom: 14, padding: '10px 12px', borderRadius: 10, background: `${C.teal}0d`, border: `1.5px solid ${C.teal}35`, display: 'flex', alignItems: 'center', gap: 10 }}>
          <StatusDot online />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.teal }}>Session enregistrée</div>
            <div style={{ fontSize: 11, color: t.textSub }}>{autoCred.email}</div>
          </div>
          <Btn variant="accent" onClick={() => loginWithCredential(autoCred)} disabled={loading} style={{ flex: 'none', padding: '5px 12px', fontSize: 11 }}>
            {loading ? '…' : 'Reprendre →'}
          </Btn>
        </div>
      )}

      <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
        {[{ id: 'login', label: '✉️ Magic link' }, { id: 'recover', label: '🔑 Récupération' }].map(m => (
          <button key={m.id} onClick={() => setMode(m.id)} style={{
            flex: 1, padding: '7px', borderRadius: 8, fontFamily: 'inherit',
            border: `1.5px solid ${mode === m.id ? C.teal : t.border}`,
            background: mode === m.id ? `${C.teal}12` : 'transparent',
            color: mode === m.id ? C.teal : t.textSub,
            fontSize: 12, fontWeight: mode === m.id ? 700 : 400, cursor: 'pointer',
          }}>{m.label}</button>
        ))}
      </div>

      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 10, color: t.textSub, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '.08em' }}>Email</div>
        <input type="email" value={email} onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key === 'Enter' && submit()} placeholder="you@example.com"
          style={{ width: '100%', boxSizing: 'border-box', padding: '8px 11px', borderRadius: 8, border: `1px solid ${t.border}`, background: t.bgInput, color: t.text, fontSize: 12, outline: 'none', fontFamily: 'inherit' }} />
      </div>

      {authError && (
        <div style={{ padding: '8px 12px', borderRadius: 8, marginBottom: 10, background: 'rgba(220,50,50,.08)', border: '1px solid rgba(220,50,50,.28)', fontSize: 12, color: '#e05555' }}>
          ❌ {authError}
        </div>
      )}

      <button onClick={submit} disabled={loading || !email.trim()} style={{
        width: '100%', padding: '9px', borderRadius: 8, marginBottom: 12,
        background: `linear-gradient(135deg,${C.teal},#379e91)`, color: '#fff',
        border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer',
        opacity: loading || !email.trim() ? .5 : 1, fontFamily: 'inherit',
      }}>
        {loading ? '⏳ Envoi…' : mode === 'login' ? '→ Envoyer le lien de connexion' : '→ Envoyer le lien de récupération'}
      </button>

      <div style={{ padding: '9px 11px', borderRadius: 9, background: t.bgHover, border: `1px solid ${t.border}`, fontSize: 11, color: t.textSub, lineHeight: 1.6 }}>
        👻 Aucun mot de passe requis. Une fois connecté, le CV se sauvegarde automatiquement toutes les 2 secondes. Jusqu'à <strong>10 versions</strong> conservées.
      </div>
    </div>
  )
}

// ── Session card ──────────────────────────────────────────────
function SessionCard({ cv, setCV }) {
  const { t } = useTheme()
  const { session, saves, saveStatus, logout, cloudDelete } = useGhosting()
  const [confirmDelete, setConfirmDelete] = useState(false)

  const lastSave = saves[0] || null
  const name = [cv.prenom, cv.nom].filter(Boolean).join(' ') || 'CV sans nom'

  const handleDeleteAll = async () => {
    for (const s of saves) {
      try { await cloudDelete(s.recordId) } catch {}
    }
    setConfirmDelete(false)
  }

  const statusInfo = {
    idle:    { icon: '●', label: 'Sauvegarde auto active',  color: '#4ade80' },
    pending: { icon: '○', label: 'Modifications non sauvegardées…', color: '#888' },
    saving:  { icon: '⏳', label: 'Sauvegarde en cours…',   color: '#e0b84a' },
    saved:   { icon: '✓',  label: 'Sauvegardé',             color: '#4ade80' },
    error:   { icon: '✕',  label: 'Échec de la sauvegarde', color: '#e05555' },
  }[saveStatus] || { icon: '●', label: 'Sauvegarde auto active', color: '#4ade80' }

  return (
    <div>
      {/* User bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18, paddingBottom: 14, borderBottom: `1px solid ${t.border}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <StatusDot online />
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: t.text }}>{session.email}</div>
            <div style={{ fontSize: 10, color: t.textSub }}>GhostingDB · connecté</div>
          </div>
        </div>
        <button onClick={logout} style={{ fontSize: 11, color: '#e05555', background: 'rgba(220,50,50,.08)', border: '1px solid rgba(220,50,50,.2)', borderRadius: 7, padding: '4px 10px', cursor: 'pointer', fontFamily: 'inherit' }}>
          Déconnecter
        </button>
      </div>

      {/* CV info card */}
      <div style={{ padding: '16px 18px', borderRadius: 12, background: t.bgCard, border: `1px solid ${t.border}`, marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 14 }}>
          <div style={{ width: 42, height: 42, borderRadius: 10, background: `${C.teal}14`, border: `1px solid ${C.teal}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>📄</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: t.text, marginBottom: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</div>
            <div style={{ fontSize: 11, color: t.textSub, marginBottom: 2 }}>
              <strong style={{ color: t.text }}>{saves.length}</strong> version{saves.length !== 1 ? 's' : ''} sauvegardée{saves.length !== 1 ? 's' : ''}
            </div>
            {lastSave && (
              <div style={{ fontSize: 10, color: t.textSub }}>
                Dernière save : {fmt(lastSave.savedAt)}
              </div>
            )}
            {!lastSave && (
              <div style={{ fontSize: 10, color: t.textSub, fontStyle: 'italic' }}>
                Aucune sauvegarde encore — modifie le CV pour déclencher l'autosave
              </div>
            )}
          </div>
        </div>

        {/* Autosave status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '7px 10px', borderRadius: 8, background: statusInfo.color + '10', border: `1px solid ${statusInfo.color}25` }}>
          <span style={{ color: statusInfo.color, fontSize: 12 }}>{statusInfo.icon}</span>
          <span style={{ fontSize: 11, color: statusInfo.color, fontWeight: 600 }}>{statusInfo.label}</span>
        </div>
      </div>

      {/* Actions */}
      {!confirmDelete ? (
        <div style={{ display: 'flex', gap: 8 }}>
          <Btn variant="accent" onClick={() => setCV({ ...cv })} title="Recharger le CV en cours">
            ✏️ Éditer
          </Btn>
          <Btn variant="primary" onClick={() => printCV(cv)} title="Télécharger en PDF">
            🖨️ PDF
          </Btn>
          <Btn variant="danger" onClick={() => setConfirmDelete(true)} title="Supprimer toutes les sauvegardes">
            🗑
          </Btn>
        </div>
      ) : (
        <div style={{ padding: '12px 14px', borderRadius: 10, background: 'rgba(220,50,50,.07)', border: '1px solid rgba(220,50,50,.25)' }}>
          <div style={{ fontSize: 12, color: '#e05555', marginBottom: 10, fontWeight: 600 }}>
            Supprimer les {saves.length} version{saves.length !== 1 ? 's' : ''} cloud ?
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Btn variant="danger" onClick={handleDeleteAll}>🗑 Supprimer tout</Btn>
            <Btn variant="ghost" onClick={() => setConfirmDelete(false)}>Annuler</Btn>
          </div>
        </div>
      )}

      {/* History hint */}
      {saves.length > 0 && (
        <div style={{ marginTop: 16, padding: '9px 12px', borderRadius: 9, background: t.bgHover, border: `1px solid ${t.border}`, fontSize: 11, color: t.textSub, lineHeight: 1.6 }}>
          💡 Utilise les flèches <strong style={{ color: t.text }}>← →</strong> dans l'aperçu pour naviguer entre les {saves.length} version{saves.length !== 1 ? 's' : ''} sauvegardée{saves.length !== 1 ? 's' : ''}.
        </div>
      )}
    </div>
  )
}

// ── Export ────────────────────────────────────────────────────
export default function CloudPanel({ cv, setCV }) {
  const { session } = useGhosting()
  return session ? <SessionCard cv={cv} setCV={setCV} /> : <AuthPanel />
}
