import { useState } from 'react'
import { useTheme } from '../ThemeContext.jsx'
import { useGhosting } from '../GhostingContext.jsx'
import { C } from '../data.js'

function fmt(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })
}

// ─── Auth Panel ────────────────────────────────────────────────────────────────
function AuthPanel() {
  const { t } = useTheme()
  const { authStep, authError, loading, sendMagicLink, sendRecovery, loginWithCredential, autoCred, setAuthStep, setAuthError } = useGhosting()
  const [email, setEmail] = useState('')
  const [mode,  setMode]  = useState('login') // login | recover

  const submit = () => {
    if (!email.trim()) return
    if (mode === 'login') sendMagicLink(email.trim())
    else sendRecovery(email.trim())
  }

  // ── Email envoyé ──
  if (authStep === 'sent' || authStep === 'recoverySent') return (
    <div style={{ textAlign: 'center', padding: '24px 16px' }}>
      <div style={{ fontSize: 42, marginBottom: 12 }}>✉️</div>
      <div style={{ fontSize: 14, fontWeight: 700, color: t.text, marginBottom: 8 }}>
        {authStep === 'sent' ? 'Lien de connexion envoyé !' : 'Lien de récupération envoyé !'}
      </div>
      <div style={{ fontSize: 12, color: t.textSub, marginBottom: 16, lineHeight: 1.7 }}>
        Vérifie ta boîte mail <strong>{email}</strong>.<br />
        Le lien est valable <strong>15 minutes</strong>, usage unique.
      </div>
      <button onClick={() => { setAuthStep('idle'); setAuthError(null) }}
        style={{ background: t.bgHover, color: t.textSub, border: 'none', borderRadius: 8, padding: '8px 18px', fontSize: 12, cursor: 'pointer' }}>
        ← Retour
      </button>
    </div>
  )

  return (
    <div style={{ padding: '4px 0' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
        <div style={{ fontSize: 30 }}>👻</div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: t.text }}>Sauvegardes Cloud</div>
          <div style={{ fontSize: 11, color: t.textSub }}>TelegraphDB · Magic link · AES-256</div>
        </div>
      </div>

      {/* Google Password Manager — credential détecté */}
      {autoCred && (
        <div style={{ marginBottom: 14, padding: '11px 13px', borderRadius: 10, background: `${C.teal}12`, border: `1.5px solid ${C.teal}`, display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: C.teal, marginBottom: 2 }}>Compte sauvegardé</div>
            <div style={{ fontSize: 11, color: t.textSub }}>{autoCred.email}</div>
          </div>
          <button onClick={() => loginWithCredential(autoCred)} disabled={loading}
            style={{ padding: '6px 14px', borderRadius: 7, border: 'none', background: C.teal, color: '#fff', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>
            {loading ? '…' : 'Utiliser'}
          </button>
        </div>
      )}

      {/* Mode toggle */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
        {['login', 'recover'].map(m => (
          <button key={m} onClick={() => setMode(m)}
            style={{ flex: 1, padding: '7px', borderRadius: 8, border: `1.5px solid ${mode === m ? C.teal : t.border}`, background: mode === m ? `${C.teal}15` : 'transparent', color: mode === m ? C.teal : t.textSub, fontSize: 12, fontWeight: mode === m ? 700 : 400, cursor: 'pointer' }}>
            {m === 'login' ? '✉️ Connexion' : '🔑 Récupération'}
          </button>
        ))}
      </div>

      {/* Email */}
      <div style={{ marginBottom: 12 }}>
        <label style={{ fontSize: 11, color: t.textSub, display: 'block', marginBottom: 4 }}>Adresse email</label>
        <input type="email" value={email} onChange={e => setEmail(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && submit()}
          placeholder="toi@exemple.com"
          style={{ width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: 8, fontSize: 13, border: `1.5px solid ${t.border}`, background: t.bgCard, color: t.text, outline: 'none' }} />
      </div>

      {/* Erreur */}
      {authError && (
        <div style={{ background: '#fee', border: '1px solid #f88', borderRadius: 8, padding: '8px 12px', marginBottom: 12, fontSize: 12, color: '#c00' }}>
          ❌ {authError}
        </div>
      )}

      {/* Submit */}
      <button onClick={submit} disabled={loading || !email.trim()}
        style={{ width: '100%', background: loading ? t.border : C.teal, color: '#fff', border: 'none', borderRadius: 8, padding: '10px', fontSize: 13, fontWeight: 700, cursor: loading ? 'default' : 'pointer', marginBottom: 12 }}>
        {loading ? '⏳ Envoi…' : mode === 'login' ? '→ Recevoir un lien de connexion' : '→ Récupérer mon compte'}
      </button>

      {/* Info */}
      <div style={{ padding: '10px 12px', borderRadius: 9, background: t.bgHover, border: `1px solid ${t.border}`, fontSize: 11, color: t.textSub, lineHeight: 1.6 }}>
        👻 Aucun mot de passe. Un email suffit. Données chiffrées <strong>AES-256-GCM</strong> avant envoi.
      </div>
    </div>
  )
}

// ─── Saves list ────────────────────────────────────────────────────────────────
function SavesList({ cv, setCV }) {
  const { t } = useTheme()
  const { session, cloudSaves, loading, cloudError, cloudSave, cloudLoad, cloudDelete, logout, refreshCloud } = useGhosting()
  const [confirmDel,  setConfirmDel]  = useState(null)
  const [saving,      setSaving]      = useState(false)
  const [loadingPath, setLoadingPath] = useState(null)

  const handleSave = async () => {
    setSaving(true)
    try { await cloudSave(cv) } catch {}
    finally { setSaving(false) }
  }

  const handleLoad = async (path) => {
    setLoadingPath(path)
    try { const data = await cloudLoad(path); if (data) setCV(data) } catch {}
    finally { setLoadingPath(null) }
  }

  const handleDelete = async (path) => {
    try { await cloudDelete(path) } catch {}
    finally { setConfirmDel(null) }
  }

  const card = { borderRadius: 10, border: `1px solid ${t.border}`, padding: '11px 13px', marginBottom: 8, background: t.bgCard, display: 'flex', alignItems: 'center', gap: 10 }

  return (
    <div>
      {/* Header user */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, paddingBottom: 10, borderBottom: `1px solid ${t.border}` }}>
        <div style={{ fontSize: 12, color: t.textSub }}>👻 <strong style={{ color: t.text }}>{session.email}</strong></div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button onClick={refreshCloud} title="Rafraîchir"
            style={{ background: t.bgHover, border: 'none', borderRadius: 6, padding: '5px 9px', fontSize: 13, cursor: 'pointer', color: t.textSub }}>↻</button>
          <button onClick={logout}
            style={{ background: '#fee', border: 'none', borderRadius: 6, padding: '5px 10px', fontSize: 11, cursor: 'pointer', color: '#c00' }}>Déconnexion</button>
        </div>
      </div>

      {/* Save button */}
      <button onClick={handleSave} disabled={loading || saving}
        style={{ width: '100%', marginBottom: 14, background: saving ? t.border : C.teal, color: '#fff', border: 'none', borderRadius: 8, padding: '10px', fontSize: 13, fontWeight: 700, cursor: saving ? 'default' : 'pointer' }}>
        {saving ? '⏳ Sauvegarde…' : '☁️ Sauvegarder le CV actuel'}
      </button>

      {/* Error */}
      {cloudError && (
        <div style={{ background: '#fee', border: '1px solid #f88', borderRadius: 8, padding: '9px 12px', marginBottom: 12, fontSize: 12, color: '#c00' }}>❌ {cloudError}</div>
      )}

      {/* Loading */}
      {loading && !saving && (
        <div style={{ textAlign: 'center', color: t.textSub, fontSize: 12, padding: '12px 0' }}>⏳ Chargement…</div>
      )}

      {/* Empty */}
      {!loading && cloudSaves.length === 0 && (
        <div style={{ textAlign: 'center', color: t.textSub, fontSize: 12, padding: '20px 0', fontStyle: 'italic' }}>Aucune sauvegarde cloud.</div>
      )}

      {/* List */}
      {cloudSaves.map(save => {
        if (confirmDel === save.path) return (
          <div key={save.path} style={{ ...card, flexDirection: 'column', alignItems: 'stretch', background: '#fee', border: '1.5px solid #f88' }}>
            <div style={{ fontSize: 12, color: '#c00', marginBottom: 8 }}>Supprimer « {save.name} » ?</div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button onClick={() => handleDelete(save.path)} style={{ background: '#c00', color: '#fff', border: 'none', borderRadius: 7, padding: '6px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer', flex: 1 }}>✕ Supprimer</button>
              <button onClick={() => setConfirmDel(null)} style={{ background: t.bgHover, color: t.text, border: 'none', borderRadius: 7, padding: '6px 12px', fontSize: 12, cursor: 'pointer' }}>Annuler</button>
            </div>
          </div>
        )

        return (
          <div key={save.path} style={card}>
            <div style={{ width: 30, height: 30, borderRadius: 8, flexShrink: 0, background: `${C.teal}20`, color: C.teal, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>☁️</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: t.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{save.name}</div>
              <div style={{ fontSize: 10, color: t.textSub, marginTop: 2 }}>{fmt(save.savedAt)}</div>
            </div>
            <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
              <button onClick={() => handleLoad(save.path)} disabled={loadingPath === save.path}
                style={{ background: `${C.orangeDark}18`, color: C.orangeDark, border: 'none', borderRadius: 6, padding: '5px 10px', fontSize: 13, cursor: 'pointer' }} title="Charger">
                {loadingPath === save.path ? '⏳' : '↩'}
              </button>
              <button onClick={() => setConfirmDel(save.path)}
                style={{ background: '#fee', color: '#c00', border: 'none', borderRadius: 6, padding: '5px 10px', fontSize: 13, cursor: 'pointer' }} title="Supprimer">✕</button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ─── Export ────────────────────────────────────────────────────────────────────
export default function CloudPanel({ cv, setCV }) {
  const { session } = useGhosting()
  return session ? <SavesList cv={cv} setCV={setCV} /> : <AuthPanel />
}
