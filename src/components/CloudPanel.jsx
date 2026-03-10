/**
 * CloudPanel — CV Editor · GhostingDB cloud saves
 * Simple, focused, no clutter.
 */
import { useState } from 'react'
import { useTheme } from '../ThemeContext.jsx'
import { useGhosting } from '../GhostingContext.jsx'
import { C } from '../data.js'

// ─── Helpers ───────────────────────────────────────────────────────────────────
function fmt(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit', month: '2-digit', year: '2-digit',
    hour: '2-digit', minute: '2-digit',
  })
}

// ─── Micro components ──────────────────────────────────────────────────────────
function StatusDot({ online }) {
  return (
    <span style={{
      width: 7, height: 7, borderRadius: '50%', display: 'inline-block', flexShrink: 0,
      background: online ? '#4ade80' : '#555',
      boxShadow: online ? '0 0 0 3px #4ade8025' : 'none',
    }} />
  )
}

function Btn({ children, onClick, disabled, variant = 'primary', small = false, style = {}, title }) {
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
      padding: small ? '5px 10px' : '8px 14px', borderRadius: 8,
      border: v.border, background: v.bg, color: v.color,
      fontSize: small ? 11 : 12, fontWeight: 600,
      cursor: disabled ? 'not-allowed' : 'pointer',
      opacity: disabled ? .5 : 1, transition: 'opacity .15s',
      whiteSpace: 'nowrap', fontFamily: 'inherit', ...style,
    }}>{children}</button>
  )
}

// ─── Auth Panel ────────────────────────────────────────────────────────────────
function AuthPanel() {
  const { t } = useTheme()
  const {
    authStep, authError, loading,
    sendMagicLink, sendRecovery,
    loginWithCredential, autoCred,
    setAuthStep, setAuthError,
  } = useGhosting()

  const [email, setEmail] = useState('')
  const [mode,  setMode]  = useState('login')

  const submit = () => {
    if (!email.trim()) return
    mode === 'login' ? sendMagicLink(email.trim()) : sendRecovery(email.trim())
  }

  // Email sent screen
  if (authStep === 'sent' || authStep === 'recoverySent') return (
    <div style={{ textAlign: 'center', padding: '28px 0' }}>
      <div style={{ fontSize: 44, marginBottom: 12 }}>✉️</div>
      <div style={{ fontSize: 14, fontWeight: 700, color: t.text, marginBottom: 8 }}>
        {authStep === 'sent' ? 'Link sent !' : 'Recovery link sent !'}
      </div>
      <div style={{ fontSize: 12, color: t.textSub, lineHeight: 1.8, marginBottom: 20 }}>
        Check <strong style={{ color: t.text }}>{email}</strong><br />
        Valid <strong>15 min</strong> · single use.
      </div>
      <Btn variant="ghost" onClick={() => { setAuthStep('idle'); setAuthError(null) }}>← Back</Btn>
    </div>
  )

  return (
    <div>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 10, flexShrink: 0,
          background: `${C.teal}14`, border: `1px solid ${C.teal}35`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
        }}>👻</div>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: t.text }}>GhostingDB Cloud</div>
          <div style={{ fontSize: 10, color: t.textSub }}>Saves your CV · Encrypted · No password</div>
        </div>
      </div>

      {/* Saved credential */}
      {autoCred && (
        <div style={{
          marginBottom: 14, padding: '10px 12px', borderRadius: 10,
          background: `${C.teal}0d`, border: `1.5px solid ${C.teal}35`,
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <StatusDot online />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.teal }}>Saved session</div>
            <div style={{ fontSize: 11, color: t.textSub }}>{autoCred.email}</div>
          </div>
          <Btn small onClick={() => loginWithCredential(autoCred)} disabled={loading}>
            {loading ? '…' : 'Resume →'}
          </Btn>
        </div>
      )}

      {/* Mode toggle */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
        {[
          { id: 'login',   label: '✉️ Magic link' },
          { id: 'recover', label: '🔑 Recovery' },
        ].map(m => (
          <button key={m.id} onClick={() => setMode(m.id)} style={{
            flex: 1, padding: '7px', borderRadius: 8, fontFamily: 'inherit',
            border: `1.5px solid ${mode === m.id ? C.teal : t.border}`,
            background: mode === m.id ? `${C.teal}12` : 'transparent',
            color: mode === m.id ? C.teal : t.textSub,
            fontSize: 12, fontWeight: mode === m.id ? 700 : 400, cursor: 'pointer',
          }}>{m.label}</button>
        ))}
      </div>

      {/* Email input */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 10, color: t.textSub, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '.08em' }}>
          Email
        </div>
        <input
          type="email" value={email}
          onChange={e => setEmail(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && submit()}
          placeholder="you@example.com"
          style={{
            width: '100%', boxSizing: 'border-box', padding: '8px 11px',
            borderRadius: 8, border: `1px solid ${t.border}`,
            background: t.bgInput, color: t.text, fontSize: 12,
            outline: 'none', fontFamily: 'inherit',
          }}
        />
      </div>

      {/* Error */}
      {authError && (
        <div style={{
          padding: '8px 12px', borderRadius: 8, marginBottom: 10,
          background: 'rgba(220,50,50,.08)', border: '1px solid rgba(220,50,50,.28)',
          fontSize: 12, color: '#e05555',
        }}>❌ {authError}</div>
      )}

      <Btn onClick={submit} disabled={loading || !email.trim()} style={{ width: '100%', marginBottom: 12 }}>
        {loading
          ? '⏳ Sending…'
          : mode === 'login' ? '→ Send login link' : '→ Send recovery link'}
      </Btn>

      <div style={{
        padding: '9px 11px', borderRadius: 9,
        background: t.bgHover, border: `1px solid ${t.border}`,
        fontSize: 11, color: t.textSub, lineHeight: 1.6,
      }}>
        👻 No password needed. A magic link is sent to your email.<br />
        Your CV is sealed <strong>AES-256-GCM</strong> before leaving this device.
      </div>
    </div>
  )
}

// ─── Saves list ────────────────────────────────────────────────────────────────
function SavesList({ cv, setCV }) {
  const { t } = useTheme()
  const { session, saves, loading, error, cloudSave, cloudLoad, cloudDelete, logout, refresh } = useGhosting()

  const [saving,     setSaving]     = useState(false)
  const [loadingId,  setLoadingId]  = useState(null)
  const [confirmId,  setConfirmId]  = useState(null)

  const handleSave = async () => {
    setSaving(true)
    try { await cloudSave(cv) } catch {}
    finally { setSaving(false) }
  }

  const handleLoad = async (recordId) => {
    setLoadingId(recordId)
    try { const data = await cloudLoad(recordId); if (data) setCV(data) } catch {}
    finally { setLoadingId(null) }
  }

  const handleDelete = async (recordId) => {
    try { await cloudDelete(recordId) } catch {}
    finally { setConfirmId(null) }
  }

  return (
    <div>
      {/* User bar */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: 16, paddingBottom: 12, borderBottom: `1px solid ${t.border}`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <StatusDot online />
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: t.text }}>{session.email}</div>
            <div style={{ fontSize: 10, color: t.textSub }}>GhostingDB · connected</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <Btn small variant="ghost" onClick={refresh} title="Refresh">↻</Btn>
          <Btn small variant="danger" onClick={logout}>Disconnect</Btn>
        </div>
      </div>

      {/* Save button */}
      <Btn onClick={handleSave} disabled={loading || saving} style={{ width: '100%', marginBottom: 14 }}>
        {saving ? '⏳ Saving…' : '☁️ Save current CV'}
      </Btn>

      {/* Error */}
      {error && (
        <div style={{
          padding: '8px 12px', borderRadius: 8, marginBottom: 10,
          background: 'rgba(220,50,50,.08)', border: '1px solid rgba(220,50,50,.25)',
          fontSize: 12, color: '#e05555',
        }}>❌ {error}</div>
      )}

      {/* Loading */}
      {loading && !saving && (
        <div style={{ textAlign: 'center', color: t.textSub, fontSize: 12, padding: '20px 0' }}>
          ⏳ Loading saves…
        </div>
      )}

      {/* Empty */}
      {!loading && saves.length === 0 && (
        <div style={{ textAlign: 'center', color: t.textSub, fontSize: 12, padding: '28px 0', fontStyle: 'italic' }}>
          No cloud saves yet.
        </div>
      )}

      {/* Saves list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {saves.map(save => {

          // Confirm delete
          if (confirmId === save.recordId) return (
            <div key={save.recordId} style={{
              padding: '11px 13px', borderRadius: 10,
              background: 'rgba(220,50,50,.06)', border: '1px solid rgba(220,50,50,.28)',
            }}>
              <div style={{ fontSize: 12, color: '#e05555', marginBottom: 8 }}>
                Delete «{save.name}» ?
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <Btn variant="danger" small onClick={() => handleDelete(save.recordId)} style={{ flex: 1 }}>
                  🗑 Delete
                </Btn>
                <Btn variant="ghost" small onClick={() => setConfirmId(null)}>Cancel</Btn>
              </div>
            </div>
          )

          // Normal row
          return (
            <div key={save.recordId} style={{
              padding: '10px 13px', borderRadius: 10,
              background: t.bgCard, border: `1px solid ${t.border}`,
              display: 'flex', alignItems: 'center', gap: 10,
            }}>
              <div style={{
                width: 30, height: 30, borderRadius: 8, flexShrink: 0,
                background: `${C.teal}14`, color: C.teal,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15,
              }}>☁️</div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: t.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {save.name}
                </div>
                <div style={{ fontSize: 10, color: t.textSub, marginTop: 1 }}>
                  {fmt(save.savedAt)}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                <Btn
                  small variant="accent"
                  onClick={() => handleLoad(save.recordId)}
                  disabled={loadingId === save.recordId}
                  title="Load this CV"
                >
                  {loadingId === save.recordId ? '⏳' : '↩'}
                </Btn>
                <Btn
                  small variant="danger"
                  onClick={() => setConfirmId(save.recordId)}
                  title="Delete"
                >✕</Btn>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Export ────────────────────────────────────────────────────────────────────
export default function CloudPanel({ cv, setCV }) {
  const { session } = useGhosting()
  return session ? <SavesList cv={cv} setCV={setCV} /> : <AuthPanel />
}
