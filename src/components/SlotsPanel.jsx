import { useState } from 'react'
import { useTheme } from '../ThemeContext.jsx'
import { C } from '../data.js'

function fmt(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit', month: '2-digit', year: '2-digit',
    hour: '2-digit', minute: '2-digit',
  })
}

export default function SlotsPanel({
  slots, saveToSlot, loadFromSlot, deleteSlot,
  importFromPDF, importError, setImportError, importing,
  storageError, setStorageError,
}) {
  const { t } = useTheme()
  const [confirmSave, setConfirmSave] = useState(null)
  const [confirmDel,  setConfirmDel]  = useState(null)

  const card = {
    borderRadius: 10,
    border: `1px solid ${t.border}`,
    padding: '12px 14px',
    marginBottom: 8,
    background: t.bgCard,
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  }

  const iconBtn = (bg, color, title) => ({
    background: bg, color, border: 'none', borderRadius: 6,
    padding: '5px 10px', fontSize: 13, cursor: 'pointer',
    flexShrink: 0, title,
  })

  return (
    <div>
      {/* Import from PDF */}
      <div style={{
        background: `${C.teal}12`, border: `1.5px dashed ${C.teal}`,
        borderRadius: 10, padding: '12px 14px', marginBottom: 16,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
      }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: t.text, marginBottom: 3 }}>
            📥 Ouvrir un PDF CV Editor
          </div>
          <div style={{ fontSize: 11, color: t.textSub }}>
            Le PDF s'ouvre directement dans l'éditeur pour modification.
          </div>
        </div>
        <button
          onClick={importFromPDF}
          disabled={importing}
          style={{ background: importing ? t.border : C.teal, color: '#fff', border: 'none', borderRadius: 8, padding: '8px 16px', fontSize: 13, fontWeight: 700, cursor: importing ? 'default' : 'pointer', whiteSpace: 'nowrap', flexShrink: 0 }}
        >
          {importing ? '⏳ Lecture…' : 'Ouvrir PDF'}
        </button>
      </div>

      {/* Storage error */}
      {storageError && (
        <div style={{ background: '#fee', border: '1px solid #f88', borderRadius: 8, padding: '10px 14px', marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: '#c00' }}>⚠️ {storageError}</span>
          <button onClick={() => setStorageError(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#c00', fontSize: 16 }}>×</button>
        </div>
      )}

      {/* Import error */}
      {importError && (
        <div style={{ background: '#fee', border: '1px solid #f88', borderRadius: 8, padding: '10px 14px', marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: '#c00' }}>❌ {importError}</span>
          <button onClick={() => setImportError(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#c00', fontSize: 16 }}>×</button>
        </div>
      )}

      {/* 5 slots */}
      {slots.map((slot, idx) => {

        // ── Confirm save ──
        if (confirmSave === idx) return (
          <div key={idx} style={{ ...card, flexDirection: 'column', alignItems: 'stretch', background: `${C.teal}10`, border: `1.5px solid ${C.teal}` }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.teal, marginBottom: 8 }}>
              💾 Écraser la sauvegarde {idx + 1} avec le CV actuel ?
            </div>
            <div style={{ fontSize: 11, color: t.textSub, marginBottom: 10 }}>
              La sauvegarde sera nommée d'après le nom et prénom saisis dans l'éditeur.
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button onClick={() => { saveToSlot(idx); setConfirmSave(null) }}
                style={{ background: C.teal, color: '#fff', border: 'none', borderRadius: 7, padding: '7px 16px', fontSize: 13, fontWeight: 700, cursor: 'pointer', flex: 1 }}>
                ✓ Sauvegarder
              </button>
              <button onClick={() => setConfirmSave(null)}
                style={{ background: t.bgHover, color: t.textSub, border: 'none', borderRadius: 7, padding: '7px 12px', fontSize: 13, cursor: 'pointer' }}>
                Annuler
              </button>
            </div>
          </div>
        )

        // ── Confirm delete ──
        if (confirmDel === idx) return (
          <div key={idx} style={{ ...card, flexDirection: 'column', alignItems: 'stretch', background: '#fee', border: '1.5px solid #f88' }}>
            <div style={{ fontSize: 12, color: '#c00', marginBottom: 8 }}>
              Supprimer la sauvegarde « {slot?.name} » ?
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button onClick={() => { deleteSlot(idx); setConfirmDel(null) }}
                style={{ background: '#c00', color: '#fff', border: 'none', borderRadius: 7, padding: '6px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer', flex: 1 }}>
                ✕ Supprimer
              </button>
              <button onClick={() => setConfirmDel(null)}
                style={{ background: t.bgHover, color: t.text, border: 'none', borderRadius: 7, padding: '6px 12px', fontSize: 12, cursor: 'pointer' }}>
                Annuler
              </button>
            </div>
          </div>
        )

        // ── Normal slot card ──
        return (
          <div key={idx} style={card}>
            {/* Badge */}
            <div style={{
              width: 30, height: 30, borderRadius: 8, flexShrink: 0,
              background: slot ? C.teal : t.border,
              color: slot ? '#fff' : t.textSub,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 12, fontWeight: 700,
            }}>
              {idx + 1}
            </div>

            {/* Info */}
            <div style={{ flex: 1, minWidth: 0 }}>
              {slot ? (
                <>
                  <div style={{ fontSize: 13, fontWeight: 700, color: t.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {slot.name}
                  </div>
                  <div style={{ fontSize: 10, color: t.textSub, marginTop: 2 }}>
                    Sauvegardé le {fmt(slot.savedAt)}
                  </div>
                </>
              ) : (
                <div style={{ fontSize: 12, color: t.textSub, fontStyle: 'italic' }}>Emplacement vide</div>
              )}
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
              <button onClick={() => setConfirmSave(idx)} style={iconBtn(`${C.teal}20`, C.teal)} title="Sauvegarder le CV actuel ici">
                💾
              </button>
              {slot && (
                <>
                  <button onClick={() => loadFromSlot(idx)} style={iconBtn(`${C.orangeDark}18`, C.orangeDark)} title="Charger dans l'éditeur">
                    ↩
                  </button>
                  <button onClick={() => setConfirmDel(idx)} style={iconBtn('#fee', '#c00')} title="Supprimer">
                    ✕
                  </button>
                </>
              )}
            </div>
          </div>
        )
      })}

      {/* Info block */}
      <div style={{
        marginTop: 14, padding: '10px 14px', borderRadius: 10,
        background: t.bgHover, border: `1px solid ${t.border}`,
        fontSize: 11, color: t.textSub, lineHeight: 1.6,
      }}>
        💡 <strong>Astuce :</strong> Chaque PDF téléchargé via <strong>🖨️ PDF</strong> contient les données du CV. Ouvrez-le ici pour le modifier directement.
      </div>
    </div>
  )
}
