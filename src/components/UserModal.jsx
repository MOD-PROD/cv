/**
 * UserModal — modale connexion / profil utilisateur
 * Ouverte depuis le bouton "Utilisateur" dans le header
 */
import { useState } from 'react'
import { useTheme } from '../ThemeContext.jsx'
import { useGhosting } from '../GhostingContext.jsx'
import { C } from '../data.js'

function Btn({ children, onClick, disabled, variant = 'primary', style = {} }) {
  const { t } = useTheme()
  const V = {
    primary: { bg: `linear-gradient(135deg,${C.teal},#379e91)`, color: '#fff',    border: 'none' },
    ghost:   { bg: 'transparent',                               color: t.textSub, border: `1px solid ${t.border}` },
    danger:  { bg: 'rgba(220,50,50,.08)',                       color: '#e05555', border: '1px solid rgba(220,50,50,.22)' },
  }
  const v = V[variant] || V.primary
  return (
    <button onClick={onClick} disabled={disabled} style={{
      padding: '9px 16px', borderRadius: 9, border: v.border,
      background: v.bg, color: v.color, fontSize: 12, fontWeight: 600,
      cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? .5 : 1,
      fontFamily: 'inherit', transition: 'opacity .15s', whiteSpace: 'nowrap', ...style,
    }}>{children}</button>
  )
}

function StatusDot({ online }) {
  return <span style={{ width: 8, height: 8, borderRadius: '50%', display: 'inline-block', background: online ? '#4ade80' : '#666', boxShadow: online ? '0 0 0 3px #4ade8020' : 'none', flexShrink: 0 }} />
}

export default function UserModal({ onClose }) {
  const { t } = useTheme()
  const { session, autoCred, authStep, authError, loading, saves, cloudSaves, localSnaps, sendMagicLink, sendRecovery, loginWithCredential, logout, setAuthStep, setAuthError } = useGhosting()
  const [email, setEmail] = useState('')
  const [mode, setMode]   = useState('login')

  const submit = () => {
    if (!email.trim()) return
    mode === 'login' ? sendMagicLink(email.trim()) : sendRecovery(email.trim())
  }

  // ── Overlay click to close ────────────────────────────────────
  const handleOverlay = (e) => { if (e.target === e.currentTarget) onClose() }

  return (
    <div onClick={handleOverlay} style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)',
      backdropFilter: 'blur(4px)', zIndex: 200,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
    }}>
      <div style={{
        background: t.bgCard, border: `1px solid ${t.border}`, borderRadius: 16,
        width: '100%', maxWidth: 420, boxShadow: '0 24px 80px rgba(0,0,0,.5)',
        animation: 'slideUp .2s ease',
        overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{ padding: '18px 20px 14px', borderBottom: `1px solid ${t.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 9, background: `${C.teal}14`, border: `1px solid ${C.teal}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17 }}>👤</div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: t.text }}>{session ? session.email : 'Compte GhostingDB'}</div>
              <div style={{ fontSize: 10, color: t.textSub }}>{session ? 'Connecté · sauvegarde cloud active' : 'Connexion sans mot de passe'}</div>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'transparent', border: `1px solid ${t.border}`, color: t.textSub, borderRadius: 7, width: 28, height: 28, cursor: 'pointer', fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
        </div>

        <div style={{ padding: '18px 20px 20px' }}>
          {/* ── CONNECTED ── */}
          {session ? (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 14px', borderRadius: 10, background: `${C.teal}0d`, border: `1px solid ${C.teal}25`, marginBottom: 16 }}>
                <StatusDot online />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: C.teal }}>{session.email}</div>
                  <div style={{ fontSize: 10, color: t.textSub, marginTop: 2 }}>
                    {cloudSaves.length} version{cloudSaves.length !== 1 ? 's' : ''} cloud · {localSnaps.length} locale{localSnaps.length !== 1 ? 's' : ''}
                  </div>
                </div>
              </div>
              <Btn variant="danger" onClick={logout} style={{ width: '100%' }}>Se déconnecter</Btn>
            </div>

          /* ── SENT ── */
          ) : authStep === 'sent' || authStep === 'recoverySent' ? (
            <div style={{ textAlign: 'center', padding: '16px 0' }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>✉️</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: t.text, marginBottom: 8 }}>
                {authStep === 'sent' ? 'Lien envoyé !' : 'Lien de récupération envoyé !'}
              </div>
              <div style={{ fontSize: 12, color: t.textSub, lineHeight: 1.8, marginBottom: 20 }}>
                Vérifie <strong style={{ color: t.text }}>{email}</strong><br />Valide <strong>15 min</strong> · usage unique.
              </div>
              <Btn variant="ghost" onClick={() => { setAuthStep('idle'); setAuthError(null) }} style={{ margin: '0 auto' }}>← Retour</Btn>
            </div>

          /* ── LOGIN FORM ── */
          ) : (
            <div>
              {autoCred && (
                <div style={{ marginBottom: 14, padding: '10px 12px', borderRadius: 10, background: `${C.teal}0d`, border: `1.5px solid ${C.teal}35`, display: 'flex', alignItems: 'center', gap: 10 }}>
                  <StatusDot online />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: C.teal }}>Session enregistrée</div>
                    <div style={{ fontSize: 11, color: t.textSub }}>{autoCred.email}</div>
                  </div>
                  <Btn onClick={() => loginWithCredential(autoCred)} disabled={loading} style={{ padding: '5px 12px', fontSize: 11 }}>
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
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key === 'Enter' && submit()} placeholder="you@example.com" autoFocus
                  style={{ width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: 8, border: `1px solid ${t.border}`, background: t.bgInput || t.bg, color: t.text, fontSize: 12, outline: 'none', fontFamily: 'inherit' }} />
              </div>

              {authError && (
                <div style={{ padding: '8px 12px', borderRadius: 8, marginBottom: 10, background: 'rgba(220,50,50,.08)', border: '1px solid rgba(220,50,50,.28)', fontSize: 12, color: '#e05555' }}>
                  ❌ {authError}
                </div>
              )}

              <button onClick={submit} disabled={loading || !email.trim()} style={{
                width: '100%', padding: '10px', borderRadius: 9, marginBottom: 14,
                background: `linear-gradient(135deg,${C.teal},#379e91)`, color: '#fff',
                border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer',
                opacity: loading || !email.trim() ? .5 : 1, fontFamily: 'inherit',
              }}>
                {loading ? '⏳ Envoi…' : mode === 'login' ? '→ Envoyer le lien de connexion' : '→ Envoyer le lien de récupération'}
              </button>

              <div style={{ padding: '9px 12px', borderRadius: 9, background: t.bgHover || t.bg, border: `1px solid ${t.border}`, fontSize: 11, color: t.textSub, lineHeight: 1.7 }}>
                👻 Aucun mot de passe. Une fois connecté, le CV se sauvegarde automatiquement (10 versions max).<br />
                <strong style={{ color: t.text2 || t.text }}>Tes modifications locales seront synchronisées.</strong>
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`@keyframes slideUp { from { opacity:0; transform:translateY(14px) } to { opacity:1; transform:translateY(0) } }`}</style>
    </div>
  )
}
