import { useState } from 'react'
import { useTheme } from '../ThemeContext.jsx'
import { useGhosting } from '../GhostingContext.jsx'
import { C } from '../data.js'

function fmt(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit', month: '2-digit', year: '2-digit',
    hour: '2-digit', minute: '2-digit',
  })
}

// ─── Auth Panel ───────────────────────────────────────────────────────────────
function AuthPanel() {
  const { t } = useTheme()
  const { authStep, authError, requestMagicLink, requestRecovery, setAuthStep, setAuthError } = useGhosting()
  const [email, setEmail] = useState('')
  const [mode,  setMode]  = useState('login') // login | recover

  const submit = async () => {
    if (!email.trim()) return
    if (mode === 'login') await requestMagicLink(email.trim())
    else await requestRecovery(email.trim())
  }

  if (authStep === 'sent') return (
    <div style={{ textAlign: 'center', padding: '24px 16px' }}>
      <div style={{ fontSize: 36, marginBottom: 12 }}>📬</div>
      <div style={{ fontSize: 14, fontWeight: 700, color: t.text, marginBottom: 6 }}>Lien envoyé !</div>
      <div style={{ fontSize: 12, color: t.textSub, marginBottom: 16 }}>
        Vérifie ta boîte mail <strong>{email}</strong>.<br />
        Le lien est valide <strong>15 minutes</strong>.
      </div>
      <button
        onClick={() => { setAuthStep('idle'); setAuthError(null) }}
        style={{ background: t.bgHover, color: t.textSub, border: 'none', borderRadius: 8, padding: '8px 18px', fontSize: 12, cursor: 'pointer' }}>
        ← Retour
      </button>
    </div>
  )

  return (
    <div style={{ padding: '4px 0' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <div style={{ fontSize: 28 }}>👻</div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: t.text }}>Sauvegardes Cloud</div>
          <div style={{ fontSize: 11, color: t.textSub }}>Chiffré · Décentralisé · Sans mot de passe</div>
        </div>
      </div>

      {/* Email input */}
      <div style={{ marginBottom: 10 }}>
        <label style={{ fontSize: 11, color: t.textSub, display: 'block', marginBottom: 4 }}>Adresse email</label>
        <input
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && submit()}
          placeholder="toi@exemple.com"
          style={{
            width: '100%', boxSizing: 'border-box',
            padding: '9px 12px', borderRadius: 8, fontSize: 13,
            border: `1.5px solid ${t.border}`, background: t.bgCard,
            color: t.text, outline: 'none',
          }}
        />
      </div>

      {/* Error */}
      {authError && (
        <div style={{ background: '#fee', border: '1px solid #f88', borderRadius: 8, padding: '8px 12px', marginBottom: 10, fontSize: 12, color: '#c00' }}>
          ❌ {authError}
        </div>
      )}

      {/* Submit */}
      <button
        onClick={submit}
        disabled={authStep === 'sending' || !email.trim()}
        style={{
          width: '100%', background: authStep === 'sending' ? t.border : C.teal,
          color: '#fff', border: 'none', borderRadius: 8,
          padding: '10px', fontSize: 13, fontWeight: 700,
          cursor: authStep === 'sending' ? 'default' : 'pointer', marginBottom: 10,
        }}>
        {authStep === 'sending' ? '⏳ Envoi…' : mode === 'login' ? '✉️ Recevoir un lien de connexion' : '🔑 Récupérer ma session'}
      </button>

      {/* Toggle mode */}
      <div style={{ textAlign: 'center', fontSize: 11, color: t.textSub }}>
        {mode === 'login' ? (
          <>
            Déjà un compte mais pas de lien ?{' '}
            <button onClick={() => setMode('recover')} style={{ background: 'none', border: 'none', color: C.teal, fontSize: 11, cursor: 'pointer', textDecoration: 'underline' }}>
              Récupérer ma session
            </button>
          </>
        ) : (
          <button onClick={() => setMode('login')} style={{ background: 'none', border: 'none', color: C.teal, fontSize: 11, cursor: 'pointer', textDecoration: 'underline' }}>
            ← Retour à la connexion
          </button>
        )}
      </div>

      {/* Info */}
      <div style={{ marginTop: 14, padding: '10px 12px', borderRadius: 9, background: t.bgHover, border: `1px solid ${t.border}`, fontSize: 11, color: t.textSub, lineHeight: 1.6 }}>
        👻 Aucun mot de passe. Un email suffit. Tes données sont <strong>chiffrées AES-256</strong> avant de quitter ton appareil.
      </div>
    </div>
  )
}

// ─── Saves list ───────────────────────────────────────────────────────────────
function SavesList({ cv, setCV }) {
  const { t } = useTheme()
  const { session, cloudSaves, loading, cloudError, cloudSave, cloudLoad, cloudDelete, logout, refreshCloud } = useGhosting()
  const [confirmDel, setConfirmDel] = useState(null)
  const [savingIdx,  setSavingIdx]  = useState(false)
  const [loadingPath, setLoadingPath] = useState(null)

  const handleSave = async () => {
    setSavingIdx(true)
    try { await cloudSave(cv) }
    catch { /* error shown via cloudError */ }
    finally { setSavingIdx(false) }
  }

  const handleLoad = async (path) => {
    setLoadingPath(path)
    try {
      const cvData = await cloudLoad(path)
      setCV(cvData)
    } catch { /* error shown via cloudError */ }
    finally { setLoadingPath(null) }
  }

  const handleDelete = async (path) => {
    try { await cloudDelete(path) }
    catch { /* error shown via cloudError */ }
    finally { setConfirmDel(null) }
  }

  const card = {
    borderRadius: 10, border: `1px solid ${t.border}`,
    padding: '11px 13px', marginBottom: 8,
    background: t.bgCard, display: 'flex', alignItems: 'center', gap: 10,
  }

  return (
    <div>
      {/* Header user */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, paddingBottom: 10, borderBottom: `1px solid ${t.border}` }}>
        <div style={{ fontSize: 12, color: t.textSub }}>
          👻 <strong style={{ color: t.text }}>{session.email}</strong>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button onClick={refreshCloud} title="Rafraîchir" style={{ background: t.bgHover, border: 'none', borderRadius: 6, padding: '5px 9px', fontSize: 13, cursor: 'pointer', color: t.textSub }}>
            ↻
          </button>
          <button onClick={logout} style={{ background: '#fee', border: 'none', borderRadius: 6, padding: '5px 10px', fontSize: 11, cursor: 'pointer', color: '#c00' }}>
            Déconnexion
          </button>
        </div>
      </div>

      {/* Save current CV */}
      <button
        onClick={handleSave}
        disabled={loading || savingIdx}
        style={{
          width: '100%', marginBottom: 14,
          background: savingIdx ? t.border : C.teal, color: '#fff',
          border: 'none', borderRadius: 8, padding: '10px',
          fontSize: 13, fontWeight: 700,
          cursor: savingIdx ? 'default' : 'pointer',
        }}>
        {savingIdx ? '⏳ Sauvegarde…' : '☁️ Sauvegarder le CV actuel'}
      </button>

      {/* Error */}
      {cloudError && (
        <div style={{ background: '#fee', border: '1px solid #f88', borderRadius: 8, padding: '9px 12px', marginBottom: 12, fontSize: 12, color: '#c00' }}>
          ❌ {cloudError}
        </div>
      )}

      {/* Loading */}
      {loading && !savingIdx && (
        <div style={{ textAlign: 'center', color: t.textSub, fontSize: 12, padding: '12px 0' }}>⏳ Chargement…</div>
      )}

      {/* Empty */}
      {!loading && cloudSaves.length === 0 && (
        <div style={{ textAlign: 'center', color: t.textSub, fontSize: 12, padding: '20px 0', fontStyle: 'italic' }}>
          Aucune sauvegarde cloud pour l'instant.
        </div>
      )}

      {/* Saves list */}
      {cloudSaves.map((save) => {
        if (confirmDel === save.path) return (
          <div key={save.path} style={{ ...card, flexDirection: 'column', alignItems: 'stretch', background: '#fee', border: '1.5px solid #f88' }}>
            <div style={{ fontSize: 12, color: '#c00', marginBottom: 8 }}>Supprimer « {save.name} » ?</div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button onClick={() => handleDelete(save.path)} style={{ background: '#c00', color: '#fff', border: 'none', borderRadius: 7, padding: '6px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer', flex: 1 }}>
                ✕ Supprimer
              </button>
              <button onClick={() => setConfirmDel(null)} style={{ background: t.bgHover, color: t.text, border: 'none', borderRadius: 7, padding: '6px 12px', fontSize: 12, cursor: 'pointer' }}>
                Annuler
              </button>
            </div>
          </div>
        )

        return (
          <div key={save.path} style={card}>
            <div style={{ width: 30, height: 30, borderRadius: 8, flexShrink: 0, background: `${C.teal}20`, color: C.teal, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>
              ☁️
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: t.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {save.name}
              </div>
              <div style={{ fontSize: 10, color: t.textSub, marginTop: 2 }}>
                {fmt(save.savedAt)}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
              <button
                onClick={() => handleLoad(save.path)}
                disabled={loadingPath === save.path}
                style={{ background: `${C.orangeDark}18`, color: C.orangeDark, border: 'none', borderRadius: 6, padding: '5px 10px', fontSize: 13, cursor: 'pointer' }}
                title="Charger dans l'éditeur">
                {loadingPath === save.path ? '⏳' : '↩'}
              </button>
              <button onClick={() => setConfirmDel(save.path)} style={{ background: '#fee', color: '#c00', border: 'none', borderRadius: 6, padding: '5px 10px', fontSize: 13, cursor: 'pointer' }} title="Supprimer">
                ✕
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ─── Main export ─────────────────────────────────────────────────────────────
export default function CloudPanel({ cv, setCV }) {
  const { session } = useGhosting()
  return session ? <SavesList cv={cv} setCV={setCV} /> : <AuthPanel />
}
