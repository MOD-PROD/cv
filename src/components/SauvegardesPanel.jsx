/**
 * SauvegardesPanel — liste des snapshots (local ou cloud)
 * Invite à se connecter si pas de compte
 */
import { useState } from 'react'
import { useTheme } from '../ThemeContext.jsx'
import { useGhosting } from '../GhostingContext.jsx'
import { C } from '../data.js'

function fmt(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  const now = new Date()
  const diff = (now - d) / 1000
  if (diff < 60)    return 'à l\'instant'
  if (diff < 3600)  return `il y a ${Math.floor(diff / 60)} min`
  if (diff < 86400) return `il y a ${Math.floor(diff / 3600)}h`
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })
}

export default function SauvegardesPanel({ setCV, onOpenUserModal }) {
  const { t } = useTheme()
  const { session, saves, localSnaps, cloudSaves, cloudLoad, localLoad, cloudDelete, localDelete, saveStatus } = useGhosting()
  const [loadingId,  setLoadingId]  = useState(null)
  const [confirmId,  setConfirmId]  = useState(null)

  const isCloud = !!session

  const handleLoad = async (item) => {
    setLoadingId(item.recordId || item.id)
    try {
      const cv = item.recordId ? await cloudLoad(item.recordId) : localLoad(item.id)
      if (cv) setCV(cv)
    } catch {}
    finally { setLoadingId(null) }
  }

  const handleDelete = async (item) => {
    if (item.recordId) await cloudDelete(item.recordId)
    else localDelete(item.id)
    setConfirmId(null)
  }

  const statusInfo = {
    idle:    null,
    pending: { icon: '○', label: 'Modifications non sauvegardées…', color: '#888' },
    saving:  { icon: '⏳', label: 'Sauvegarde en cours…',            color: '#e0b84a' },
    saved:   { icon: '✓',  label: 'Sauvegardé',                      color: '#4ade80' },
    error:   { icon: '✕',  label: 'Échec de la sauvegarde',          color: '#e05555' },
  }[saveStatus]

  return (
    <div>
      {/* Status autosave */}
      {statusInfo && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '7px 11px', borderRadius: 8, marginBottom: 14, background: statusInfo.color + '12', border: `1px solid ${statusInfo.color}25`, fontSize: 11, color: statusInfo.color, fontWeight: 600 }}>
          <span>{statusInfo.icon}</span><span>{statusInfo.label}</span>
        </div>
      )}

      {/* Invite connexion */}
      {!session && (
        <div style={{ padding: '12px 14px', borderRadius: 11, marginBottom: 16, background: `${C.teal}0a`, border: `1px dashed ${C.teal}50`, display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 22 }}>☁️</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: t.text, marginBottom: 2 }}>Sauvegarde cloud</div>
            <div style={{ fontSize: 11, color: t.textSub, lineHeight: 1.5 }}>Connecte-toi pour synchroniser tes versions sur tous tes appareils.</div>
          </div>
          <button onClick={onOpenUserModal} style={{ padding: '6px 12px', borderRadius: 8, background: `linear-gradient(135deg,${C.teal},#379e91)`, color: '#fff', border: 'none', fontSize: 11, fontWeight: 700, cursor: 'pointer', flexShrink: 0, fontFamily: 'inherit' }}>
            Se connecter
          </button>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: t.text }}>
          {isCloud ? `${cloudSaves.length} version${cloudSaves.length !== 1 ? 's' : ''} cloud` : `${localSnaps.length} version${localSnaps.length !== 1 ? 's' : ''} locales`}
        </div>
        {!isCloud && localSnaps.length > 0 && (
          <div style={{ fontSize: 10, color: t.textSub, fontStyle: 'italic' }}>Stockées sur cet appareil</div>
        )}
      </div>

      {/* Empty */}
      {saves.length === 0 && (
        <div style={{ textAlign: 'center', padding: '32px 0', color: t.textSub, fontSize: 12, fontStyle: 'italic' }}>
          Aucune sauvegarde — modifie le CV pour déclencher l'autosave.
        </div>
      )}

      {/* List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {saves.map((save, i) => {
          const id = save.recordId || save.id
          if (confirmId === id) return (
            <div key={id} style={{ padding: '11px 13px', borderRadius: 10, background: 'rgba(220,50,50,.06)', border: '1px solid rgba(220,50,50,.28)' }}>
              <div style={{ fontSize: 12, color: '#e05555', marginBottom: 8 }}>Supprimer cette version ?</div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button onClick={() => handleDelete(save)} style={{ flex: 1, padding: '6px', borderRadius: 7, background: 'rgba(220,50,50,.12)', color: '#e05555', border: '1px solid rgba(220,50,50,.3)', cursor: 'pointer', fontSize: 11, fontWeight: 600, fontFamily: 'inherit' }}>🗑 Supprimer</button>
                <button onClick={() => setConfirmId(null)} style={{ padding: '6px 12px', borderRadius: 7, background: 'transparent', color: t.textSub, border: `1px solid ${t.border}`, cursor: 'pointer', fontSize: 11, fontFamily: 'inherit' }}>Annuler</button>
              </div>
            </div>
          )

          return (
            <div key={id} style={{
              padding: '10px 13px', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 10,
              background: i === 0 ? `${C.teal}08` : t.bgCard,
              border: `1px solid ${i === 0 ? C.teal + '35' : t.border}`,
            }}>
              <div style={{ width: 28, height: 28, borderRadius: 7, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, background: i === 0 ? `${C.teal}20` : t.bgHover || t.bg, color: i === 0 ? C.teal : t.textSub }}>
                {i === 0 ? '★' : `v${saves.length - i}`}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: i === 0 ? 700 : 500, color: t.text }}>{i === 0 ? 'Dernière version' : `Version ${saves.length - i}`}</div>
                <div style={{ fontSize: 10, color: t.textSub, marginTop: 1, display: 'flex', alignItems: 'center', gap: 5 }}>
                  {fmt(save.savedAt)}
                  {save.local && <span style={{ background: '#88888820', color: '#888', fontSize: 9, padding: '1px 5px', borderRadius: 4, fontWeight: 600 }}>LOCAL</span>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                <button onClick={() => handleLoad(save)} disabled={loadingId === id}
                  style={{ padding: '5px 10px', borderRadius: 7, background: `${C.teal}15`, color: C.teal, border: `1px solid ${C.teal}30`, cursor: 'pointer', fontSize: 11, fontWeight: 600, fontFamily: 'inherit' }}>
                  {loadingId === id ? '⏳' : '↩'}
                </button>
                <button onClick={() => setConfirmId(id)}
                  style={{ padding: '5px 8px', borderRadius: 7, background: 'rgba(220,50,50,.08)', color: '#e05555', border: '1px solid rgba(220,50,50,.2)', cursor: 'pointer', fontSize: 11, fontFamily: 'inherit' }}>✕</button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
